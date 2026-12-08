import { test, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import type { AuthenticatedActor } from "../src/auth";
import { createTournamentService } from "../src/tournaments";
import { createCommandService } from "../src/service";
import { CommandError } from "../src/commands";
import { fixture, read, asClient } from "./fixtures";
import {
  canonicalSnapshot,
  parseImportSnapshot,
} from "../../src/features/tournaments/domain/snapshot";
import {
  createTournament,
  addParticipant,
  recordResult,
} from "../../src/features/tournaments/engine/tournament";
import type { TournamentCapacity } from "../../src/features/tournaments/domain/types";

const url = process.env.MATCHMAKING_DATABASE_TEST_URL;
if (!url || !/^\/mm_5a_test_[a-f0-9]{16}$/.test(new URL(url).pathname))
  throw new Error("Disposable DB runner required");
const admin = new Pool({ connectionString: url }),
  pool = new Pool({
    connectionString: process.env.MATCHMAKING_COMMAND_TEST_URL,
  });
after(async () => {
  await pool.end();
  await admin.end();
});
const cloud = createTournamentService(pool),
  execute = createCommandService(pool);
async function actor() {
  const userId = randomUUID();
  await admin.query("insert into auth.users(id) values($1)", [userId]);
  return { userId } as AuthenticatedActor;
}
const create = (capacity: TournamentCapacity = 4) => ({
  commandId: randomUUID(),
  commandVersion: 1,
  type: "create_tournament",
  payload: {
    name: "Copa na nuvem",
    modality: "Futebol",
    capacity,
    format: "single_elimination",
  },
});
const importOp = (snapshot: unknown) => ({
  commandId: randomUUID(),
  commandVersion: 1,
  type: "import_tournament",
  payload: {
    installationId: randomUUID(),
    importId: randomUUID(),
    snapshotVersion: 1,
    snapshot,
  },
});
const code = (name: string) => (e: unknown) =>
  e instanceof CommandError && e.code === name;
const command = (
  r: { tournamentId: string; revision: number },
  type: string,
  payload: unknown,
) => ({
  commandId: randomUUID(),
  commandVersion: 1,
  tournamentId: r.tournamentId,
  expectedRevision: r.revision,
  type,
  payload,
});

test("participant checkpoint preserves identities, compacts positions and replays without duplicates", async () => {
  const a = await actor();
  let r = await cloud.operate(a, create());
  r = await execute(
    a,
    command(r, "checkpoint_participants", {
      additions: ["Ana", "Bia", "Caio", "Davi"],
      removals: [],
      start: false,
    }),
  );
  const original = r.tournament.participants;
  const member = await actor();
  await admin.query(
    "insert into public.tournament_members(tournament_id,user_id,role,participant_id) values($1,$2,'participant',$3)",
    [r.tournamentId, member.userId, original[0].id],
  );
  const op = command(r, "checkpoint_participants", {
    additions: ["Eva", "Fábio"],
    removals: [original[0].id, original[2].id],
    start: false,
  });
  const saved = await execute(a, op);
  assert.deepEqual(saved.tournament.participants.slice(0, 2), [
    original[1],
    original[3],
  ]);
  assert.deepEqual(
    saved.tournament.participants.map((p) => p.displayName),
    ["Bia", "Davi", "Eva", "Fábio"],
  );
  assert.deepEqual(await execute(a, op), saved);
  assert.deepEqual(
    (await cloud.detail(a, r.tournamentId)).tournament,
    saved.tournament,
  );
  const {
    rows: [access],
  } = await admin.query(
    "select role,participant_id from public.tournament_members where tournament_id=$1 and user_id=$2",
    [r.tournamentId, member.userId],
  );
  assert.deepEqual(access, { role: "viewer", participant_id: null });
  await assert.rejects(
    execute(a, {
      ...op,
      payload: {
        additions: ["Outro"],
        removals: [original[0].id, original[2].id],
        start: false,
      },
    }),
    code("IDEMPOTENCY_KEY_REUSED"),
  );
  await assert.rejects(
    execute(
      member,
      command(saved, "checkpoint_participants", {
        additions: [],
        removals: [original[1].id],
        start: false,
      }),
    ),
    code("FORBIDDEN"),
  );
});

test("checkpoint and draw commit as one revision for 4/8/16; failures roll back roster and bracket", async () => {
  const a = await actor();
  for (const capacity of [4, 8, 16] as const) {
    const r = await cloud.operate(a, create(capacity));
    const op = command(r, "checkpoint_participants", {
      additions: Array.from({ length: capacity }, (_, i) => `Pessoa ${i}`),
      removals: [],
      start: true,
    });
    const faulty = createCommandService(pool, {
      afterSave: () => {
        throw new Error("checkpoint fault");
      },
    });
    await assert.rejects(faulty(a, op), /checkpoint fault/);
    const unchanged = await cloud.detail(a, r.tournamentId);
    assert.equal(unchanged.revision, r.revision);
    assert.equal(unchanged.tournament.participants.length, 0);
    assert.equal(unchanged.tournament.matches.length, 0);
    const saved = await execute(a, op);
    assert.equal(saved.revision, r.revision + 1);
    assert.equal(saved.syncSequence, (r.syncSequence ?? 0) + 1);
    assert.equal(saved.tournament.matches.length, capacity - 1);
    assert.equal(saved.tournament.status, "active");
    assert.deepEqual(await execute(a, op), saved);
  }
});

test("checkpoint rejects malformed deltas, invalid removal, capacity and stale concurrent roster", async () => {
  const a = await actor();
  const r = await cloud.operate(a, create());
  const delta = { additions: ["Ana"], removals: [], start: false };
  for (const payload of [
    { ...delta, removals: ["foreign-id"] },
    { ...delta, removals: ["x", "x"] },
    { ...delta, additions: ["Ana", "Bia", "C", "D", "E"] },
    { ...delta, additions: [""] },
    { ...delta, role: "organizer" },
    { ...delta, additions: [], start: false },
    { ...delta, start: true },
  ])
    await assert.rejects(
      execute(a, command(r, "checkpoint_participants", payload)),
    );
  assert.equal((await cloud.detail(a, r.tournamentId)).revision, r.revision);
  const outcomes = await Promise.allSettled([
    execute(a, command(r, "checkpoint_participants", delta)),
    execute(
      a,
      command(r, "add_participant", { displayName: "Outro organizador" }),
    ),
  ]);
  assert.equal(outcomes.filter((o) => o.status === "fulfilled").length, 1);
  const rejected = outcomes.find(
    (o) => o.status === "rejected",
  ) as PromiseRejectedResult;
  assert.ok(code("REVISION_CONFLICT")(rejected.reason));
  assert.equal(
    (await cloud.detail(a, r.tournamentId)).tournament.participants.length,
    1,
  );
});

test("creation is atomic, strict, actor owned, concurrent and idempotent across later revisions", async () => {
  const a = await actor(),
    op = create();
  const [first, repeat] = await Promise.all([
    cloud.operate(a, op),
    cloud.operate(a, op),
  ]);
  assert.deepEqual(first, repeat);
  assert.equal(first.revision, 1);
  assert.equal(first.syncSequence, 1);
  assert.deepEqual(first.access, { role: "organizer" });
  assert.ok(first.updatedAt && Number.isFinite(Date.parse(first.updatedAt)));
  assert.notEqual(first.tournamentId, first.tournament.id);
  const next = await execute(
    a,
    command(first, "add_participant", { displayName: "Ana" }),
  );
  assert.equal(next.syncSequence, 2);
  assert.deepEqual(next.access, { role: "organizer" });
  assert.deepEqual(await cloud.operate(a, op), first);
  assert.equal(
    (await cloud.detail(a, first.tournamentId)).revision,
    next.revision,
  );
  await assert.rejects(
    cloud.operate(a, { ...op, payload: { ...op.payload, name: "Outra" } }),
    code("IDEMPOTENCY_KEY_REUSED"),
  );
  for (const bad of [
    { ...op, owner_user_id: a.userId },
    { ...op, payload: { ...op.payload, capacity: 5 } },
    { ...op, payload: { ...op.payload, owner_user_id: a.userId } },
  ])
    await assert.rejects(cloud.operate(a, bad));
  const {
    rows: [row],
  } = await admin.query(
    "select owner_user_id from public.tournaments where id=$1",
    [first.tournamentId],
  );
  assert.equal(row.owner_user_id, a.userId);
});
test("authorized detail and bounded summary list isolate accounts; pagination preserves timestamp microseconds", async () => {
  const a = await actor(),
    b = await actor(),
    ids: string[] = [];
  for (let i = 0; i < 3; i++)
    ids.push((await cloud.operate(a, create())).tournamentId);
  await admin.query(
    "update public.tournaments set updated_at='2026-01-01 00:00:00.000123+00' where id=any($1::uuid[])",
    [ids],
  );
  const found: string[] = [];
  let cursor: string | null = null;
  do {
    const page = await cloud.list(
      a,
      new URLSearchParams({ limit: "1", ...(cursor ? { cursor } : {}) }),
    );
    found.push(...page.items.map((i) => i.tournamentId));
    cursor = page.nextCursor;
  } while (cursor);
  assert.equal(new Set(found).size, 3);
  assert.deepEqual(new Set(found), new Set(ids));
  assert.equal((await cloud.list(b, new URLSearchParams())).items.length, 0);
  await assert.rejects(cloud.detail(b, ids[0]), code("FORBIDDEN"));
  await assert.rejects(
    execute(
      b,
      command({ tournamentId: ids[0], revision: 1 }, "draw_bracket", {}),
    ),
    code("FORBIDDEN"),
  );
  await assert.rejects(
    cloud.list(a, new URLSearchParams({ limit: "51" })),
    code("INVALID_LIMIT"),
  );
});
test("remote lifecycle for 4/8/16 reuses engine, reserves removed IDs, draws once and restores confirmed champion", async () => {
  const a = await actor();
  for (const capacity of [4, 8, 16] as const) {
    let r = await cloud.operate(a, create(capacity));
    for (let i = 0; i < capacity; i++)
      r = await execute(
        a,
        command(r, "add_participant", {
          displayName: i < 2 ? "Nome repetido" : `Pessoa ${i}`,
        }),
      );
    const removed = r.tournament.participants[1].id;
    r = await execute(
      a,
      command(r, "remove_participant", { participantId: removed }),
    );
    r = await execute(
      a,
      command(r, "add_participant", { displayName: "Substituto" }),
    );
    assert.ok(!r.tournament.participants.some((p) => p.id === removed));
    const draw = command(r, "draw_bracket", {});
    r = await execute(a, draw);
    assert.deepEqual(await execute(a, draw), r);
    await assert.rejects(
      execute(a, command(r, "draw_bracket", {})),
      code("INVALID_DOMAIN_COMMAND"),
    );
    await assert.rejects(
      execute(
        a,
        command(r, "remove_participant", {
          participantId: r.tournament.participants[0].id,
        }),
      ),
      code("INVALID_DOMAIN_COMMAND"),
    );
    for (const match of r.tournament.matches)
      r = await execute(
        a,
        command(r, "record_result", {
          matchId: match.id,
          score1: 3,
          score2: 1,
        }),
      );
    assert.equal(r.tournament.status, "completed");
    assert.deepEqual(
      (await cloud.detail(a, r.tournamentId)).tournament,
      r.tournament,
    );
    assert.deepEqual(await read(admin, r.tournamentId), r.tournament);
    const reserved = await admin.query(
      "select domain_id from matchmaking_private.participant_ids where tournament_id=$1",
      [r.tournamentId],
    );
    assert.equal(reserved.rowCount, capacity + 1);
    assert.ok(reserved.rows.some((p) => p.domain_id === removed));
    const final = r.tournament.matches.at(-1)!;
    r = await execute(
      a,
      command(r, "correct_result", { matchId: final.id, score1: 0, score2: 2 }),
    );
    assert.equal(r.tournament.championId, final.participant2Id);
  }
});
test("import preserves empty/partial draft, active and completed snapshots, legacy IDs and historical dates", async () => {
  const a = await actor(),
    empty = createTournament(
      { name: "Legado", modality: "Truco", capacity: 4 },
      "legacy",
    );
  const snapshots = [
    empty,
    addParticipant(empty, "Nome repetido"),
    fixture(4),
    fixture(8, true),
    fixture(16, true),
  ];
  const partial = fixture(4);
  snapshots.push(recordResult(partial, partial.matches[0].id, 2, 1));
  for (const t of snapshots) {
    const op = importOp(t),
      r = await cloud.operate(a, op);
    assert.equal(
      canonicalSnapshot((await cloud.detail(a, r.tournamentId)).tournament),
      canonicalSnapshot(t),
    );
    assert.deepEqual(await cloud.operate(a, op), r);
    assert.deepEqual(
      await cloud.operate(a, { ...op, commandId: randomUUID() }),
      r,
    );
    await assert.rejects(
      cloud.operate(a, {
        ...op,
        commandId: randomUUID(),
        payload: { ...op.payload, snapshot: { ...t, name: "Alterado" } },
      }),
      code("IMPORT_CONTENT_CHANGED"),
    );
    assert.notEqual(
      (
        await cloud.operate(a, {
          ...op,
          commandId: randomUUID(),
          payload: { ...op.payload, installationId: randomUUID() },
        })
      ).tournamentId,
      r.tournamentId,
    );
  }
});
test("same import identity is serialized across different commands and rollback removes every initial write", async () => {
  const a = await actor(),
    op = importOp(fixture(16, true));
  const [one, two] = await Promise.all([
    cloud.operate(a, op),
    cloud.operate(a, { ...op, commandId: randomUUID() }),
  ]);
  assert.equal(one.tournamentId, two.tournamentId);
  const bad = importOp(fixture());
  await assert.rejects(
    createTournamentService(pool, {
      afterSave: () => {
        throw new Error("injected");
      },
    }).operate(a, bad),
    /injected/,
  );
  const {
    rows: [row],
  } = await admin.query(
    `select (select count(*)::int from matchmaking_private.operation_receipts where actor_id=$1) as receipts,(select count(*)::int from public.tournaments where owner_user_id=$1) as tournaments`,
    [a.userId],
  );
  assert.deepEqual(row, { receipts: 2, tournaments: 1 });
  assert.ok(await cloud.operate(a, bad));
});
test("repeatable-read detail never mixes revisions while a real command commits between its queries", async () => {
  const a = await actor(),
    r = await cloud.operate(a, create());
  let entered!: () => void, release!: () => void;
  const ready = new Promise<void>((resolve) => {
      entered = resolve;
    }),
    resume = new Promise<void>((resolve) => {
      release = resolve;
    });
  const reader = createTournamentService(pool, {
    afterAuthorizeRead: async () => {
      entered();
      await resume;
    },
  });
  const reading = reader.detail(a, r.tournamentId);
  await ready;
  try {
    await execute(
      a,
      command(r, "add_participant", { displayName: "Concorrente" }),
    );
  } finally {
    release();
  }
  const old = await reading;
  assert.equal(old.revision, 1);
  assert.equal(old.tournament.participants.length, 0);
  const latest = await cloud.detail(a, r.tournamentId);
  assert.equal(latest.revision, 2);
  assert.equal(latest.tournament.participants.length, 1);
});
test("strict snapshots reject cross references, unknown fields, malformed dates/statuses and unsafe scores", async () => {
  const a = await actor(),
    t = fixture(4, true);
  const bad = [
    { ...t, createdAt: "+010000-01-01T00:00:00.000Z" },
    {
      ...t,
      matches: t.matches.map((m) => ({
        ...m,
        score1: Number.MAX_SAFE_INTEGER,
        score2: Number.MAX_SAFE_INTEGER,
      })),
    },
    { ...t, owner_user_id: a.userId },
    { ...t, createdAt: "invalid" },
    { ...t, rounds: t.rounds.map((r) => ({ ...r, id: "duplicate" })) },
    {
      ...t,
      matches: t.matches.map((m, i) =>
        i ? m : { ...m, tournamentId: "another" },
      ),
    },
    {
      ...t,
      matches: t.matches.map((m, i) =>
        i ? m : { ...m, score1: Number.MAX_SAFE_INTEGER + 1 },
      ),
    },
  ];
  for (const snapshot of bad) {
    assert.throws(() => parseImportSnapshot(snapshot));
    await assert.rejects(
      cloud.operate(a, importOp(snapshot)),
      code("INVALID_SNAPSHOT"),
    );
  }
});
test("replays reauthorize current ownership and private metadata/direct competitive writes remain inaccessible", async () => {
  const a = await actor(),
    b = await actor(),
    op = importOp(fixture());
  const r = await cloud.operate(a, op);
  await admin.query(
    "update public.tournaments set owner_user_id=$2 where id=$1",
    [r.tournamentId, b.userId],
  );
  await assert.rejects(cloud.operate(a, op), code("FORBIDDEN"));
  await assert.rejects(
    cloud.operate(a, { ...op, commandId: randomUUID() }),
    code("FORBIDDEN"),
  );
  for (const sql of [
    "select * from matchmaking_private.tournament_imports",
    "select * from matchmaking_private.operation_receipts",
    "insert into public.participants(tournament_id,domain_id,display_name,position_index) values('" +
      r.tournamentId +
      "','injected','X',0)",
  ])
    await assert.rejects(
      asClient(admin, b.userId, async (c) => {
        await c.query(sql);
      }),
      /permission denied/,
    );
});
test("participant checkpoint is atomic, versioned, idempotent and preserves authorized identities", async () => {
  const owner = await actor(),
    outsider = await actor();
  const created = await cloud.operate(owner, create());
  const checkpoint = {
    commandId: randomUUID(),
    commandVersion: 1,
    tournamentId: created.tournamentId,
    expectedRevision: 1,
    type: "confirm_participants",
    payload: {
      participants: ["Ana", "Bia", "Caio", "Davi"].map((displayName) => ({
        displayName,
      })),
    },
  };
  await assert.rejects(execute(outsider, checkpoint), code("FORBIDDEN"));
  await assert.rejects(
    execute(owner, {
      ...checkpoint,
      payload: {
        participants: checkpoint.payload.participants.slice(0, 3),
        start: true,
      },
    }),
    code("INVALID_DOMAIN_COMMAND"),
  );
  assert.equal(
    (await cloud.detail(owner, created.tournamentId)).tournament.participants
      .length,
    0,
  );
  const results = await Promise.allSettled([
    execute(owner, checkpoint),
    execute(owner, { ...checkpoint, commandId: randomUUID() }),
  ]);
  assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(
    results.filter(
      (r) => r.status === "rejected" && r.reason.code === "REVISION_CONFLICT",
    ).length,
    1,
  );
  const confirmed = await cloud.detail(owner, created.tournamentId);
  assert.equal(confirmed.revision, 2);
  assert.equal(confirmed.tournament.participants.length, 4);
  const [removed, renamed] = confirmed.tournament.participants;
  await admin.query(
    "insert into public.tournament_members(tournament_id,user_id,role,participant_id) values($1,$2,'participant',$3)",
    [created.tournamentId, outsider.userId, removed.id],
  );
  const next = {
    ...checkpoint,
    commandId: randomUUID(),
    expectedRevision: 2,
    payload: {
      participants: [
        ...confirmed.tournament.participants
          .slice(1)
          .map((p) => ({
            participantId: p.id,
            displayName: p.id === renamed.id ? "Bia atualizada" : p.displayName,
          })),
        { displayName: "Eva" },
      ],
      start: true,
    },
  };
  const started = await execute(owner, next);
  assert.equal(started.tournament.status, "active");
  assert.equal(started.tournament.matches.length, 3);
  assert.equal(started.tournament.participants[0].id, renamed.id);
  assert.equal(
    started.tournament.participants[0].displayName,
    "Bia atualizada",
  );
  assert.equal(started.access?.role, "organizer");
  assert.ok(started.syncSequence && started.syncSequence > 0);
  assert.deepEqual(await execute(owner, next), started);
  const membership = await admin.query(
    "select role,participant_id from public.tournament_members where tournament_id=$1 and user_id=$2",
    [created.tournamentId, outsider.userId],
  );
  assert.deepEqual(membership.rows, [{ role: "viewer", participant_id: null }]);
  assert.equal(
    (await cloud.detail(owner, created.tournamentId)).syncSequence,
    started.syncSequence,
  );
  await assert.rejects(
    execute(owner, { ...next, commandId: randomUUID(), expectedRevision: 3 }),
    code("INVALID_DOMAIN_COMMAND"),
  );
});

test("participant checkpoint rejects forged IDs and fields and rolls back every edit on failure", async () => {
  const owner = await actor();
  const created = await cloud.operate(owner, create());
  const command = {
    commandId: randomUUID(),
    commandVersion: 1,
    tournamentId: created.tournamentId,
    expectedRevision: 1,
    type: "confirm_participants",
    payload: { participants: [{ displayName: "Ana" }] },
  };
  for (const participants of [
    [{ displayName: "Ana", participantId: "foreign-player" }],
    [{ displayName: "Ana", profileId: owner.userId }],
    [{ displayName: "" }],
    Array.from({ length: 17 }, () => ({ displayName: "Overflow" })),
  ])
    await assert.rejects(
      execute(owner, { ...command, payload: { participants } }),
    );
  const faulty = createCommandService(pool, {
    afterSave: () => {
      throw new Error("injected failure");
    },
  });
  await assert.rejects(faulty(owner, command), /injected failure/);
  const restored = await cloud.detail(owner, created.tournamentId);
  assert.equal(restored.revision, 1);
  assert.equal(restored.tournament.participants.length, 0);
  assert.equal(
    (
      await admin.query(
        "select 1 from matchmaking_private.command_receipts where tournament_id=$1",
        [created.tournamentId],
      )
    ).rowCount,
    0,
  );
  const saved = await execute(owner, command);
  assert.equal(saved.tournament.participants.length, 1);
});
