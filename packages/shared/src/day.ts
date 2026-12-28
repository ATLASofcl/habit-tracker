/**
 * Calendar days. A habit cares about the date the user sees, never about a moment in time,
 * so days are plain text and time zones stay out of every other file.
 */

/** A date written as `YYYY-MM-DD`. Two days can be compared with `<`, `>` and `===`. */
export type Day = string;

/** 1 is Monday and 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;

const HOUR = 3_600_000;

// Both work in UTC, where every day is exactly 24 hours long
const toTime = (day: Day) => Date.parse(`${day}T00:00:00Z`);
const toDay = (time: number): Day => new Date(time).toISOString().slice(0, 10);

/** The date on this device's clock. Call it in the browser, because the server's date can differ. */
export function localDay(now = new Date()): Day {
  return toDay(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}

/** Whether a value is a real date written as `YYYY-MM-DD`. */
export function isDay(value: unknown): value is Day {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const time = toTime(value);
  // The second half catches dates such as February 30
  return !Number.isNaN(time) && toDay(time) === value;
}

/**
 * Whether it is this day somewhere in the world right now. The API can't know the user's date,
 * but it can use this to refuse one that is clearly wrong, such as next month.
 */
export function isTodaySomewhere(value: unknown, now = new Date()): value is Day {
  // Time zones run from 12 hours behind UTC to 14 hours ahead
  return (
    isDay(value) &&
    value >= toDay(now.getTime() - 12 * HOUR) &&
    value <= toDay(now.getTime() + 14 * HOUR)
  );
}

/** The day this many days later, or earlier if the number is negative. */
export function addDays(day: Day, count: number): Day {
  return toDay(toTime(day) + count * 24 * HOUR);
}

/** How many days `to` is after `from`. Negative if it is before. */
export function daysBetween(from: Day, to: Day): number {
  return (toTime(to) - toTime(from)) / (24 * HOUR);
}

/** Which day of the week a day falls on. */
export function weekdayOf(day: Day): Weekday {
  return (new Date(toTime(day)).getUTCDay() || 7) as Weekday;
}

/** The Monday of the week a day is in. */
export function startOfWeek(day: Day): Day {
  return addDays(day, 1 - weekdayOf(day));
}
