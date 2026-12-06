// Edge Function (#18): fetch AP, Reuters, NPR and BBC RSS server-side
// (browsers can't — CORS), parse, and cache into `feed_items`.
//
// Deploy:  supabase functions deploy refresh-feed
// Invoke:  supabase.functions.invoke("refresh-feed") from the app (#20).
//
// Each source is fetched and stored independently: one failing feed is
// reported in the response but never blocks the other three.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { FEEDS, toFeedRows, type FeedConfig } from "../_shared/feeds.ts";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const FETCH_TIMEOUT_MS = 10_000;
/** Items not seen in any refresh for this long are pruned. */
const RETENTION_DAYS = 14;

// The anon key is enough: feed_items' RLS policy is intentionally
// permissive (see the migration). Keeps the service-role key out of play.
const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_ANON_KEY")!,
);

type SourceResult =
  | { source: string; ok: true; count: number }
  | { source: string; ok: false; error: string };

async function refreshFeed(
  feed: FeedConfig,
  fetchedAt: string,
): Promise<SourceResult> {
  try {
    const response = await fetch(feed.url, {
      headers: { "User-Agent": "News4Dummies RSS reader" },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);

    const rows = toFeedRows(feed, await response.text(), fetchedAt);
    if (rows.length === 0) throw new Error("feed returned no items");

    const { error } = await supabase
      .from("feed_items")
      .upsert(rows, { onConflict: "guid" });
    if (error) throw new Error(error.message);

    return { source: feed.source, ok: true, count: rows.length };
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    console.error(`refresh-feed: ${feed.source} failed: ${error}`);
    return { source: feed.source, ok: false, error };
  }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });

  const fetchedAt = new Date().toISOString();
  const sources = await Promise.all(
    FEEDS.map((feed) => refreshFeed(feed, fetchedAt)),
  );

  // Upserts bump fetched_at on every item still in a feed, so anything
  // older has dropped out of all feeds for RETENTION_DAYS.
  const cutoff = new Date(Date.now() - RETENTION_DAYS * 864e5).toISOString();
  await supabase.from("feed_items").delete().lt("fetched_at", cutoff);

  return new Response(JSON.stringify({ fetchedAt, sources }), {
    status: sources.some((s) => s.ok) ? 200 : 502,
    headers: { ...CORS, "Content-Type": "application/json" },
  });
});
