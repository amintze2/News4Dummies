import { describe, expect, it } from "vitest";
import {
  normalizeArticleUrl,
  normalizeBodyText,
  normalizeLine,
  sourceFromUrl,
} from "./normalize";

describe("normalizeBodyText", () => {
  it("makes every non-empty line a paragraph joined by a blank line", () => {
    expect(normalizeBodyText("One.\nTwo.\n\n\n\nThree.")).toBe(
      "One.\n\nTwo.\n\nThree.",
    );
  });

  it("unifies line endings", () => {
    expect(normalizeBodyText("a\r\nb\rc\u2028d\u2029e")).toBe(
      "a\n\nb\n\nc\n\nd\n\ne",
    );
  });

  it("collapses and trims spaces, including exotic ones", () => {
    expect(normalizeBodyText("  a\u00A0\u00A0b\t c\u202F \n")).toBe("a b c");
  });

  it("removes zero-width characters", () => {
    expect(normalizeBodyText("\uFEFFwo\u200Brd")).toBe("word");
  });

  it("composes to NFC", () => {
    expect(normalizeBodyText("cafe\u0301")).toBe("caf\u00E9");
  });

  it("returns empty for whitespace-only input", () => {
    expect(normalizeBodyText(" \n\t\n ")).toBe("");
  });

  it("is idempotent", () => {
    const once = normalizeBodyText("  Hello  world \r\n\r\nSecond\u00A0para ");
    expect(normalizeBodyText(once)).toBe(once);
  });
});

describe("normalizeLine", () => {
  it("collapses whitespace and handles null", () => {
    expect(normalizeLine("  A \n headline ")).toBe("A headline");
    expect(normalizeLine(null)).toBe("");
  });
});

describe("normalizeArticleUrl", () => {
  it("drops fragments and tracking params but keeps real ones", () => {
    expect(
      normalizeArticleUrl(
        "https://WWW.BBC.co.uk/news/articles/x?at_medium=RSS&at_campaign=rss&page=2#top",
      ),
    ).toBe("https://www.bbc.co.uk/news/articles/x?page=2");
  });

  it("drops the ? when only tracking params were present", () => {
    expect(normalizeArticleUrl(" https://apnews.com/a?utm_source=x ")).toBe(
      "https://apnews.com/a",
    );
  });

  it("rejects invalid and non-http URLs", () => {
    expect(() => normalizeArticleUrl("not a url")).toThrow();
    expect(() => normalizeArticleUrl("javascript:alert(1)")).toThrow();
  });
});

describe("sourceFromUrl", () => {
  it("recognizes the four sources", () => {
    expect(sourceFromUrl("https://apnews.com/article/x")).toBe("AP");
    expect(sourceFromUrl("https://www.reuters.com/world/x")).toBe("Reuters");
    expect(sourceFromUrl("https://www.npr.org/2026/x")).toBe("NPR");
    expect(sourceFromUrl("https://www.bbc.co.uk/news/x")).toBe("BBC");
    expect(sourceFromUrl("https://www.bbc.com/news/x")).toBe("BBC");
  });

  it("returns null for anything else", () => {
    expect(sourceFromUrl("https://notbbc.com/x")).toBeNull();
    expect(sourceFromUrl("garbage")).toBeNull();
  });
});
