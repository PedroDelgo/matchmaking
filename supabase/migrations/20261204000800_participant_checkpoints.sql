begin;
-- Only the existing restricted command service may rename confirmed participants.
-- Client roles keep their existing read-only grants and RLS.
grant update (display_name) on public.participants to matchmaking_command;
alter table matchmaking_private.tournament_events drop constraint tournament_events_type_check;
-- A database upgrading from the other 008 lineage may already contain legacy
-- checkpoints. Keep those immutable events valid during this intermediate step.
alter table matchmaking_private.tournament_events add constraint tournament_events_type_check check(type in
  ('create_tournament','import_tournament','add_participant','remove_participant','checkpoint_participants','confirm_participants','draw_bracket','record_result','correct_result','accept_invite'));
commit;
