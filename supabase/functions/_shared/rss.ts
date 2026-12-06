// Minimal RSS 2.0 parser for the four feeds we read. Dependency-free on
// purpose: it runs in the Deno Edge Function and is unit tested under Node
// (Vitest) unchanged. Not a general XML parser — it extracts the handful of
// <item> fields we store and nothing else.

export type RssItem = {
  guid: string;
  title: string;
  link: string;
  /** Plain text: HTML stripped, entities decoded, whitespace collapsed. */
  description: string;
  author: string | null;
  /** ISO timestamp, or null when missing/unparseable. */
  publishedAt: string | null;
};

export function parseRss(xml: string): RssItem[] {
  const items: RssItem[] = [];
  for (const block of xml.match(/<item\b[\s\S]*?<\/item>/g) ?? []) {
    const title = toPlainText(readTag(block, "title"));
    const link = toPlainText(readTag(block, "link"));
    if (!title || !link) continue;

    const date = new Date(toPlainText(readTag(block, "pubDate")));
    items.push({
      guid: toPlainText(readTag(block, "guid")) || link,
      title,
      link,
      description: toPlainText(readTag(block, "description")),
      author:
        toPlainText(readTag(block, "dc:creator")) ||
        toPlainText(readTag(block, "author")) ||
        null,
      publishedAt: Number.isNaN(date.getTime()) ? null : date.toISOString(),
    });
  }
  return items;
}

function readTag(block: string, name: string): string {
  const match = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)</${name}>`).exec(
    block,
  );
  return match?.[1] ?? "";
}

/**
 * XML text -> plain text. CDATA sections are taken verbatim, everything
 * else is entity-decoded; the result may be HTML (descriptions often are),
 * so tags are then stripped and HTML entities decoded once more.
 */
export function toPlainText(raw: string): string {
  const xmlText = raw
    .split(/(<!\[CDATA\[[\s\S]*?\]\]>)/)
    .map((part) =>
      part.startsWith("<![CDATA[") ? part.slice(9, -3) : decodeEntities(part),
    )
    .join("");
  return decodeEntities(xmlText.replace(/<[^>]*>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

const NAMED: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
};

function decodeEntities(text: string): string {
  return text.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (entity, body: string) => {
      if (body[0] === "#") {
        const code =
          body[1] === "x" || body[1] === "X"
            ? parseInt(body.slice(2), 16)
            : parseInt(body.slice(1), 10);
        return Number.isFinite(code) && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : entity;
      }
      return NAMED[body.toLowerCase()] ?? entity;
    },
  );
}
