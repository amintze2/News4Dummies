import type { SupabaseClient } from "@supabase/supabase-js";
import type { ArticleRow, Database } from "../../lib/database.types.ts";
import {
  normalizeArticleUrl,
  normalizeBodyText,
  normalizeLine,
} from "./normalize.ts";

export type CreateArticleInput = {
  userId: string;
  title: string;
  url: string;
  source?: string | null;
  author?: string | null;
  /** Anything `Date` can parse; stored as ISO. Invalid -> error. */
  publishedAt?: string | null;
  bodyText: string;
};

/**
 * THE insert path for `articles`. The seed script (#22), the dev paste form
 * (#23) and Iteration 2's ingest endpoint all go through here — do not
 * write to `articles` anywhere else.
 *
 * Normalizes every field (see normalize.ts for the body-text contract),
 * then upserts on `(user_id, url)`: saving the same URL again updates that
 * row in place and keeps its original `created_at` and `id`.
 */
export async function createArticle(
  client: SupabaseClient<Database>,
  input: CreateArticleInput,
): Promise<ArticleRow> {
  const title = normalizeLine(input.title);
  if (!title) throw new Error("Title is required.");

  const url = normalizeArticleUrl(input.url);

  const bodyText = normalizeBodyText(input.bodyText);
  if (!bodyText) throw new Error("Article text is required.");

  let publishedAt: string | null = null;
  if (input.publishedAt?.trim()) {
    const date = new Date(input.publishedAt);
    if (Number.isNaN(date.getTime())) {
      throw new Error("Publish date isn't a valid date.");
    }
    publishedAt = date.toISOString();
  }

  const { data, error } = await client
    .from("articles")
    .upsert(
      {
        user_id: input.userId,
        title,
        url,
        source: normalizeLine(input.source) || null,
        author: normalizeLine(input.author) || null,
        published_at: publishedAt,
        body_text: bodyText,
      },
      { onConflict: "user_id,url" },
    )
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data;
}
