import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "./relativeTime";

const now = new Date("2026-12-06T12:00:00Z");

describe("formatRelativeTime", () => {
  it("returns null for missing or invalid dates", () => {
    expect(formatRelativeTime(null, now)).toBeNull();
    expect(formatRelativeTime("not a date", now)).toBeNull();
  });

  it("formats recent times", () => {
    expect(formatRelativeTime("2026-12-06T11:59:30Z", now)).toBe("just now");
    expect(formatRelativeTime("2026-12-06T11:55:00Z", now)).toBe(
      "5 minutes ago",
    );
    expect(formatRelativeTime("2026-12-06T09:00:00Z", now)).toBe("3 hours ago");
  });

  it("uses natural words for one day", () => {
    expect(formatRelativeTime("2026-12-05T12:00:00Z", now)).toBe("yesterday");
  });

  it("handles slightly-future timestamps from clock skew", () => {
    expect(formatRelativeTime("2026-12-06T12:10:00Z", now)).toBe(
      "in 10 minutes",
    );
  });
});
