import { formatRelativeTime } from "@/lib/relativeTime";
import { cn } from "@/lib/utils";
import { BookmarkCheck } from "lucide-react";

export type ArticleCardProps = {
  title: string;
  source: string | null;
  author: string | null;
  publishedAt: string | null;
  summary?: string | null;
  isSaved: boolean;
  className?: string;
};

/**
 * Shared by the What's New feed (#20) and My Articles (#24). Purely
 * presentational: the parent decides what tapping does (open in Safari vs.
 * Reading Mode) by wrapping it in a link, so both screens use this unforked.
 */
export function ArticleCard({
  title,
  source,
  author,
  publishedAt,
  summary,
  isSaved,
  className,
}: ArticleCardProps) {
  const when = formatRelativeTime(publishedAt);
  const meta = [source, author, when].filter(Boolean);

  return (
    <article className={cn("flex flex-col gap-1 px-4 py-3", className)}>
      <div className="text-muted-foreground flex items-center gap-1.5 text-xs">
        {isSaved && (
          <span className="text-primary inline-flex items-center gap-0.5 font-medium">
            <BookmarkCheck className="size-3.5" aria-hidden />
            Saved
          </span>
        )}
        {isSaved && meta.length > 0 && <span aria-hidden>·</span>}
        <span className="truncate">
          {meta.map((part, index) => (
            <span key={index}>
              {index > 0 && <span aria-hidden> · </span>}
              {index === 0 ? (
                <span className="text-foreground font-medium">{part}</span>
              ) : (
                part
              )}
            </span>
          ))}
        </span>
      </div>
      <h2 className="text-base leading-snug font-semibold">{title}</h2>
      {summary && (
        <p className="text-muted-foreground line-clamp-3 text-sm leading-relaxed">
          {summary}
        </p>
      )}
    </article>
  );
}

/** Placeholder with the card's footprint, for loading states. */
export function ArticleCardSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-2 px-4 py-3" aria-hidden>
      <div className="bg-muted h-3 w-1/3 rounded" />
      <div className="bg-muted h-4 w-5/6 rounded" />
      <div className="bg-muted h-3 w-full rounded" />
      <div className="bg-muted h-3 w-2/3 rounded" />
    </div>
  );
}
