import { expect, test } from "vitest";
import { addDays, daysBetween, isDay, isTodaySomewhere, localDay, startOfWeek, weekdayOf } from "./day.ts";

test("a late evening still belongs to the day on the user's clock", () => {
  expect(localDay(new Date(2026, 11, 27, 23, 50))).toBe("2026-12-27");
  expect(localDay(new Date(2026, 11, 28, 0, 10))).toBe("2026-12-28");
});

test("only real dates are accepted", () => {
  expect(isDay("2028-02-29")).toBe(true);
  for (const value of ["2026-02-29", "2026-02-30", "2026-13-01", "2026-1-1", "", 20261227, null]) {
    expect(isDay(value)).toBe(false);
  }
});

test("a day is only accepted as today while it is that day somewhere", () => {
  const now = new Date("2026-12-28T00:30:00Z"); // 7:30 PM on the 27th in Ontario
  expect(isTodaySomewhere("2026-12-27", now)).toBe(true);
  expect(isTodaySomewhere("2026-12-28", now)).toBe(true);
  expect(isTodaySomewhere("2026-12-26", now)).toBe(false);
  expect(isTodaySomewhere("2026-12-29", now)).toBe(false);
});

test("days are counted across months, years and clock changes", () => {
  expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  // The clocks change in Ontario on March 8
  expect(daysBetween("2026-03-07", "2026-03-09")).toBe(2);
});

test("weeks start on Monday", () => {
  expect(weekdayOf("2026-12-21")).toBe(1);
  expect(weekdayOf("2026-12-27")).toBe(7);
  expect(startOfWeek("2026-12-27")).toBe("2026-12-21");
  expect(startOfWeek("2026-12-21")).toBe("2026-12-21");
});
