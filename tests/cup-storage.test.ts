import { begin, validCup, project } from "../src/store/localCup";
import { compatible, emptyDraft } from "../src/store/useAppStore";
import {
  addParticipant,
  createTournament,
} from "../src/features/tournaments/engine/tournament";
import {
  previewScore,
  confirmBracket,
  choosePlaces,
} from "../src/features/tournaments/engine/cup";
test.each([8, 16] as const)("v3 cup round trip %i", (capacity) => {
  let draft = createTournament({ name: "Copa", modality: "Teste", capacity });
  for (let i = 0; i < capacity; i++) draft = addParticipant(draft, "Ana");
  let t = begin({ ...draft, cup: { groups: [] } });
  let c = t.cup!;
  const reload = () => {
    t = JSON.parse(JSON.stringify(project(t, c)));
    expect(validCup(t)).toBe(true);
    c = t.cup!;
  };
  reload();
  for (const [i, p] of c.groups.entries()) {
    for (const m of p.games.matches) {
      c = previewScore(c, i, m.id, 0, 0).next;
      reload();
    }
    c = choosePlaces(c, i, p.games.drawOrder.slice(0, 2));
    reload();
  }
  c = confirmBracket(c);
  reload();
  for (const m of c.bracket!.matches) {
    c = previewScore(c, null, m.id, 1, 0).next;
    reload();
  }
  const state = {
    draft: emptyDraft,
    profile: { nickname: "A", id: "B" },
    schema: "local-formats",
    tournaments: [t],
  };
  expect(compatible(3, state)).toBe(true);
  expect(compatible(2, state)).toBe(false);
  expect(compatible(2, { ...state, tournaments: [draft] })).toBe(true);
  expect(compatible(1, { ...state, tournaments: [draft] })).toBe(true);
  expect(validCup({ ...t, championId: "other" })).toBe(false);
  c = previewScore(c, 0, c.groups[0].games.matches[0].id, 1, 1).next;
  reload();
  c.groups[0].games.matches[0].score1 = -1;
  expect(validCup(t)).toBe(false);
});
