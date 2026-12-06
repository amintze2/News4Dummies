import { parseRss } from "./rss.ts";

export type FeedConfig = {
  source: "AP" | "Reuters" | "NPR" | "BBC";
  url: string;
  /** Publisher suffix some aggregators append to titles, e.g. " - Reuters". */
  titleSuffix?: RegExp;
  /** False when the feed's <description> is just the headline again. */
  hasSummary: boolean;
};

const googleNews = (site: string) =>
  `https://news.google.com/rss/search?q=${encodeURIComponent(`site:${site}`)}&hl=en-US&gl=US&ceid=US:en`;

/**
 * BBC and NPR publish official RSS. AP and Reuters no longer do: Reuters
 * shut its feeds down in 2020 and AP's site blocks automated requests. Both
 * come from Google News' per-site RSS instead: headline + link only, the
 * same "RSS carries no full text" property the plan relies on. (Third-party
 * "full-text RSS" mirrors exist; we deliberately don't use them — they
 * republish article bodies.) See docs/iteration-1-plan.md, R3.
 */
export const FEEDS: FeedConfig[] = [
  {
    source: "AP",
    url: googleNews("apnews.com"),
    titleSuffix: / - (AP News|The Associated Press)$/,
    hasSummary: false,
  },
  {
    source: "Reuters",
    url: googleNews("reuters.com"),
    titleSuffix: / - Reuters$/,
    hasSummary: false,
  },
  {
    source: "NPR",
    url: "https://feeds.npr.org/1001/rss.xml",
    hasSummary: true,
  },
  {
    source: "BBC",
    url: "https://feeds.bbci.co.uk/news/rss.xml",
    hasSummary: true,
  },
];

export type FeedRow = {
  guid: string;
  source: string;
  title: string;
  summary: string | null;
  url: string;
  author: string | null;
  published_at: string | null;
  fetched_at: string;
};

const MAX_ITEMS_PER_FEED = 30;
const MAX_SUMMARY = 400;

/** Parse one feed's XML into `feed_items` rows, deduplicated by guid. */
export function toFeedRows(
  feed: FeedConfig,
  xml: string,
  fetchedAt: string,
): FeedRow[] {
  const rows = new Map<string, FeedRow>();
  for (const item of parseRss(xml).slice(0, MAX_ITEMS_PER_FEED)) {
    const title = feed.titleSuffix
      ? item.title.replace(feed.titleSuffix, "")
      : item.title;
    const summary =
      feed.hasSummary && item.description
        ? truncate(item.description, MAX_SUMMARY)
        : null;
    rows.set(item.guid, {
      guid: item.guid,
      source: feed.source,
      title,
      summary,
      url: item.link,
      author: item.author,
      published_at: item.publishedAt,
      fetched_at: fetchedAt,
    });
  }
  return [...rows.values()];
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return text.slice(0, text.lastIndexOf(" ", max - 1)).trimEnd() + "…";
}
