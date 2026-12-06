// Seed script (#22): inserts the hand-copied articles in seed/articles/*.md.
//
//   npm run seed            insert / update every fixture article
//   npm run seed -- --check validate the fixture only, no database writes
//
// It reads local files and talks only to our Supabase project. It never
// fetches anything from AP, Reuters, NPR or BBC — see docs/iteration-1-plan.md
// ("Security & Content Decisions"). Idempotent: createArticle upserts on
// (user_id, url), and users are create-or-reuse.

import { createClient } from "@supabase/supabase-js";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { createArticle } from "../src/features/articles/createArticle.ts";
import { SOURCES } from "../src/features/articles/normalize.ts";
import { findOrCreateUser } from "../src/features/session/users.ts";
import type { Database } from "../src/lib/database.types.ts";
import {
  fixtureWarnings,
  parseSeedFile,
  wordCount,
  type SeedArticle,
} from "./seedFixture.ts";

const FIXTURE_DIR = path.resolve(import.meta.dirname, "../seed/articles");
const checkOnly = process.argv.includes("--check");

function loadFixture(): SeedArticle[] {
  const files = existsSync(FIXTURE_DIR)
    ? readdirSync(FIXTURE_DIR)
        .filter((f) => f.endsWith(".md"))
        .sort()
    : [];
  if (files.length === 0) {
    throw new Error(
      `No articles in ${FIXTURE_DIR}. Copy seed/example-article.md there ` +
        "once per article and paste in text you copied from your browser.",
    );
  }
  return files.map((file) =>
    parseSeedFile(file, readFileSync(path.join(FIXTURE_DIR, file), "utf8")),
  );
}

async function main() {
  const articles = loadFixture();
  for (const a of articles) {
    console.log(
      `  ${a.file}: ${a.source}, ${wordCount(a.bodyText)} words, for ${a.user}`,
    );
  }
  for (const warning of fixtureWarnings(articles, SOURCES)) {
    console.warn(`  warning: ${warning}`);
  }
  if (checkOnly) return;

  if (existsSync(".env")) process.loadEnvFile(".env");
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error("Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env");
  }
  const client = createClient<Database>(url, key);

  const userIds = new Map<string, string>();
  for (const a of articles) {
    const key = a.user.toLowerCase();
    if (!userIds.has(key)) {
      userIds.set(key, (await findOrCreateUser(client, a.user)).id);
    }
    const row = await createArticle(client, {
      userId: userIds.get(key)!,
      title: a.title,
      url: a.url,
      source: a.source,
      author: a.author,
      publishedAt: a.publishedAt,
      bodyText: a.bodyText,
    });
    console.log(`  saved ${a.file} -> articles.id ${row.id}`);
  }
  console.log(`Seeded ${articles.length} articles.`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
