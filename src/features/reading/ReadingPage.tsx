import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/session/sessionContext";
import { supabase } from "@/lib/supabase";
import { useAsyncData } from "@/lib/useAsyncData";
import { ChevronLeft, ExternalLink, Sparkles } from "lucide-react";
import { useBack } from "@/lib/useBack";
import { useParams } from "react-router-dom";
import { useScrollMemory } from "./useScrollMemory";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export function ReadingPage() {
  const { id = "" } = useParams();
  const user = useCurrentUser();
  const goBack = useBack("/my-articles");

  const {
    data: article,
    error,
    loading,
    reload,
  } = useAsyncData(`article:${user.id}:${id}`, async () => {
    // A malformed id would make Postgres reject the uuid cast; that's a
    // "not found", not an error.
    if (!UUID.test(id)) return null;
    const { data, error } = await supabase
      .from("articles")
      .select()
      .eq("id", id)
      .eq("user_id", user.id) // per-user scoping (R1)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

  const scrollRef = useScrollMemory(`n4d.scroll.${id}`, Boolean(article));

  const paragraphs = article?.body_text?.split("\n\n") ?? [];
  const published = article?.published_at
    ? dateFormat.format(new Date(article.published_at))
    : null;

  return (
    <div
      ref={scrollRef}
      className="bg-background fixed inset-0 z-20 overflow-y-auto overscroll-contain"
    >
      <header
        className="bg-background/90 border-border sticky top-0 z-10 flex items-center gap-2 border-b px-2 pb-2 backdrop-blur"
        style={{
          paddingTop: "calc(0.5rem + env(safe-area-inset-top))",
          paddingLeft: "max(0.5rem, env(safe-area-inset-left))",
          paddingRight: "max(0.5rem, env(safe-area-inset-right))",
        }}
      >
        <Button variant="ghost" onClick={goBack} className="gap-0.5">
          <ChevronLeft className="size-5" />
          Back
        </Button>
        <span className="text-muted-foreground flex-1 truncate text-center text-sm">
          {article?.source}
        </span>
        <Button
          variant="outline"
          disabled
          title="Interactive Mode arrives in Iteration 2"
        >
          <Sparkles />
          Interactive
        </Button>
      </header>

      <main
        className="mx-auto max-w-[38rem] px-5 pt-6"
        style={{ paddingBottom: "calc(3rem + env(safe-area-inset-bottom))" }}
      >
        {loading && !article && <ReadingSkeleton />}

        {error && (
          <div className="flex flex-col items-start gap-3">
            <p className="text-destructive text-sm">
              Couldn't load this article: {error}
            </p>
            <Button variant="outline" onClick={() => void reload()}>
              Try again
            </Button>
          </div>
        )}

        {!loading && !error && !article && (
          <p className="text-muted-foreground">
            This article isn't in your collection.
          </p>
        )}

        {article && (
          <article>
            <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-balance">
              {article.title}
            </h1>
            <p className="text-muted-foreground mt-3 text-sm">
              {[article.source, article.author, published]
                .filter(Boolean)
                .join(" · ")}
            </p>
            <OriginalLink url={article.url} source={article.source} />

            <div className="mt-8 font-serif text-[1.1875rem] leading-[1.7] [overflow-wrap:anywhere]">
              {paragraphs.map((paragraph, index) => (
                <p key={index} className="mb-[1.1em]">
                  {paragraph}
                </p>
              ))}
            </div>

            <div className="border-border mt-10 border-t pt-4">
              <OriginalLink url={article.url} source={article.source} />
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

function OriginalLink({ url, source }: { url: string; source: string | null }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="text-primary mt-2 inline-flex items-center gap-1 text-sm underline-offset-4 hover:underline"
    >
      Read the original{source ? ` on ${source}` : ""}
      <ExternalLink className="size-3.5" aria-hidden />
    </a>
  );
}

function ReadingSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3" aria-hidden>
      <div className="bg-muted h-7 w-11/12 rounded" />
      <div className="bg-muted h-7 w-2/3 rounded" />
      <div className="bg-muted mt-2 h-3 w-1/3 rounded" />
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="bg-muted mt-4 h-4 w-full rounded" />
      ))}
    </div>
  );
}
