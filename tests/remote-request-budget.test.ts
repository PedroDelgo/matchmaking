import { RemoteTournaments } from "../src/features/tournaments/remote/client";
import { createJournal } from "../src/features/tournaments/remote/journal";
import {
  addParticipant,
  createTournament,
  recordResult,
  startTournament,
} from "../src/features/tournaments/engine/tournament";

// A controlled HTTP boundary: same client/journal as the app, no Auth/WS traffic.
// PostgreSQL integration tests separately validate the server transaction.
test.each([false, true])(
  "request budget: criar, reunir quatro jogadores, sortear e concluir (início atômico=%s)",
  async (atomicStart) => {
    const id = "11111111-1111-4111-8111-111111111111";
    let revision = 0;
    let tournament = createTournament({
      name: "Copa",
      modality: "Truco",
      capacity: 4,
    });
    const requests: string[] = [];
    const request = jest.fn(async (url: unknown, init?: RequestInit) => {
      const path = new URL(String(url)).pathname;
      requests.push(`${init?.method ?? "GET"} ${path}`);
      if (init?.method === "POST") {
        const command = JSON.parse(String(init.body));
        if (command.type === "add_participant")
          tournament = addParticipant(tournament, command.payload.displayName);
        else if (command.type === "checkpoint_participants") {
          for (const name of command.payload.additions)
            tournament = addParticipant(tournament, name);
          if (command.payload.start)
            tournament = startTournament(tournament, () => 0.999);
        } else if (command.type === "draw_bracket")
          tournament = startTournament(tournament, () => 0.999);
        else if (command.type === "record_result") {
          const p = command.payload;
          tournament = recordResult(tournament, p.matchId, p.score1, p.score2);
        }
        revision++;
      }
      return {
        ok: true,
        status: 200,
        json: async () =>
          path === "/tournaments" && init?.method === "GET"
            ? { items: [], nextCursor: null }
            : {
                tournamentId: id,
                revision,
                syncSequence: revision,
                access: { role: "organizer" },
                tournament: JSON.parse(JSON.stringify(tournament)),
              },
      } as Response;
    });
    const disk = new Map<string, string>();
    let sequence = 0;
    const journal = createJournal(
      "request-budget",
      {
        getItem: async (key) => disk.get(key) ?? null,
        setItem: async (key, value) => {
          disk.set(key, value);
        },
        removeItem: async (key) => {
          disk.delete(key);
        },
      },
      () => `00000000-0000-4000-8000-${String(++sequence).padStart(12, "0")}`,
    );
    const client = new RemoteTournaments(
      "http://127.0.0.1:8090",
      "organizer",
      () => "token",
      request,
      journal,
    );
    try {
      await client.create({ name: "Copa", modality: "Truco", capacity: 4 });
      await client.mutate(id, "checkpoint_participants", {
        additions: ["Ana", "Bia", "Caio", "Davi"],
        removals: [],
        start: atomicStart,
      });
      if (!atomicStart) await client.mutate(id, "draw_bracket", {});
      while (tournament.status !== "completed") {
        const match = tournament.matches.find((m) => m.status === "ready")!;
        await client.mutate(id, "record_result", {
          matchId: match.id,
          score1: 3,
          score2: 1,
        });
      }
      expect(client.getSnapshot().details[id].data?.tournament.status).toBe(
        "completed",
      );
      const counts = {
        total: requests.length,
        post: requests.filter((r) => r.startsWith("POST")).length,
        list: requests.filter((r) => r === "GET /tournaments").length,
        detail: requests.filter((r) => r === `GET /tournaments/${id}`).length,
      };
      console.info("request-budget", JSON.stringify(counts));
      expect(counts).toEqual({
        total: atomicStart ? 5 : 6,
        post: atomicStart ? 5 : 6,
        list: 0,
        detail: 0,
      });
    } finally {
      client.dispose();
    }
  },
);
