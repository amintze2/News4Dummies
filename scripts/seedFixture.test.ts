import { describe, expect, it } from "vitest";
import { fixtureWarnings, parseSeedFile, wordCount } from "./seedFixture.ts";

const valid = `---
user: Lucy
title: A headline: with a colon
url: https://www.npr.org/2026/12/06/x
source: NPR
author: Jane Doe
---
First paragraph.

Second paragraph.
`;

describe("parseSeedFile", () => {
  it("reads front matter (values may contain colons) and body", () => {
    const article = parseSeedFile("a.md", valid);
    expect(article).toMatchObject({
      user: "Lucy",
      title: "A headline: with a colon",
      url: "https://www.npr.org/2026/12/06/x",
      source: "NPR",
      author: "Jane Doe",
      publishedAt: null,
      bodyText: "First paragraph.\n\nSecond paragraph.",
    });
  });

  it("rejects missing front matter, fields, or body", () => {
    expect(() => parseSeedFile("a.md", "just text")).toThrow(/front matter/);
    expect(() =>
      parseSeedFile("a.md", valid.replace("source: NPR\n", "")),
    ).toThrow(/source/);
    expect(() =>
      parseSeedFile(
        "a.md",
        "---\nuser: L\ntitle: T\nurl: u\nsource: NPR\n---\n\n",
      ),
    ).toThrow(/no article text/);
  });
});

describe("fixtureWarnings", () => {
  const make = (source: string, words: number) => ({
    ...parseSeedFile("a.md", valid),
    source,
    bodyText: "word ".repeat(words),
  });

  it("is quiet when the plan's targets are met", () => {
    const articles = [
      make("AP", 3200),
      make("Reuters", 300),
      make("NPR", 800),
      make("BBC", 900),
      make("AP", 1000),
      make("NPR", 1200),
    ];
    expect(fixtureWarnings(articles, ["AP", "Reuters", "NPR", "BBC"])).toEqual(
      [],
    );
  });

  it("flags each unmet target", () => {
    const warnings = fixtureWarnings([make("AP", 1000)], ["AP", "BBC"]);
    expect(warnings).toHaveLength(4);
  });

  it("counts words", () => {
    expect(wordCount("  one two\n\nthree ")).toBe(3);
  });
});
