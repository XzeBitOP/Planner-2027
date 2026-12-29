import { describe, expect, it } from "vitest";
import {
  combinePush,
  dropStale,
  shouldSendPush,
  uniqueEndpoints,
  visibleBanner,
} from "@/lib/engines/notifications";
import { isQuietHours } from "@/lib/ist";

describe("notifications", () => {
  it("shows at most one banner and collapses extras", () => {
    const result = visibleBanner([
      { id: "1", title: "A", body: "a", important: true, createdAt: "2027-01-01T00:00:00.000Z" },
      { id: "2", title: "B", body: "b", important: false, createdAt: "2027-01-01T00:00:00.000Z" },
      { id: "3", title: "C", body: "c", important: false, createdAt: "2027-01-01T00:00:00.000Z" },
    ]);
    expect(result.banner?.id).toBe("1");
    expect(result.extraCount).toBe(2);
  });

  it("never sends during quiet hours and honours level", () => {
    expect(shouldSendPush("all", false, true)).toBe(false);
    expect(shouldSendPush("off", true, false)).toBe(false);
    expect(shouldSendPush("important", false, false)).toBe(false);
    expect(shouldSendPush("important", true, false)).toBe(true);
  });

  it("combines to at most one push payload", () => {
    const combined = combinePush([
      { title: "Recovery due", body: "x" },
      { title: "Challenge", body: "y" },
    ]);
    expect(combined?.title).toBe("SYSTEM: LimitBreaker");
  });

  it("drops stale reminders and dedupes endpoints", () => {
    expect(dropStale("2027-01-01T00:00:00.000Z", new Date("2027-01-03T00:00:00.000Z"))).toBe(true);
    expect(uniqueEndpoints([{ endpoint: "a" }, { endpoint: "a" }, { endpoint: "b" }])).toHaveLength(2);
  });

  it("treats 23:30-06:00 IST as quiet hours", () => {
    expect(isQuietHours(new Date("2027-01-01T18:00:00.000Z"))).toBe(true); // 23:30 IST
    expect(isQuietHours(new Date("2027-01-01T20:00:00.000Z"))).toBe(true); // 01:30 IST
    expect(isQuietHours(new Date("2027-01-02T03:00:00.000Z"))).toBe(false); // 08:30 IST
  });
});
