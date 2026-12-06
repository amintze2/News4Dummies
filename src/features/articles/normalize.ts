// Normalization for everything written to `articles`.
//
// STABLE CONTRACT — read before changing. Iteration 2 anchors highlights to
// character offsets in the stored `body_text`. Any change to
// `normalizeBodyText` changes those offsets for newly saved articles and
// makes old and new rows disagree. If it must change, version it and
// migrate stored highlights in the same PR.
//
// Imports in this folder use relative `.ts` paths (no `@/` alias) so the
// Node seed script can run them directly with type stripping.

/**
 * Body text rules, applied in this order:
 *
 * 1. Unicode NFC (so "é" is one code point whether pasted from Safari or a
 *    Shortcut).
 * 2. Line endings: CRLF, CR, U+2028 and U+2029 all become "\n".
 * 3. Zero-width characters (U+200B–U+200D, U+2060, U+FEFF) are removed.
 * 4. Tabs and exotic spaces (NBSP, U+2000–U+200A, U+202F, U+205F, U+3000)
 *    become a plain space.
 * 5. Each line: runs of spaces collapse to one, then the line is trimmed.
 * 6. Empty lines are dropped. Every remaining line is one paragraph.
 * 7. Paragraphs are joined with exactly "\n\n".
 *
 * So the stored text never starts or ends with whitespace, never has a
 * single "\n", and `body_text.split("\n\n")` yields the paragraphs. Browser
 * copies don't hard-wrap prose, so treating each line as a paragraph is
 * safe for the sources we read.
 */
export function normalizeBodyText(raw: string): string {
  return raw
    .normalize("NFC")
    .replace(/\r\n?|[\u2028\u2029]/g, "\n")
    .replace(/[\u200B-\u200D\u2060\uFEFF]/g, "")
    .replace(/[\t\u00A0\u2000-\u200A\u202F\u205F\u3000]/g, " ")
    .split("\n")
    .map((line) => line.replace(/ {2,}/g, " ").trim())
    .filter((line) => line.length > 0)
    .join("\n\n");
}

/** Single-line fields (title, author): whitespace collapsed and trimmed. */
export function normalizeLine(raw: string | null | undefined): string {
  return (raw ?? "")
    .normalize("NFC")
    .replace(/[\s\u00A0\u200B-\u200D\uFEFF]+/g, " ")
    .trim();
}

const TRACKING_PARAMS = /^(utm_.*|at_.*|fbclid|gclid|ocid|cmpid|smid)$/i;

/**
 * URL identity for the `(user_id, url)` upsert: the same article saved
 * twice must normalize to the same string. Lowercases the host (via URL),
 * drops the fragment and known tracking parameters, keeps everything else.
 * Throws on anything that isn't an http(s) URL.
 */
export function normalizeArticleUrl(raw: string): string {
  let url: URL;
  try {
    url = new URL(raw.trim());
  } catch {
    throw new Error("That URL isn't valid.");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("URL must start with http:// or https://");
  }
  url.hash = "";
  // Copy the keys first: deleting while iterating the live list skips some.
  for (const key of Array.from(url.searchParams.keys())) {
    if (TRACKING_PARAMS.test(key)) url.searchParams.delete(key);
  }
  return url.toString();
}

export const SOURCES = ["AP", "Reuters", "NPR", "BBC"] as const;
export type Source = (typeof SOURCES)[number];

const SOURCE_HOSTS: [RegExp, Source][] = [
  [/(^|\.)apnews\.com$/, "AP"],
  [/(^|\.)reuters\.com$/, "Reuters"],
  [/(^|\.)npr\.org$/, "NPR"],
  [/(^|\.)bbc\.(co\.uk|com)$/, "BBC"],
];

/** Infer one of the four sources from an article URL, or null. */
export function sourceFromUrl(raw: string): Source | null {
  try {
    const host = new URL(raw.trim()).hostname;
    return SOURCE_HOSTS.find(([pattern]) => pattern.test(host))?.[1] ?? null;
  } catch {
    return null;
  }
}
