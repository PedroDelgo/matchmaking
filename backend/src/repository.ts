import type { PoolClient } from "pg";
import type {
  Tournament,
  Match,
  Round,
  Participant,
} from "../../src/features/tournaments/domain/types";
import { validateTournament } from "../../src/features/tournaments/domain/validation";

export async function insertParticipant(
  client: PoolClient,
  id: string,
  p: Participant,
  position: number,
) {
  await client.query(
    "insert into matchmaking_private.participant_ids(tournament_id,domain_id) values($1,$2)",
    [id, p.id],
  );
  await client.query(
    "insert into public.participants(tournament_id,domain_id,display_name,position_index,profile_id,created_at) values($1,$2,$3,$4,$5,$6)",
    [id, p.id, p.displayName, position, p.profileId ?? null, p.createdAt],
  );
}
export async function insertBracket(
  client: PoolClient,
  id: string,
  t: Tournament,
) {
  for (const r of t.rounds)
    await client.query(
      "insert into public.rounds(tournament_id,domain_id,round_index,label,status,format) values($1,$2,$3,$4,$5,$6)",
      [
        id,
        r.id,
        r.index,
        r.label,
        r.status,
        t.format === "league" ? "round_robin" : "single_elimination",
      ],
    );
  for (const m of t.matches)
    await client.query(
      `insert into public.matches(tournament_id,domain_id,round_index,position_index,participant1_id,participant2_id,score1,score2,winner_id,status,next_match_id,format) values($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [
        id,
        m.id,
        m.roundIndex,
        m.positionIndex,
        m.participant1Id,
        m.participant2Id,
        m.score1,
        m.score2,
        m.winnerId,
        m.status,
        m.nextMatchId,
        t.format === "league" ? "round_robin" : "single_elimination",
      ],
    );
}
export async function insertTournament(
  client: PoolClient,
  id: string,
  owner: string,
  t: Tournament,
) {
  if (!validateTournament(t)) throw new Error("INVALID_AGGREGATE");
  await client.query(
    `insert into public.tournaments(id,domain_id,owner_user_id,name,modality,capacity,status,revision,draw_order,champion_id,created_at,started_at,completed_at${t.format === "league" ? ",format,manual_title" : ""}) values($1,$2,$3,$4,$5,$6,$7,1,$8,$9,$10,$11,$12${t.format === "league" ? ",$13,$14" : ""})`,
    [
      id,
      t.id,
      owner,
      t.name,
      t.modality,
      t.capacity,
      t.status,
      t.drawOrder,
      t.championId ?? null,
      t.createdAt,
      t.startedAt ?? null,
      t.completedAt ?? null,
      ...(t.format === "league" ? ["round_robin", !!t.decision] : []),
    ],
  );
  for (const [i, p] of t.participants.entries())
    await insertParticipant(client, id, p, i);
  await insertBracket(client, id, t);
}
export async function saveParticipants(
  client: PoolClient,
  id: string,
  before: Tournament,
  next: Tournament,
) {
  for (const p of before.participants)
    if (!next.participants.some((n) => n.id === p.id))
      await client.query(
        "delete from public.participants where tournament_id=$1 and domain_id=$2",
        [id, p.id],
      );
  for (const [i, p] of next.participants.entries()) {
    if (before.participants.some((n) => n.id === p.id))
      await client.query(
        "update public.participants set position_index=$3,display_name=$4 where tournament_id=$1 and domain_id=$2",
        [id, p.id, i, p.displayName],
      );
    else await insertParticipant(client, id, p, i);
  }
}

export async function snapshotMetadata(client: PoolClient, id: string) {
  const {
    rows: [row],
  } = await client.query(
    "select t.updated_at,coalesce(h.sequence,0) as sequence from public.tournaments t left join matchmaking_private.tournament_sync_heads h on h.tournament_id=t.id where t.id=$1",
    [id],
  );
  return {
    syncSequence: Number(row.sequence),
    updatedAt: row.updated_at.toISOString(),
  };
}

const time = (value: Date | null) => value?.toISOString();
export async function loadTournament(
  client: PoolClient,
  id: string,
): Promise<Tournament> {
  const {
    rows: [t],
  } = await client.query("select * from public.tournaments where id=$1", [id]);
  const { rows: ps } = await client.query(
    "select * from public.participants where tournament_id=$1 order by position_index",
    [id],
  );
  const { rows: rs } = await client.query(
    "select * from public.rounds where tournament_id=$1 order by round_index",
    [id],
  );
  const { rows: ms } = await client.query(
    "select * from public.matches where tournament_id=$1 order by round_index,position_index",
    [id],
  );
  const matches: Match[] = ms.map((m) => ({
    id: m.domain_id,
    tournamentId: t.domain_id,
    roundIndex: m.round_index,
    positionIndex: m.position_index,
    participant1Id: m.participant1_id,
    participant2Id: m.participant2_id,
    score1: m.score1 === null ? null : Number(m.score1),
    score2: m.score2 === null ? null : Number(m.score2),
    winnerId: m.winner_id,
    status: m.status,
    nextMatchId: m.next_match_id,
  }));
  const rounds: Round[] = rs.map((r) => ({
    id: r.domain_id,
    index: r.round_index,
    label: r.label,
    status: r.status,
    matchIds: matches
      .filter((m) => m.roundIndex === r.round_index)
      .map((m) => m.id),
  }));
  const participants: Participant[] = ps.map((p) => ({
    id: p.domain_id,
    displayName: p.display_name,
    createdAt: time(p.created_at)!,
    ...(p.profile_id === null ? {} : { profileId: p.profile_id }),
  }));
  const tournament: Tournament = {
    id: t.domain_id,
    ...(t.format === "round_robin"
      ? {
          format: "league" as const,
          ...(t.manual_title
            ? {
                decision: {
                  participantId: t.champion_id,
                  at: time(t.completed_at)!,
                },
              }
            : {}),
        }
      : {}),
    name: t.name,
    modality: t.modality,
    capacity: t.capacity,
    status: t.status,
    participants,
    matches,
    rounds,
    drawOrder: t.draw_order,
    createdAt: time(t.created_at)!,
    ...(t.started_at === null ? {} : { startedAt: time(t.started_at) }),
    ...(t.completed_at === null ? {} : { completedAt: time(t.completed_at) }),
    ...(t.champion_id === null ? {} : { championId: t.champion_id }),
  };
  if (!validateTournament(tournament))
    throw new Error("INVALID_STORED_AGGREGATE");
  return tournament;
}
export async function saveResult(
  client: PoolClient,
  id: string,
  t: Tournament,
  revision: number,
) {
  if (!validateTournament(t)) throw new Error("INVALID_RESULT_AGGREGATE");
  // All queries use this one checked-out client and are awaited sequentially.
  for (const m of t.matches)
    await client.query(
      `update public.matches set participant1_id=$3,participant2_id=$4,score1=$5,score2=$6,winner_id=$7,status=$8
     where tournament_id=$1 and domain_id=$2`,
      [
        id,
        m.id,
        m.participant1Id,
        m.participant2Id,
        m.score1,
        m.score2,
        m.winnerId,
        m.status,
      ],
    );
  for (const r of t.rounds)
    await client.query(
      "update public.rounds set status=$3 where tournament_id=$1 and domain_id=$2",
      [id, r.id, r.status],
    );
  await client.query(
    `update public.tournaments set status=$2,champion_id=$3,completed_at=$4,revision=$5,started_at=$6,draw_order=$7${t.format === "league" ? ",manual_title=$8" : ""},updated_at=clock_timestamp() where id=$1`,
    [
      id,
      t.status,
      t.championId ?? null,
      t.completedAt ?? null,
      revision,
      t.startedAt ?? null,
      t.drawOrder,
      ...(t.format === "league" ? [!!t.decision] : []),
    ],
  );
}
