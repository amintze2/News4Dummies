import { ArticleCard, ArticleCardSkeleton } from "@/components/ArticleCard";
import { PageHeader } from "@/components/PageHeader";
import { PullToRefresh } from "@/components/PullToRefresh";
import { Button } from "@/components/ui/button";
import { useFeed } from "@/features/feed/useFeed";
import { useCurrentUser } from "@/features/session/sessionContext";
import { useRefreshTriggers } from "@/lib/useRefreshTriggers";
import { cn } from "@/lib/utils";
import { Newspaper, RefreshCw } from "lucide-react";
import { useEffect, useRef } from "react";

export function WhatsNewPage() {
  const user = useCurrentUser();
  const feed = useFeed(user.id);
  const { refresh, isStale, reloadSaved } = feed;

  // Serve the cached feed instantly; refresh in the background if stale.
  const checkedOnLoad = useRef(false);
  useEffect(() => {
    if (feed.loading || checkedOnLoad.current) return;
    checkedOnLoad.current = true;
    if (isStale()) void refresh();
  }, [feed.loading, isStale, refresh]);

  useRefreshTriggers("/", () => {
    void reloadSaved();
    if (isStale()) void refresh();
  });

  const items = feed.items ?? [];

  return (
    <PullToRefresh
      onRefresh={() => void refresh()}
      refreshing={feed.refreshing}
    >
      <PageHeader
        title="What's New"
        actions={
          <Button
            variant="ghost"
            size="icon"
            aria-label="Refresh headlines"
            disabled={feed.refreshing}
            onClick={() => void refresh()}
          >
            <RefreshCw className={cn(feed.refreshing && "animate-spin")} />
          </Button>
        }
      />

      {(feed.refreshError || feed.failedSources.length > 0) && (
        <p className="text-muted-foreground mx-4 mb-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs">
          {feed.refreshError ??
            `Couldn't reach ${feed.failedSources.join(" and ")} just now. Showing everything else.`}
        </p>
      )}

      {feed.error && !feed.items && (
        <div className="flex flex-col items-start gap-3 p-4">
          <p className="text-destructive text-sm">
            Couldn't load headlines: {feed.error}
          </p>
          <Button variant="outline" onClick={() => void refresh()}>
            Try again
          </Button>
        </div>
      )}

      {feed.loading && !feed.items && (
        <div className="divide-border divide-y">
          {Array.from({ length: 6 }, (_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      )}

      {feed.items && items.length === 0 && (
        <div className="flex flex-col items-center gap-3 px-8 py-16 text-center">
          <Newspaper className="text-muted-foreground size-10" aria-hidden />
          <h2 className="font-semibold">
            {feed.refreshing ? "Fetching headlines…" : "No headlines yet"}
          </h2>
          <p className="text-muted-foreground text-sm">
            Headlines from AP, Reuters, NPR and BBC show up here. Pull down to
            refresh.
          </p>
        </div>
      )}

      {items.length > 0 && (
        <ul className="divide-border divide-y">
          {items.map((item) => (
            <li key={item.id}>
              <a
                href={item.url}
                target="_blank"
                rel="noopener noreferrer"
                className="active:bg-muted block"
              >
                <ArticleCard
                  title={item.title}
                  source={item.source}
                  author={item.author}
                  publishedAt={item.published_at}
                  summary={item.summary}
                  isSaved={feed.isSaved(item.url)}
                />
              </a>
            </li>
          ))}
        </ul>
      )}
    </PullToRefresh>
  );
}
