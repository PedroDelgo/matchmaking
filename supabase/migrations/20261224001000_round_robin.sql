begin;

-- Existing rows keep the knockout contract. Composite references prevent
-- a child from using league-only rules under a knockout tournament.
alter table public.tournaments
  add column format text not null default 'single_elimination',
  add column manual_title boolean not null default false,
  add constraint tournament_format check (
    (format = 'single_elimination' and not manual_title) or
    (format = 'round_robin' and capacity in (4,8) and (not manual_title or status='completed'))
  ),
  add unique(id,format);

alter table public.rounds
  add column format text not null default 'single_elimination',
  add foreign key(tournament_id,format) references public.tournaments(id,format),
  drop constraint rounds_round_index_check,
  add check (round_index between 0 and case when format='round_robin' then 6 else 3 end);

-- Locate the original unnamed state constraint without relying on its ordinal.
do $$
declare state_check name;
begin
  select conname into strict state_check from pg_constraint
    where conrelid='public.matches'::regclass and contype='c'
    and pg_get_constraintdef(oid) like '%winner_id%' and pg_get_constraintdef(oid) like '%status%';
  execute format('alter table public.matches drop constraint %I',state_check);
end $$;
alter table public.matches
  add column format text not null default 'single_elimination',
  add foreign key(tournament_id,format) references public.tournaments(id,format),
  add constraint match_result_by_format check (
    (format='single_elimination' or next_match_id is null) and (
      (status='waiting' and format='single_elimination' and (participant1_id is null or participant2_id is null)
        and score1 is null and score2 is null and winner_id is null) or
      (status='ready' and participant1_id is not null and participant2_id is not null
        and score1 is null and score2 is null and winner_id is null) or
      (status='completed' and participant1_id is not null and participant2_id is not null
        and score1 is not null and score2 is not null and (
          (format='single_elimination' and winner_id is not null and winner_id in (participant1_id,participant2_id)) or
          (format='round_robin' and winner_id is not distinct from
            case when score1>score2 then participant1_id when score2>score1 then participant2_id else null end)
        ))
    ));

alter table matchmaking_private.tournament_events drop constraint tournament_events_type_check;
alter table matchmaking_private.tournament_events add constraint tournament_events_type_check
  check(type in ('create_tournament','import_tournament','add_participant',
    'remove_participant','checkpoint_participants','confirm_participants',
    'draw_bracket','record_result','correct_result','accept_invite',
    'record_league_result','correct_league_result','decide_league_title'));

-- Only the existing command role may write these new attributes.
grant insert (format,manual_title), update (manual_title) on public.tournaments to matchmaking_command;
commit;
