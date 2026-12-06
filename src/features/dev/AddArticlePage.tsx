// TEMPORARY (#23). Dev-only paste form, unauthenticated, writes to the DB.
// Delete this file, its route in AppShell and its links in My Articles when
// Iteration 2's ingest endpoint (R7) ships. Nothing else may import it.

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { notifyArticlesChanged } from "@/features/articles/articleEvents";
import { createArticle } from "@/features/articles/createArticle";
import { SOURCES, sourceFromUrl } from "@/features/articles/normalize";
import { useCurrentUser } from "@/features/session/sessionContext";
import { supabase } from "@/lib/supabase";
import { ChevronLeft, FlaskConical } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useBack } from "@/lib/useBack";

const fieldClass =
  "border-input focus-visible:border-ring focus-visible:ring-ring/50 w-full rounded-lg border bg-transparent px-3 text-base outline-none focus-visible:ring-3";

export function AddArticlePage() {
  const user = useCurrentUser();
  const navigate = useNavigate();
  const goBack = useBack("/my-articles");
  const [form, setForm] = useState({
    url: "",
    title: "",
    source: "",
    author: "",
    publishedAt: "",
    bodyText: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (field: keyof typeof form) => (value: string) =>
    setForm((f) => ({ ...f, [field]: value }));

  function onUrlBlur() {
    const inferred = sourceFromUrl(form.url);
    if (inferred && !form.source) set("source")(inferred);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const row = await createArticle(supabase, { userId: user.id, ...form });
      notifyArticlesChanged();
      navigate(`/article/${row.id}`, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save.");
      setSaving(false);
    }
  }

  const words = form.bodyText.split(/\s+/).filter(Boolean).length;

  return (
    <div className="bg-background fixed inset-0 z-20 overflow-y-auto">
      <header
        className="bg-background/90 border-border sticky top-0 z-10 flex items-center border-b px-2 pb-2 backdrop-blur"
        style={{ paddingTop: "calc(0.5rem + env(safe-area-inset-top))" }}
      >
        <Button variant="ghost" onClick={goBack} className="gap-0.5">
          <ChevronLeft className="size-5" />
          Back
        </Button>
        <h1 className="flex-1 pr-16 text-center font-semibold">Add article</h1>
      </header>

      <form
        onSubmit={onSubmit}
        className="mx-auto flex max-w-xl flex-col gap-4 p-4"
        style={{ paddingBottom: "calc(2rem + env(safe-area-inset-bottom))" }}
      >
        <p className="flex gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
          <FlaskConical className="mt-0.5 size-4 shrink-0" aria-hidden />
          <span>
            <strong>Temporary dev tool.</strong> Paste an article you copied
            from your browser. This form goes away when the iOS Shortcut arrives
            in Iteration 2.
          </span>
        </p>

        <Field label="URL" htmlFor="add-url">
          <Input
            id="add-url"
            type="url"
            inputMode="url"
            required
            value={form.url}
            onChange={(e) => set("url")(e.target.value)}
            onBlur={onUrlBlur}
          />
        </Field>
        <Field label="Title" htmlFor="add-title">
          <Input
            id="add-title"
            required
            value={form.title}
            onChange={(e) => set("title")(e.target.value)}
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Source" htmlFor="add-source">
            <select
              id="add-source"
              className={`${fieldClass} h-9`}
              value={form.source}
              onChange={(e) => set("source")(e.target.value)}
            >
              <option value="">—</option>
              {SOURCES.map((source) => (
                <option key={source}>{source}</option>
              ))}
            </select>
          </Field>
          <Field label="Published" htmlFor="add-date">
            <Input
              id="add-date"
              type="date"
              value={form.publishedAt}
              onChange={(e) => set("publishedAt")(e.target.value)}
            />
          </Field>
        </div>
        <Field label="Author" htmlFor="add-author">
          <Input
            id="add-author"
            value={form.author}
            onChange={(e) => set("author")(e.target.value)}
          />
        </Field>
        <Field label={`Article text · ${words} words`} htmlFor="add-body">
          <textarea
            id="add-body"
            required
            rows={12}
            className={`${fieldClass} py-2 leading-relaxed`}
            value={form.bodyText}
            onChange={(e) => set("bodyText")(e.target.value)}
          />
        </Field>

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Saving…" : "Save to My Articles"}
        </Button>
      </form>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-muted-foreground text-sm">
        {label}
      </label>
      {children}
    </div>
  );
}
