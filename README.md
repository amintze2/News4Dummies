# News4Dummies

## Local development

```bash
npm install
npm run dev
```

Build for production with `npm run build` (output in `dist/`). Pushes to `main` deploy automatically to GitHub Pages via `.github/workflows/deploy.yml`.

The app is a PWA (see `vite.config.ts`'s `VitePWA` block and `public/icons/`). The icons there are placeholders generated for scaffolding — swap them for real branding whenever that's decided.

## Backend (Supabase) setup

This app talks directly to Supabase (Postgres + Edge Functions) from the client — no custom server. Each contributor connects with their own local `.env`, but everyone points at the **same shared Supabase project** (one project, one set of tables, shared by Anna and Lucy — not one project per person).

One-time, whoever provisions the project:

1. Create a project at [supabase.com](https://supabase.com) (free tier is enough for Iteration 1).
2. `supabase link --project-ref <your-project-ref>` (get the ref from the project's dashboard URL or Settings -> General).
3. `supabase db push --remote` (newer CLIs default to a local database) to apply everything in `supabase/migrations/` — creates the `users`, `feed_items`, and `articles` tables with RLS enabled. See the migration file and `docs/iteration-1-plan.md` ("Security & Content Decisions") for why the RLS policies are intentionally permissive for Iteration 1.
4. Share the project URL and anon key (Settings -> API) with the other contributor out of band (not via git).

Every contributor, every machine:

```bash
cp .env.example .env
# fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY from step 4 above
```

`.env` is gitignored — never commit real keys. The anon key is safe to expose client-side (it's the publishable key, not the service-role key); don't use the service-role key anywhere in this repo.

### Deployed build (GitHub Pages)

The Pages workflow reads the same two values from **repository variables** (Settings -> Secrets and variables -> Actions -> Variables): `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`. Without them the deployed app shows a "Backend not configured" screen instead of crashing.

## Login

Login is name-only (see `docs/iteration-1-plan.md`, "Security & Content Decisions" — it is not authentication). The chosen user is stored in `localStorage` under `n4d.user`; tap the initial in any tab's header to switch user.

## RSS Edge Function (`refresh-feed`)

`supabase/functions/refresh-feed/` fetches AP, Reuters, NPR and BBC RSS server-side (browsers can't, because of CORS) and caches the items in `feed_items`. The app calls it on open and on pull-to-refresh. Deploy it after the migrations:

```bash
supabase functions deploy refresh-feed --no-verify-jwt
```

It uses the anon key that Supabase injects automatically, so there are no secrets to set. The parsing code in `supabase/functions/_shared/` is dependency-free and unit tested with the rest of the suite (`npm test`). Feed sources and why AP/Reuters come via Google News are documented in `supabase/functions/_shared/feeds.ts`.
