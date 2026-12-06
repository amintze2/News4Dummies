import { ArticleCard, ArticleCardSkeleton } from "@/components/ArticleCard";
import { PageHeader } from "@/components/PageHeader";
import { Button, buttonVariants } from "@/components/ui/button";
import { notifyArticlesChanged } from "@/features/articles/articleEvents";
import { useCurrentUser } from "@/features/session/sessionContext";
import { supabase } from "@/lib/supabase";
import { useAsyncData } from "@/lib/useAsyncData";
import { useRefreshTriggers } from "@/lib/useRefreshTriggers";
import { BookOpen, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

const LIST_COLUMNS = "id, title, source, author, published_at, created_at";

export function MyArticlesPage() {
  const user = useCurrentUser();
  const [hidden, setHidden] = useState<Set<string>>(new Set());
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const { data, error, loading, reload } = useAsyncData(
    `my-articles:${user.id}`,
    async () => {
      const { data, error } = await supabase
        .from("articles")
        .select(LIST_COLUMNS)
        .eq("user_id", user.id)
        .not("body_text", "is", null)
        .neq("body_text", "")
        .order("created_at", { ascending: false });
      if (error) throw new Error(error.message);
      return data;
    },
  );
  useRefreshTriggers("/my-articles", () => void reload());

  async function remove(id: string) {
    setDeleteError(null);
    setHidden((h) => new Set(h).add(id)); // optimistic
    const { error } = await supabase
      .from("articles")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id);
    if (error) {
      setDeleteError(`Couldn't delete: ${error.message}`);
      setHidden((h) => {
        const next = new Set(h);
        next.delete(id);
        return next;
      });
      return;
    }
    notifyArticlesChanged();
  }

  const articles = data?.filter((a) => !hidden.has(a.id));

  return (
    <div>
      <PageHeader
        title="My Articles"
        actions={
          // TEMPORARY (#23): dev paste form entry point
          <Link
            to="/dev/add-article"
            aria-label="Add article (dev)"
            className={buttonVariants({ variant: "ghost", size: "icon" })}
          >
            <Plus className="size-5" />
          </Link>
        }
      />

      {deleteError && (
        <p role="alert" className="text-destructive px-4 text-sm">
          {deleteError}
        </p>
      )}

      {error && !data && (
        <div className="flex flex-col items-start gap-3 p-4">
          <p className="text-destructive text-sm">
            Couldn't load your articles: {error}
          </p>
          <Button variant="outline" onClick={() => void reload()}>
            Try again
          </Button>
        </div>
      )}

      {loading && !data && (
        <div className="divide-border divide-y">
          {Array.from({ length: 4 }, (_, i) => (
            <ArticleCardSkeleton key={i} />
          ))}
        </div>
      )}

      {articles?.length === 0 && <EmptyState />}

      {articles && articles.length > 0 && (
        <ul className="divide-border divide-y">
          {articles.map((article) => (
            <ArticleRow
              key={article.id}
              article={article}
              onDelete={() => void remove(article.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

type ListArticle = {
  id: string;
  title: string;
  source: string | null;
  author: string | null;
  published_at: string | null;
};

function ArticleRow({
  article,
  onDelete,
}: {
  article: ListArticle;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  return (
    <li className="flex items-start">
      <Link
        to={`/article/${article.id}`}
        className="active:bg-muted min-w-0 flex-1"
      >
        <ArticleCard
          title={article.title}
          source={article.source}
          author={article.author}
          publishedAt={article.published_at}
          isSaved={false}
        />
      </Link>
      {confirming ? (
        <div className="flex shrink-0 flex-col gap-1 py-3 pr-3">
          <Button size="sm" variant="destructive" onClick={onDelete}>
            Delete
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setConfirming(false)}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <Button
          variant="ghost"
          size="icon"
          className="text-muted-foreground mt-2 mr-2 shrink-0"
          aria-label={`Delete "${article.title}"`}
          onClick={() => setConfirming(true)}
        >
          <Trash2 />
        </Button>
      )}
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center gap-3 px-8 py-16 text-center">
      <BookOpen className="text-muted-foreground size-10" aria-hidden />
      <h2 className="font-semibold">No saved articles yet</h2>
      <p className="text-muted-foreground text-sm">
        For now, add one with the dev form: paste an article you copied from
        your browser. (In Iteration 2 you'll save straight from Safari with the
        iOS Shortcut.)
      </p>
      {/* TEMPORARY (#23): rewrite to describe the Shortcut in Iteration 2 */}
      <Link to="/dev/add-article" className={buttonVariants()}>
        Add article (dev)
      </Link>
    </div>
  );
}
