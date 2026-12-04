import { mkdirSync, writeFileSync } from "node:fs";
import { RemoteTournaments } from "../src/features/tournaments/remote/client";
import { createJournal } from "../src/features/tournaments/remote/journal";
import {
  createTournament,
  addParticipant,
  startTournament,
  recordResult,
} from "../src/features/tournaments/engine/tournament";
jest.mock("expo-crypto", () => ({ randomUUID: jest.fn() }));

test("representative four-player flow has a measured request budget", async () => {
  const baseline = process.env.MATCHMAKING_PERF_BASELINE === "1";
  const id = "11111111-1111-4111-8111-111111111111";
  let tournament = createTournament(
    { name: "Request budget", modality: "Futebol", capacity: 4 },
    "cup",
  );
  let revision = 0,
    counter = 1;
  const disk = new Map<string, string>();
  const journal = createJournal(
    "budget",
    {
      getItem: async (k) => disk.get(k) ?? null,
      setItem: async (k, v) => {
        disk.set(k, v);
      },
      removeItem: async (k) => {
        disk.delete(k);
      },
    },
    () => `00000000-0000-4000-8000-${String(counter++).padStart(12, "0")}`,
  );
  const requests: { method: string; path: string }[] = [];
  const request = jest.fn(async (url: unknown, init?: RequestInit) => {
    const path = new URL(String(url)).pathname;
    requests.push({ method: init?.method ?? "GET", path });
    if (init?.method === "POST") {
      const command = JSON.parse(String(init.body));
      revision++;
      if (command.type === "add_participant")
        tournament = addParticipant(tournament, command.payload.displayName);
      if (command.type === "confirm_participants")
        for (const p of command.payload.participants)
          tournament = addParticipant(tournament, p.displayName);
      if (command.type === "draw_bracket")
        tournament = startTournament(tournament, () => 0.999);
      if (command.type === "record_result") {
        const p = command.payload;
        tournament = recordResult(tournament, p.matchId, p.score1, p.score2);
      }
    }
    return {
      ok: true,
      status: 200,
      json: async () =>
        path === "/tournaments" && init?.method !== "POST"
          ? { items: [], nextCursor: null }
          : {
              tournamentId: id,
              revision,
              syncSequence: revision,
              access: { role: "organizer" },
              tournament,
            },
    } as Response;
  });
  const client = new RemoteTournaments(
    "http://127.0.0.1:8090",
    "owner",
    () => "token",
    request,
    journal,
  );
  try {
    await client.list();
    await client.create({
      name: "Request budget",
      modality: "Futebol",
      capacity: 4,
    });
    const names = ["Ana", "Bia", "Caio", "Davi"];
    if (baseline)
      for (const displayName of names)
        await client.mutate(id, "add_participant", { displayName });
    else
      await client.mutate(id, "confirm_participants", {
        participants: names.map((displayName) => ({ displayName })),
      });
    await client.mutate(id, "draw_bracket", {});
    for (const match of [...tournament.matches])
      await client.mutate(id, "record_result", {
        matchId: match.id,
        score1: 3,
        score2: 1,
      });
    const metrics = {
      mode: baseline ? "baseline" : "checkpoint",
      get: requests.filter((r) => r.method === "GET").length,
      post: requests.filter((r) => r.method === "POST").length,
      total: requests.length,
      requests,
    };
    mkdirSync(".artifacts/performance", { recursive: true });
    writeFileSync(
      `.artifacts/performance/${metrics.mode}.json`,
      JSON.stringify(metrics, null, 2),
    );
    console.info("REQUEST_BUDGET", JSON.stringify(metrics));
    expect(tournament.status).toBe("completed");
    expect(metrics.post).toBe(baseline ? 9 : 6);
    expect(metrics.total).toBeLessThanOrEqual(baseline ? 28 : 7);
  } finally {
    client.dispose();
  }
});
