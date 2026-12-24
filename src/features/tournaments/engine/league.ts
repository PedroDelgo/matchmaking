import type { Tournament, Match, Round } from "../domain/types";

export function schedule(order: string[], id: string) {
  if (![4, 8].includes(order.length) || new Set(order).size !== order.length)
    throw new Error("Use 4 ou 8 participantes distintos.");
  const ring = [...order],
    rounds: Round[] = [],
    matches: Match[] = [];
  // One fixed participant. Rotate every other slot after pairing opposite ends.
  for (let r = 0; r < order.length - 1; r++) {
    const round: Round = {
      id: id + "-round-" + r,
      index: r,
      label: "Rodada " + (r + 1),
      status: "active",
      matchIds: [],
    };
    for (let i = 0; i < order.length / 2; i++) {
      const key = round.id + "-game-" + i;
      round.matchIds.push(key);
      matches.push({
        id: key,
        tournamentId: id,
        roundIndex: r,
        positionIndex: i,
        participant1Id: ring[i],
        participant2Id: ring[ring.length - 1 - i],
        score1: null,
        score2: null,
        winnerId: null,
        nextMatchId: null,
        status: "ready",
      });
    }
    rounds.push(round);
    ring.splice(1, 0, ring.pop()!);
  }
  return { rounds, matches };
}

export function standings(t: Tournament) {
  const rows = t.participants.map((p) => {
    let wins = 0,
      losses = 0,
      draws = 0,
      pointsFor = 0,
      pointsAgainst = 0,
      streak = 0,
      longestWinStreak = 0;
    for (const m of t.matches) {
      if (
        m.status !== "completed" ||
        (p.id !== m.participant1Id && p.id !== m.participant2Id)
      )
        continue;
      const [a, b] =
        p.id === m.participant1Id
          ? [m.score1!, m.score2!]
          : [m.score2!, m.score1!];
      pointsFor += a;
      pointsAgainst += b;
      if (a > b) {
        wins++;
        longestWinStreak = Math.max(longestWinStreak, ++streak);
      } else {
        streak = 0;
        if (a === b) draws++;
        else losses++;
      }
    }
    const played = wins + losses + draws;
    return {
      participantId: p.id,
      displayName: p.displayName,
      played,
      wins,
      losses,
      draws,
      pointsFor,
      pointsAgainst,
      balance: pointsFor - pointsAgainst,
      leaguePoints: 3 * wins + draws,
      position: 0,
      longestWinStreak,
      winRate: played ? Math.round((100 * wins) / played) : 0,
    };
  });
  const compare = (a: (typeof rows)[number], b: (typeof rows)[number]) =>
    b.leaguePoints - a.leaguePoints ||
    b.balance - a.balance ||
    b.pointsFor - a.pointsFor;
  rows.sort(compare);
  rows.forEach((p, i) => {
    p.position =
      i && compare(p, rows[i - 1]) === 0 ? rows[i - 1].position : i + 1;
  });
  return rows;
}
export function finalists(t: Tournament) {
  return t.format === "league" &&
    t.matches.length > 0 &&
    t.matches.every((m) => m.status === "completed")
    ? standings(t).filter((p) => p.position === 1)
    : [];
}
export function decide(t: Tournament, id: string, now: string) {
  const leaders = finalists(t);
  if (
    t.status !== "active" ||
    leaders.length < 2 ||
    !leaders.some((p) => p.participantId === id)
  )
    throw new Error("Escolha um dos líderes empatados.");
  return {
    ...t,
    championId: id,
    completedAt: now,
    decision: { participantId: id, at: now },
    status: "completed" as const,
  };
}
const validScore = (n: unknown): n is number =>
  typeof n === "number" &&
  Number.isSafeInteger(n) &&
  n >= 0 &&
  n <= Number.MAX_SAFE_INTEGER / 8;
const winner = (m: Match, a: number, b: number) =>
  a === b ? null : a > b ? m.participant1Id : m.participant2Id;
export function leagueResult(
  t: Tournament,
  id: string,
  a: number,
  b: number,
  now: string,
): Tournament {
  const game = t.matches.find((m) => m.id === id);
  if (t.format !== "league" || !game || !validScore(a) || !validScore(b))
    throw new Error("Confira os placares inteiros não negativos.");
  if (game.score1 === a && game.score2 === b) return t;
  const matches = t.matches.map((m) =>
    m === game
      ? {
          ...m,
          status: "completed" as const,
          score1: a,
          score2: b,
          winnerId: winner(m, a, b),
        }
      : m,
  );
  const rounds = t.rounds.map((r) => ({
    ...r,
    status: matches.some(
      (m) => m.roundIndex === r.index && m.status === "ready",
    )
      ? ("active" as const)
      : ("completed" as const),
  }));
  const next: Tournament = {
    ...t,
    rounds,
    matches,
    championId: undefined,
    decision: undefined,
    completedAt: undefined,
    status: "active",
  };
  const leaders = finalists(next);
  if (leaders.length === 1)
    return {
      ...next,
      status: "completed",
      championId: leaders[0].participantId,
      completedAt: now,
    };
  if (
    t.decision &&
    leaders.length > 1 &&
    leaders.some((p) => p.participantId === t.decision?.participantId) &&
    finalists(t)
      .map((p) => p.participantId)
      .join("|") === leaders.map((p) => p.participantId).join("|")
  )
    return { ...t, rounds, matches };
  return next;
}

// Reconstruct the calendar instead of trusting stored links, scores or titles.
export function validLeague(t: Tournament) {
  if (
    t.capacity === 16 ||
    t.format !== "league" ||
    t.participants.some((p) => !p.id)
  )
    return false;
  if (t.status === "draft")
    return (
      !t.matches.length &&
      !t.rounds.length &&
      !t.drawOrder.length &&
      t.startedAt === undefined &&
      t.completedAt === undefined &&
      t.championId === undefined &&
      t.decision === undefined
    );
  if (
    typeof t.startedAt !== "string" ||
    t.participants.length !== t.capacity ||
    t.drawOrder.length !== t.capacity ||
    new Set(t.drawOrder).size !== t.capacity ||
    !t.participants.every((p) => t.drawOrder.includes(p.id))
  )
    return false;
  const expected = schedule(t.drawOrder, t.id);
  if (
    t.matches.length !== expected.matches.length ||
    t.rounds.length !== expected.rounds.length
  )
    return false;
  if (
    !expected.matches.every((e, i) => {
      const m = t.matches[i];
      if (
        !m ||
        m.id !== e.id ||
        m.roundIndex !== e.roundIndex ||
        m.positionIndex !== e.positionIndex ||
        m.tournamentId !== t.id ||
        m.participant1Id !== e.participant1Id ||
        m.participant2Id !== e.participant2Id ||
        m.nextMatchId !== null
      )
        return false;
      return m.status === "ready"
        ? m.score1 === null && m.score2 === null && m.winnerId === null
        : m.status === "completed" &&
            validScore(m.score1) &&
            validScore(m.score2) &&
            m.winnerId === winner(m, m.score1, m.score2);
    })
  )
    return false;
  if (
    !expected.rounds.every((e, i) => {
      const r = t.rounds[i];
      return (
        r &&
        r.id === e.id &&
        r.index === i &&
        r.label === e.label &&
        JSON.stringify(r.matchIds) === JSON.stringify(e.matchIds) &&
        r.status ===
          (t.matches.some((m) => m.roundIndex === i && m.status === "ready")
            ? "active"
            : "completed")
      );
    })
  )
    return false;
  const leaders = finalists(t);
  if (
    t.decision !== undefined &&
    (!t.decision ||
      leaders.length < 2 ||
      t.decision.at !== t.completedAt ||
      typeof t.decision.at !== "string" ||
      !leaders.some((p) => p.participantId === t.decision?.participantId))
  )
    return false;
  const champion =
    leaders.length === 1 ? leaders[0].participantId : t.decision?.participantId;
  return (
    t.championId === champion &&
    (champion
      ? t.status === "completed" && typeof t.completedAt === "string"
      : t.status === "active" && t.completedAt === undefined)
  );
}
