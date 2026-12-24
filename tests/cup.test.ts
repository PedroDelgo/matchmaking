import {
  drawCup,
  choosePlaces,
  confirmBracket,
  previewScore,
  qualification,
  seeds,
  type Cup,
} from "../src/features/tournaments/engine/cup";
import {
  createTournament,
  addParticipant,
} from "../src/features/tournaments/engine/tournament";
function draw(capacity: 8 | 16) {
  let t = createTournament({ name: "Copa", modality: "Teste", capacity });
  for (let i = 0; i < capacity; i++) t = addParticipant(t, "Ana");
  return drawCup(t, () => 0.99);
}
function draws(n: 8 | 16) {
  let c = draw(n);
  for (const [i, p] of c.groups.entries()) {
    for (const m of p.games.matches) c = previewScore(c, i, m.id, 0, 0).next;
    expect(qualification(c.groups[i]).places).toBeUndefined();
    c = choosePlaces(c, i, p.games.drawOrder.slice(0, 2));
  }
  return c;
}
function finish(c: Cup) {
  for (const m of c.bracket!.matches)
    c = previewScore(c, null, m.id, 2, 1).next;
  return c;
}
test.each([8, 16] as const)("cup %i", (n) => {
  const initial = draw(n);
  expect(() => confirmBracket(initial)).toThrow();
  expect(() =>
    choosePlaces(initial, 0, initial.groups[0].games.drawOrder.slice(0, 2)),
  ).toThrow();
  for (const p of initial.groups) {
    expect(
      new Set(
        p.games.matches.map((m) =>
          [m.participant1Id, m.participant2Id].sort().join(":"),
        ),
      ).size,
    ).toBe(6);
    for (const r of p.games.rounds)
      expect(
        new Set(
          p.games.matches
            .filter((m) => m.roundIndex === r.index)
            .flatMap((m) => [m.participant1Id, m.participant2Id]),
        ).size,
      ).toBe(4);
  }
  const c = draws(n);
  const ko = confirmBracket(c);
  expect(ko.bracket!.drawOrder).toEqual(seeds(c));
  expect(ko.bracket!.matches.length + 6 * c.groups.length).toBe(n * 2 - 1);
  expect(ko.bracket!.championId).toBeUndefined();
  const done = finish(ko);
  expect(done.bracket!.championId).toBe(seeds(c)[0]);
  const before = JSON.stringify(done);
  const edit = previewScore(done, 0, done.groups[0].games.matches[0].id, 1, 1);
  expect(edit.impact).toBeTruthy();
  expect(JSON.stringify(done)).toBe(before);
  expect(edit.next.bracket).toBeUndefined();
  expect(() => confirmBracket(edit.next)).toThrow();
  const q = qualification(edit.next.groups[0]);
  const updated = confirmBracket(choosePlaces(edit.next, 0, q.options[0]));
  expect(updated.bracket!.championId).toBeUndefined();
  expect(updated.bracket!.matches[0].score1).toBe(2);
  const independent = previewScore(
    done,
    0,
    done.groups[0].games.matches[0].id,
    1,
    0,
  );
  expect(independent.next.groups[1]).toBe(done.groups[1]);
  const correction = previewScore(
    done,
    null,
    done.bracket!.matches[0].id,
    0,
    1,
  );
  expect(correction.impact).toBeTruthy();
  expect(correction.next.bracket!.championId).toBeUndefined();
});
test("a tie for first requires an explicit seeding order", () => {
  let c = draws(16);
  const g = c.groups[0].games;
  const [a, b] = g.drawOrder;
  for (const m of g.matches) {
    const pts = (id: string | null) => (id === a || id === b ? 2 : 0);
    c = previewScore(
      c,
      0,
      m.id,
      pts(m.participant1Id),
      pts(m.participant2Id),
    ).next;
  }
  expect(qualification(c.groups[0]).options).toEqual([
    [a, b],
    [a, b],
  ]);
  expect(() => confirmBracket(c)).toThrow();
  const first = confirmBracket(choosePlaces(c, 0, [a, b])),
    second = confirmBracket(choosePlaces(c, 0, [b, a]));
  expect(first.bracket!.matches[0].participant1Id).toBe(a);
  expect(second.bracket!.matches[0].participant1Id).toBe(b);
  expect(second.bracket!.matches[2].participant2Id).toBe(a);
});
test("second and third need a choice, a harmless edit keeps the title", () => {
  let c = draws(8);
  const g = c.groups[0].games;
  const [a, b, d, last] = g.drawOrder;
  for (const m of g.matches) {
    const score = (id: string | null) => (id === a ? 2 : id === last ? 0 : 1);
    c = previewScore(
      c,
      0,
      m.id,
      score(m.participant1Id),
      score(m.participant2Id),
    ).next;
  }
  expect(qualification(c.groups[0]).options).toEqual([[a], [b, d]]);
  expect(() => choosePlaces(c, 0, [b, a])).toThrow();
  c = finish(confirmBracket(choosePlaces(c, 0, [a, d])));
  const edit = previewScore(c, 0, g.matches[0].id, 3, 0);
  expect(edit.impact).toBe("");
  expect(edit.next.bracket).toBe(c.bracket);
});
