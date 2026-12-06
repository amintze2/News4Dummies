# Seed articles (#22)

Hand-copied full-text articles for Iteration 1, so My Articles and Reading Mode have real content before the iOS Shortcut ingestion arrives in Iteration 2.

## Not committed — on purpose

`seed/articles/` is **gitignored**. This repository is public, and committing full AP/Reuters/NPR/BBC article text here would republish it, which is the thing `docs/iteration-1-plan.md` ("Security & Content Decisions") is careful to avoid. Share the files between Anna and Lucy directly (AirDrop, a shared drive), not through git.

## Adding articles

1. Read the article normally in your browser and copy its text.
2. Copy `seed/example-article.md` to `seed/articles/<anything>.md` and fill in the header and the text.
3. `npm run seed -- --check` lists each file with its word count and warns about plan targets you haven't met yet. The plan asks for six articles covering all four sources, at least one over 3,000 words and at least one under 400.
4. `npm run seed` writes them to Supabase (needs `.env`). It's safe to re-run, because existing `(user, url)` rows are updated, not duplicated.

The script never fetches anything from the news sites. It only reads these files and calls `createArticle`.
