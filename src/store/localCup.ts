import type { Tournament } from "../features/tournaments/domain/types";
import { validateTournament } from "../features/tournaments/domain/validation";
import {
  qualification,
  seeds,
  drawCup,
  type Cup,
} from "../features/tournaments/engine/cup";
import {
  recordResult,
  startTournament,
} from "../features/tournaments/engine/tournament";

export function begin(t: Tournament) {
  const { cup, ...draft } = t;
  if (!cup || t.capacity === 4) throw Error("Copa inválida");
  return project({ ...t, startedAt: new Date().toISOString() }, drawCup(draft));
}
export function project(t: Tournament, cup: Cup): Tournament {
  const b = cup.bracket;
  return {
    ...t,
    cup,
    status: b?.status ?? "active",
    completedAt: b?.completedAt,
    championId: b?.championId,
    drawOrder: cup.groups.flatMap((p) => p.games.drawOrder),
    rounds: [],
    matches: [
      ...cup.groups.flatMap((p) => p.games.matches),
      ...(b?.matches ?? []),
    ],
  };
}
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = (v: object) =>
    Object.entries(v)
      .filter(([, x]) => x !== undefined)
      .map(([k]) => k);
  return (
    keys(a).length === keys(b).length &&
    keys(a).every(
      (k) =>
        Object.prototype.hasOwnProperty.call(b, k) &&
        same(Reflect.get(a, k), Reflect.get(b, k)),
    )
  );
}
export function validCup(t: Tournament) {
  try {
    const { cup, ...base } = t;
    if (
      !cup ||
      !Array.isArray(t.matches) ||
      !Array.isArray(t.rounds) ||
      !Array.isArray(t.drawOrder) ||
      !Array.isArray(cup.groups) ||
      cup.bracket === null ||
      cup.retained === null ||
      t.capacity === 4 ||
      t.format !== undefined ||
      t.decision !== undefined ||
      !validateTournament({
        ...base,
        status: "draft",
        matches: [],
        rounds: [],
        drawOrder: [],
        championId: undefined,
        completedAt: undefined,
        startedAt: undefined,
      })
    )
      return false;
    if (t.status === "draft")
      return (
        same(cup, { groups: [] }) &&
        !t.matches.length &&
        !t.rounds.length &&
        !t.drawOrder.length &&
        t.startedAt === undefined &&
        t.completedAt === undefined &&
        t.championId === undefined
      );
    if (
      !t.startedAt ||
      !Number.isFinite(Date.parse(t.startedAt)) ||
      cup.groups.length !== t.capacity / 4 ||
      new Set(t.drawOrder).size !== t.capacity ||
      (cup.retained && cup.bracket) ||
      !same(cup, {
        groups: cup.groups,
        bracket: cup.bracket,
        retained: cup.retained,
      })
    )
      return false;
    const player = (id: string) => t.participants.find((p) => p.id === id)!;
    for (const [i, p] of cup.groups.entries()) {
      const g = p.games;
      if (
        !same(p, { games: g, order: p.order }) ||
        p.order === null ||
        g.cup !== undefined ||
        g.createdAt !== t.createdAt ||
        g.decision ||
        g.format !== "league" ||
        g.capacity !== 4 ||
        g.id !== t.id + "-pool-" + i ||
        g.name !== t.name ||
        g.modality !== t.modality ||
        g.status === "draft" ||
        !validateTournament(g) ||
        !same(g.participants, g.drawOrder.map(player))
      )
        return false;
      const q = qualification(p);
      if (
        p.order &&
        (!q.complete ||
          !q.tie ||
          !Array.isArray(p.order) ||
          p.order.length !== 2 ||
          new Set(p.order).size !== 2 ||
          p.order.some((id, j) => !q.options[j].includes(id)))
      )
        return false;
    }
    const b = cup.bracket ?? cup.retained;
    if (b) {
      if (
        b.cup !== undefined ||
        b.modality !== t.modality ||
        b.name !== t.name ||
        b.createdAt !== t.createdAt ||
        typeof b.startedAt !== "string" ||
        !Number.isFinite(Date.parse(b.startedAt)) ||
        (b.championId
          ? typeof b.completedAt !== "string" ||
            !Number.isFinite(Date.parse(b.completedAt))
          : b.completedAt !== undefined) ||
        b.format ||
        b.id !== t.id + "-pool-0-ko" ||
        b.capacity !== t.capacity / 2 ||
        !validateTournament(b) ||
        !same(b.participants, b.drawOrder.map(player)) ||
        (cup.bracket && !same(b.drawOrder, seeds(cup)))
      )
        return false;
      const indexes =
        t.capacity === 8 ? [0, 1, 1, 0] : [0, 1, 2, 3, 1, 0, 3, 2];
      if (
        b.drawOrder.some(
          (id, i) => !cup.groups[indexes[i]].games.drawOrder.includes(id),
        )
      )
        return false;
      let replay = startTournament({ ...b, status: "draft" }, () => 0.99999);
      for (const m of b.matches)
        if (m.status === "completed")
          replay = recordResult(
            replay,
            m.id,
            m.score1!,
            m.score2!,
            m.score1 === m.score2 ? m.winnerId! : undefined,
          );
      if (
        !same(
          { ...replay, startedAt: b.startedAt, completedAt: b.completedAt },
          b,
        )
      )
        return false;
    }
    return same(project(t, cup), t);
  } catch {
    return false;
  }
}
