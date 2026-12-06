import { normalizeArticleUrl } from "@/features/articles/normalize";
import { supabase } from "@/lib/supabase";
import { useAsyncData } from "@/lib/useAsyncData";
import { useCallback, useMemo, useRef, useState } from "react";

const FEED_LIMIT = 100;
/** Older than this and opening the feed triggers a background refresh. */
const STALE_AFTER_MS = 10 * 60 * 1000;

type SourceResult = { source: string; ok: boolean };
type RefreshResult = { fetchedAt: string; sources: SourceResult[] };

export function useFeed(userId: string) {
  const items = useAsyncData("feed", async () => {
    const { data, error } = await supabase
      .from("feed_items")
      .select()
      .order("published_at", { ascending: false, nullsFirst: false })
      .limit(FEED_LIMIT);
    if (error) throw new Error(error.message);
    return data;
  });

  // URLs the user has saved, normalized the same way createArticle stores
  // them, so a BBC feed link with ?at_medium=RSS still matches.
  const saved = useAsyncData(`saved-urls:${userId}`, async () => {
    const { data, error } = await supabase
      .from("articles")
      .select("url")
      .eq("user_id", userId);
    if (error) throw new Error(error.message);
    return new Set(data.map((row) => row.url));
  });

  const [refreshing, setRefreshing] = useState(false);
  const [failedSources, setFailedSources] = useState<string[]>([]);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const inFlight = useRef(false);

  const { reload: reloadItems } = items;
  const { reload: reloadSaved } = saved;

  /** Ask the Edge Function to re-fetch RSS, then re-read the cache. */
  const refresh = useCallback(async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setRefreshing(true);
    try {
      const { data, error } =
        await supabase.functions.invoke<RefreshResult>("refresh-feed");
      if (error || !data) {
        setRefreshError("Couldn't refresh. Showing the last saved headlines.");
        setFailedSources([]);
      } else {
        setRefreshError(null);
        setFailedSources(
          data.sources.filter((s) => !s.ok).map((s) => s.source),
        );
      }
      await Promise.all([reloadItems(), reloadSaved()]);
    } finally {
      inFlight.current = false;
      setRefreshing(false);
    }
  }, [reloadItems, reloadSaved]);

  const isStale = useCallback(() => {
    const newest = items.data?.reduce(
      (max, item) => Math.max(max, Date.parse(item.fetched_at)),
      0,
    );
    return !newest || Date.now() - newest > STALE_AFTER_MS;
  }, [items.data]);

  const savedUrls = saved.data;
  const isSaved = useMemo(() => {
    return (url: string) => {
      if (!savedUrls?.size) return false;
      try {
        return savedUrls.has(normalizeArticleUrl(url));
      } catch {
        return false;
      }
    };
  }, [savedUrls]);

  return {
    items: items.data,
    loading: items.loading,
    error: items.error,
    refreshing,
    refresh,
    isStale,
    reloadSaved,
    failedSources,
    refreshError,
    isSaved,
  };
}
