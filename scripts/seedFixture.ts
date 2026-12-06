// Parses and sanity-checks the hand-copied seed fixture (#22). Pure — no I/O
// beyond what the caller passes in — so it's unit tested.

export type SeedArticle = {
  file: string;
  user: string;
  title: string;
  url: string;
  source: string;
  author: string | null;
  publishedAt: string | null;
  bodyText: string;
};

const REQUIRED = ["user", "title", "url", "source"] as const;

/**
 * One article per Markdown file:
 *
 *   ---
 *   user: Lucy
 *   title: Headline as shown on the page
 *   url: https://www.npr.org/...
 *   source: NPR
 *   author: Jane Doe            (optional)
 *   publishedAt: 2026-12-06     (optional)
 *   ---
 *   Article text, pasted as copied from the browser.
 */
export function parseSeedFile(file: string, contents: string): SeedArticle {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(contents);
  if (!match) throw new Error(`${file}: missing --- front matter block`);

  const fields: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const colon = line.indexOf(":");
    if (colon === -1)
      throw new Error(`${file}: bad front matter line "${line}"`);
    fields[line.slice(0, colon).trim()] = line.slice(colon + 1).trim();
  }

  for (const key of REQUIRED) {
    if (!fields[key]) throw new Error(`${file}: front matter needs "${key}"`);
  }
  const bodyText = match[2].trim();
  if (!bodyText) throw new Error(`${file}: no article text after front matter`);

  return {
    file,
    user: fields.user,
    title: fields.title,
    url: fields.url,
    source: fields.source,
    author: fields.author || null,
    publishedAt: fields.publishedAt || null,
    bodyText,
  };
}

export function wordCount(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Plan targets from docs/iteration-1-plan.md R4. Warnings, not errors. */
export function fixtureWarnings(
  articles: SeedArticle[],
  sources: readonly string[],
): string[] {
  const warnings: string[] = [];
  if (articles.length < 6) {
    warnings.push(`only ${articles.length} articles (plan asks for six)`);
  }
  const missing = sources.filter((s) => !articles.some((a) => a.source === s));
  if (missing.length) warnings.push(`no article from ${missing.join(", ")}`);
  const counts = articles.map((a) => wordCount(a.bodyText));
  if (!counts.some((n) => n > 3000)) warnings.push("none over 3,000 words");
  if (!counts.some((n) => n < 400)) warnings.push("none under 400 words");
  return warnings;
}
