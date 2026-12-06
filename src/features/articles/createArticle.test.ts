import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import type { Database } from "../../lib/database.types";
import { createArticle } from "./createArticle";

/** Records the upsert call and echoes the row back like PostgREST would. */
function fakeClient() {
  const calls: { table: string; row: unknown; options: unknown }[] = [];
  const client = {
    from(table: string) {
      return {
        upsert(row: Record<string, unknown>, options: unknown) {
          calls.push({ table, row, options });
          const data = { id: "a1", created_at: "2026-01-01", ...row };
          return {
            select: () => ({
              single: async () => ({ data, error: null }),
            }),
          };
        },
      };
    },
  };
  return { client: client as unknown as SupabaseClient<Database>, calls };
}

const base = {
  userId: "u1",
  title: "  A   title ",
  url: "https://www.npr.org/2026/12/06/x?utm_source=rss#frag",
  source: " NPR ",
  author: "",
  publishedAt: "2026-12-06T10:00:00-05:00",
  bodyText: "First para.\r\n\r\nSecond  para.",
};

describe("createArticle", () => {
  it("normalizes fields and upserts on (user_id, url)", async () => {
    const { client, calls } = fakeClient();
    await createArticle(client, base);

    expect(calls).toHaveLength(1);
    expect(calls[0].table).toBe("articles");
    expect(calls[0].options).toEqual({ onConflict: "user_id,url" });
    expect(calls[0].row).toEqual({
      user_id: "u1",
      title: "A title",
      url: "https://www.npr.org/2026/12/06/x",
      source: "NPR",
      author: null,
      published_at: "2026-12-06T15:00:00.000Z",
      body_text: "First para.\n\nSecond para.",
    });
  });

  it("never sends created_at, so re-saving keeps the original", async () => {
    const { client, calls } = fakeClient();
    await createArticle(client, base);
    expect(calls[0].row).not.toHaveProperty("created_at");
  });

  it("rejects missing title, empty body and bad dates before writing", async () => {
    const { client, calls } = fakeClient();
    await expect(
      createArticle(client, { ...base, title: " " }),
    ).rejects.toThrow(/title/i);
    await expect(
      createArticle(client, { ...base, bodyText: "\n \n" }),
    ).rejects.toThrow(/text/i);
    await expect(
      createArticle(client, { ...base, publishedAt: "yesterday-ish" }),
    ).rejects.toThrow(/date/i);
    expect(calls).toHaveLength(0);
  });
});
