import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import type { Pool } from "pg";
import type { AuthenticatedActor } from "../src/auth";
import { createCommandService } from "../src/service";
import { createTournamentService } from "../src/tournaments";

/** Exercise the upgrade with a committed legacy checkpoint, not an empty table. */
export async function prepareCheckpointUpgrade(pool: Pool) {
  const connection = pool.options.connectionString;
  assert.ok(
    connection &&
      /^\/mm_5a_test_[a-f0-9]{16}$/.test(new URL(connection).pathname),
  );
  const actor = { userId: randomUUID() } as AuthenticatedActor;
  await pool.query("insert into auth.users(id) values($1)", [actor.userId]);
  const cloud = createTournamentService(pool);
  const execute = createCommandService(pool);
  const created = await cloud.operate(actor, {
    commandId: randomUUID(),
    commandVersion: 1,
    type: "create_tournament",
    payload: {
      name: "Migration upgrade fixture",
      modality: "Futebol",
      capacity: 4,
      format: "single_elimination",
    },
  });
  const command = {
    commandId: randomUUID(),
    commandVersion: 1,
    tournamentId: created.tournamentId,
    expectedRevision: created.revision,
    type: "checkpoint_participants",
    payload: { additions: ["Ana"], removals: [], start: false },
  };
  const legacy = await execute(actor, command);
  const history = await pool.query(
    "select type,details from matchmaking_private.tournament_events where tournament_id=$1 order by revision",
    [legacy.tournamentId],
  );
  return async () => {
    assert.deepEqual(
      (await cloud.detail(actor, legacy.tournamentId)).tournament,
      legacy.tournament,
    );
    assert.deepEqual(
      (
        await pool.query(
          "select type,details from matchmaking_private.tournament_events where tournament_id=$1 order by revision",
          [legacy.tournamentId],
        )
      ).rows,
      history.rows,
    );
    const participant = legacy.tournament.participants[0];
    const updated = await execute(actor, {
      commandId: randomUUID(),
      commandVersion: 1,
      tournamentId: legacy.tournamentId,
      expectedRevision: legacy.revision,
      type: "confirm_participants",
      payload: {
        participants: [
          { participantId: participant.id, displayName: "Ana atualizada" },
        ],
      },
    });
    assert.deepEqual(updated.tournament.participants[0], {
      ...participant,
      displayName: "Ana atualizada",
    });
    assert.deepEqual(await execute(actor, command), legacy);
    assert.equal(
      (await cloud.detail(actor, legacy.tournamentId)).revision,
      updated.revision,
    );
    console.log(
      "Checkpoint upgrade preserved existing events, identity and exact receipt replay.",
    );
  };
}
