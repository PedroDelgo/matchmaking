import {
  addParticipant,
  createTournament,
  recordResult,
  startTournament,
} from "../src/features/tournaments/engine/tournament";
import {
  standings,
  decide,
  finalists,
} from "../src/features/tournaments/engine/league";
import { validateTournament } from "../src/features/tournaments/domain/validation";
import { parseImportSnapshot } from "../src/features/tournaments/domain/snapshot";
import { compatible, emptyDraft } from "../src/store/useAppStore";
import type { Tournament } from "../src/features/tournaments/domain/types";

const old = createTournament({ name: "Copa", modality: "Tênis", capacity: 4 });
function league(capacity: 4 | 8 = 4) {
  let t: Tournament = { ...old, id: "liga", format: "league", capacity };
  for (let i = 0; i < capacity; i++) t = addParticipant(t, "Jogador " + i);
  return startTournament(t, () => 0.999);
}
test.each([4, 8] as const)("single round-robin for %i", (n) => {
  let t = league(n);
  expect(t.rounds).toHaveLength(n - 1);
  expect(t.matches).toHaveLength((n * (n - 1)) / 2);
  const pairs = new Set<string>();
  for (const r of t.rounds) {
    const players = new Set<string>();
    for (const m of t.matches.filter((m) => m.roundIndex === r.index)) {
      players.add(m.participant1Id!);
      players.add(m.participant2Id!);
      pairs.add([m.participant1Id, m.participant2Id].sort().join(":"));
      expect(t.championId).toBeUndefined();
      t = recordResult(t, m.id, 2, 0);
      expect(validateTournament(t)).toBe(true);
    }
    expect(players.size).toBe(n);
  }
  expect(pairs.size).toBe(t.matches.length);
  expect(standings(t)[0].winRate).toBe(1);
  expect(standings(t)[0]).toMatchObject({
    leaguePoints: 3 * (n - 1),
    pointsFor: 2 * (n - 1),
    participantId: t.championId,
  });
});
test("draws, manual decision, correction and independent scores", () => {
  let t = league();
  const first = t.matches[0];
  expect(() => decide(t, t.drawOrder[0], "now")).toThrow();
  expect(() => recordResult(t, first.id, 1, 1, t.drawOrder[0])).toThrow();
  for (const m of t.matches) t = recordResult(t, m.id, 1, 1);
  expect(finalists(t)).toHaveLength(4);
  expect(
    standings(t).every(
      (p) => p.position === 1 && p.leaguePoints === 3 && p.draws === 3,
    ),
  ).toBe(true);
  expect(t.championId).toBeUndefined();
  expect(() => decide(t, "other", "now")).toThrow();
  const chosen = decide(t, t.drawOrder[1], "now");
  expect(validateTournament(chosen)).toBe(true);
  const changed = recordResult(chosen, first.id, 0, 3);
  expect(changed.matches.slice(1)).toEqual(t.matches.slice(1));
  expect(changed.championId).toBe(first.participant2Id);
  expect(changed.decision).toBeUndefined();
  expect(validateTournament({ ...changed, championId: t.drawOrder[1] })).toBe(
    false,
  );
  expect(recordResult(changed, first.id, 1, 1).status).toBe("active");
});
test("balance then scores for, no alphabetical tie break", () => {
  let t = league();
  const [a, b] = t.matches;
  t = recordResult(t, a.id, 2, 1);
  t = recordResult(t, b.id, 2, 0);
  expect(standings(t)[0].participantId).toBe(b.participant1Id);
  t = recordResult(t, a.id, 4, 2);
  expect(standings(t)[0].participantId).toBe(a.participant1Id);
});
test("legacy and mixed data gates, corrupt schedule and cloud exclusion", () => {
  const t = league();
  const state = {
    profile: { id: "fixture", nickname: "Ana" },
    draft: emptyDraft,
    tournaments: [old],
  };
  expect(compatible(1, state)).toBe(true);
  const mixed = { ...state, schema: "local-formats", tournaments: [old, t] };
  expect(compatible(1, mixed)).toBe(false);
  expect(compatible(2, JSON.parse(JSON.stringify(mixed)))).toBe(true);
  expect(
    compatible(2, {
      ...mixed,
      draft: { ...emptyDraft, format: "league", capacity: 16 },
    }),
  ).toBe(false);
  expect(() => parseImportSnapshot(t)).toThrow();
  expect(() => parseImportSnapshot({ ...old, format: "league" })).toThrow();
  expect(validateTournament({ ...old, format: "unknown" })).toBe(false);
  t.matches[0].participant1Id = t.matches[0].participant2Id;
  expect(validateTournament(t)).toBe(false);
});
