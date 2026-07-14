import { describe, expect, it } from "vitest";

import { getNextOccurrenceDate } from "./recurrence";

describe("getNextOccurrenceDate", () => {
  it("supports daily, weekly, and custom day intervals", () => {
    expect(getNextOccurrenceDate("2026-07-15", "daily")).toBe("2026-07-16");
    expect(getNextOccurrenceDate("2026-07-15", "weekly", 2)).toBe("2026-07-29");
    expect(getNextOccurrenceDate("2026-07-15", "custom", 3)).toBe("2026-07-18");
  });

  it("skips weekends for weekday recurrence", () => {
    expect(getNextOccurrenceDate("2026-07-17", "weekdays")).toBe("2026-07-20");
  });

  it("clamps monthly recurrence to the last valid day", () => {
    expect(getNextOccurrenceDate("2026-01-31", "monthly")).toBe("2026-02-28");
    expect(getNextOccurrenceDate("2028-01-31", "monthly")).toBe("2028-02-29");
    expect(
      getNextOccurrenceDate("2026-02-28", "monthly", 1, "2026-01-31"),
    ).toBe("2026-03-31");
  });
});
