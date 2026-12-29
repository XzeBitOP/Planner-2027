import { describe, expect, it } from "vitest";
import { missDoesNotCancelFuture, nextOccurrence, occurrenceDates, occursOn } from "@/lib/engines/recurrence";

describe("recurring tasks", () => {
  it("schedules weekday occurrences", () => {
    expect(occursOn("weekdays", "2027-01-04")).toBe(true); // Monday
    expect(occursOn("weekdays", "2027-01-03")).toBe(false); // Sunday
  });

  it("keeps future occurrences after one miss", () => {
    const dates = occurrenceDates("daily", "2027-01-01", "2027-01-07");
    const missed = "2027-01-03";
    const future = dates.filter((d) => d > missed);
    expect(missDoesNotCancelFuture(missed, future)).toBe(true);
    expect(nextOccurrence("daily", missed)).toBe("2027-01-04");
  });
});
