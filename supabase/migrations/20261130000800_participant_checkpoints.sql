begin;

-- New business command; authorization, RLS and grants remain unchanged.
alter table matchmaking_private.tournament_events drop constraint tournament_events_type_check;
alter table matchmaking_private.tournament_events add constraint tournament_events_type_check
  check(type in ('create_tournament','import_tournament','add_participant',
    'remove_participant','checkpoint_participants','draw_bracket','record_result',
    'correct_result','accept_invite'));

commit;
