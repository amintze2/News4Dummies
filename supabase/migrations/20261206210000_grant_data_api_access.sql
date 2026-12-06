-- Newer Supabase projects no longer grant the API roles access to tables
-- created in `public` automatically, so the app's anon/publishable key got
-- "permission denied for table users". Grant it explicitly. Row access is
-- still governed by the (intentionally permissive) RLS policies in the
-- init migration — see docs/iteration-1-plan.md, "Security & Content
-- Decisions". Projects created before the change already had these grants;
-- re-granting is a no-op there.

grant usage on schema public to anon, authenticated;

grant select, insert, update, delete
  on public.users, public.feed_items, public.articles
  to anon, authenticated;
