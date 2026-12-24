import type { Tournament } from "../domain/types";
import { standings } from "./league";
import { startTournament, recordResult, shuffle } from "./tournament";

export interface Pool {
  games: Tournament;
  order?: string[];
}
export interface Cup {
  groups: Pool[];
  bracket?: Tournament;
  retained?: Tournament;
}
const fixed = () => 0.99999;
export function drawCup(draft: Tournament, random = Math.random): Cup {
  if (
    draft.status !== "draft" ||
    draft.format ||
    draft.capacity === 4 ||
    draft.capacity !== draft.participants.length ||
    new Set(draft.participants.map((p) => p.id)).size !== draft.capacity
  )
    throw Error("Complete as 8 ou 16 vagas.");
  const players = shuffle([...draft.participants], random);
  return {
    groups: Array.from({ length: draft.capacity / 4 }, (_, i) => ({
      games: startTournament(
        {
          ...draft,
          id: draft.id + "-pool-" + i,
          capacity: 4,
          format: "league",
          participants: players.slice(i * 4, i * 4 + 4),
        },
        fixed,
      ),
    })),
  };
}

export function qualification({ games, order }: Pool) {
  const rows = standings(games);
  const complete = games.matches.every((m) => m.status === "completed");
  const options = rows
    .slice(0, 2)
    .map((r) =>
      rows.filter((p) => p.position === r.position).map((p) => p.participantId),
    );
  const tie = options.some((o) => o.length > 1);
  const places = complete
    ? tie
      ? order
      : options.map((o) => o[0])
    : undefined;
  return { rows, options, complete, tie, places };
}
export function choosePlaces(c: Cup, index: number, ids: string[]): Cup {
  const q = qualification(c.groups[index]);
  if (
    !q.complete ||
    !q.tie ||
    q.places ||
    ids.length !== 2 ||
    new Set(ids).size !== 2 ||
    ids.some((id, i) => !q.options[i].includes(id))
  )
    throw Error("Confira os classificados empatados.");
  return {
    ...c,
    groups: c.groups.map((p, i) =>
      i === index ? { ...p, order: [...ids] } : p,
    ),
  };
}

// Opposite halves prevent a rematch between group opponents before the final.
export function seeds(c: Cup) {
  const slots = c.groups.map((p) => qualification(p).places);
  return (slots.length === 2 ? [0, 1] : [0, 2, 1, 3]).flatMap((i) => [
    slots[i]?.[0],
    slots[i ^ 1]?.[1],
  ]);
}
export function confirmBracket(c: Cup): Cup {
  const ids = seeds(c);
  if (c.bracket || ids.some((id) => !id))
    throw Error("Resolva todos os grupos antes de confirmar.");
  const players = c.groups.flatMap((p) => p.games.participants);
  const g = c.groups[0].games;
  let bracket = startTournament(
    {
      id: g.id + "-ko",
      name: g.name,
      modality: g.modality,
      createdAt: g.createdAt,
      capacity: ids.length === 4 ? 4 : 8,
      status: "draft",
      participants: ids.map((id) => players.find((p) => p.id === id)!),
      matches: [],
      rounds: [],
      drawOrder: [],
    },
    fixed,
  );
  for (const old of c.retained?.matches ?? []) {
    const m = bracket.matches.find((v) => v.id === old.id);
    if (
      old.status === "completed" &&
      m?.participant1Id === old.participant1Id &&
      m?.participant2Id === old.participant2Id
    )
      bracket = recordResult(
        bracket,
        old.id,
        old.score1!,
        old.score2!,
        old.score1 === old.score2 ? old.winnerId! : undefined,
      );
  }
  return { groups: c.groups, bracket };
}

export function previewScore(
  c: Cup,
  group: number | null,
  id: string,
  a: number,
  b: number,
  winner?: string,
) {
  if (group === null) {
    if (!c.bracket) throw Error("Confirme o mata-mata.");
    const bracket = recordResult(c.bracket, id, a, b, winner);
    const lost = c.bracket.matches.filter(
      (m, i) =>
        m.status === "completed" && bracket.matches[i].status !== "completed",
    );
    return {
      next: { ...c, bracket },
      impact: lost.length
        ? "Descartar " + lost.length + " resultado(s) dependentes?"
        : "",
    };
  }
  const pool = c.groups[group];
  const games = recordResult(pool.games, id, a, b, winner);
  const same =
    JSON.stringify(qualification(pool).options) ===
    JSON.stringify(qualification({ games }).options);
  const groups = c.groups.map((p, i) =>
    i !== group ? p : { games, order: same ? p.order : undefined },
  );
  const next: Cup = { ...c, groups };
  if (c.bracket && JSON.stringify(seeds(next)) !== JSON.stringify(seeds(c))) {
    return {
      next: { groups, retained: c.bracket } as Cup,
      impact:
        "Reabrir a classificação? Só serão mantidos os resultados de confrontos inalterados na nova chave.",
    };
  }
  return {
    next,
    impact: pool.order && !same ? "Anular a ordem manual deste grupo?" : "",
  };
}
