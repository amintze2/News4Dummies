import { describe, expect, it } from "vitest";
import { FEEDS, toFeedRows } from "./feeds.ts";
import { parseRss, toPlainText } from "./rss.ts";

// Trimmed real-world shapes of each feed (Dec 2026).
const BBC = `<?xml version="1.0"?><rss><channel><title><![CDATA[BBC News]]></title>
<item>
  <title><![CDATA['No doubt' chairman knew of funding]]></title>
  <description><![CDATA[A document released by the league details the charges.]]></description>
  <link>https://www.bbc.co.uk/sport/football/articles/c60?at_medium=RSS&amp;at_campaign=rss</link>
  <guid isPermaLink="false">https://www.bbc.co.uk/sport/football/articles/c60#1</guid>
  <pubDate>Sun, 06 Dec 2026 18:46:09 GMT</pubDate>
  <media:thumbnail width="240" url="https://ichef.bbci.co.uk/x.jpg"/>
</item></channel></rss>`;

const NPR = `<rss><channel>
<item>
  <title>A skyscraper in Saudi Arabia&apos;s capital is hit</title>
  <description>Hit Sunday by Houthis &amp; others.</description>
  <pubDate>Sun, 06 Dec 2026 12:13:38 -0500</pubDate>
  <link>https://www.npr.org/2026/12/06/g-s1-157736/skyscraper</link>
  <guid>https://www.npr.org/2026/12/06/g-s1-157736/skyscraper</guid>
  <content:encoded><![CDATA[<p>Full-ish HTML we ignore</p>]]></content:encoded>
  <dc:creator>The Associated Press</dc:creator>
</item></channel></rss>`;

const GOOGLE = `<rss><channel>
<item><title>F-16 goes down over the Strait of Hormuz - AP News</title><link>https://news.google.com/rss/articles/CBMi123?oc=5</link><guid isPermaLink="false">CBMi123</guid><pubDate>Sun, 06 Dec 2026 17:27:00 GMT</pubDate><description>&lt;a href="https://news.google.com/rss/articles/CBMi123?oc=5"&gt;F-16 goes down&lt;/a&gt;&amp;nbsp;&amp;nbsp;&lt;font color="#6f6f6f"&gt;AP News&lt;/font&gt;</description><source url="https://apnews.com">AP News</source></item>
<item><title>Duplicate guid - AP News</title><link>https://news.google.com/rss/articles/CBMi123?oc=5</link><guid isPermaLink="false">CBMi123</guid></item>
</channel></rss>`;

const feed = (source: string) => FEEDS.find((f) => f.source === source)!;
const NOW = "2026-12-06T20:00:00.000Z";

describe("parseRss", () => {
  it("reads CDATA fields and decodes entities in links", () => {
    const [item] = parseRss(BBC);
    expect(item.title).toBe("'No doubt' chairman knew of funding");
    expect(item.link).toBe(
      "https://www.bbc.co.uk/sport/football/articles/c60?at_medium=RSS&at_campaign=rss",
    );
    expect(item.guid).toBe(
      "https://www.bbc.co.uk/sport/football/articles/c60#1",
    );
    expect(item.publishedAt).toBe("2026-12-06T18:46:09.000Z");
  });

  it("decodes XML entities and reads dc:creator", () => {
    const [item] = parseRss(NPR);
    expect(item.title).toBe("A skyscraper in Saudi Arabia's capital is hit");
    expect(item.description).toBe("Hit Sunday by Houthis & others.");
    expect(item.author).toBe("The Associated Press");
    expect(item.publishedAt).toBe("2026-12-06T17:13:38.000Z");
  });

  it("skips items with no title or link and tolerates missing dates", () => {
    const items = parseRss(
      "<item><title>x</title></item><item><title>y</title><link>https://a/b</link></item>",
    );
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ guid: "https://a/b", publishedAt: null });
  });
});

describe("toPlainText", () => {
  it("strips entity-encoded HTML down to text", () => {
    expect(
      toPlainText(
        '&lt;a href="x"&gt;Hi&lt;/a&gt;&amp;nbsp;&lt;b&gt;there&lt;/b&gt;',
      ),
    ).toBe("Hi there");
  });

  it("handles numeric entities", () => {
    expect(toPlainText("caf&#233; &#x2014; ok")).toBe("café — ok");
  });
});

describe("toFeedRows", () => {
  it("strips the publisher suffix and drops headline-only summaries", () => {
    const rows = toFeedRows(feed("AP"), GOOGLE, NOW);
    expect(rows).toHaveLength(1); // duplicate guid collapsed
    expect(rows[0]).toMatchObject({
      source: "AP",
      summary: null,
      fetched_at: NOW,
    });
    expect(rows[0].title).toBe("Duplicate guid"); // last one wins
  });

  it("keeps real summaries", () => {
    const [row] = toFeedRows(feed("NPR"), NPR, NOW);
    expect(row.summary).toBe("Hit Sunday by Houthis & others.");
    expect(row.author).toBe("The Associated Press");
  });

  it("truncates long summaries on a word boundary", () => {
    const long = NPR.replace(
      "Hit Sunday by Houthis &amp; others.",
      "word ".repeat(200),
    );
    const [row] = toFeedRows(feed("NPR"), long, NOW);
    expect(row.summary!.length).toBeLessThanOrEqual(401);
    expect(row.summary!.endsWith("word…")).toBe(true);
  });
});
