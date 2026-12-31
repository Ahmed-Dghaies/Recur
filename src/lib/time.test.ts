import { describe, expect, it } from "vitest";
import { formatCountdown, getNextDailyReset, getNextWeeklyReset, getUtcOffsetLabel } from "./time";

describe("task reset boundaries", () => {
  it("resets daily at midnight in the selected timezone", () => {
    expect(getNextDailyReset("Europe/Paris", new Date("2026-01-01T12:00:00Z")).toISOString()).toBe(
      "2026-01-01T23:00:00.000Z",
    );
  });

  it("resets weekly at Monday midnight, including across a DST change", () => {
    expect(getNextWeeklyReset("Europe/Paris", new Date("2026-03-29T12:00:00Z")).toISOString()).toBe(
      "2026-03-29T22:00:00.000Z",
    );
  });

  it("tracks the change in UTC offset through daylight saving time", () => {
    expect(getUtcOffsetLabel("Europe/Paris", new Date("2026-03-28T12:00:00Z"))).toBe("UTC+01:00");
    expect(getUtcOffsetLabel("Europe/Paris", new Date("2026-03-29T12:00:00Z"))).toBe("UTC+02:00");
  });

  it("never displays a negative countdown", () => {
    expect(
      formatCountdown(new Date("2026-01-01T00:00:00Z"), new Date("2026-01-01T01:00:00Z")),
    ).toBe("0m");
  });
});
