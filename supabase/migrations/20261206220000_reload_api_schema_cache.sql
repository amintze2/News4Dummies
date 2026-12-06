-- `alter extension citext set schema extensions` (previous migration) doesn't
-- fire PostgREST's automatic schema-cache reload, so the API kept referring
-- to `public.citext` and every filter on users.name failed with
-- 'type "public.citext" does not exist'. Force a reload.
notify pgrst, 'reload schema';
