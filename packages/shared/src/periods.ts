import { addDays, daysBetween, startOfWeek, weekdayOf, type Day } from "./day.ts";
import type { CheckIn, Goal, HabitChange, HabitHistory, HabitSettings } from "./habit.ts";

/**
 * How a day or week turned out.
 *
 * - `done`: the goal was reached.
 * - `missed`: the goal can't be reached any more.
 * - `open`: there is still time.
 * - `off`: a day that wasn't due.
 * - `not-counted`: the habit started, stopped or switched partway through, so falling short is not a miss.
 */
export type Result = "done" | "missed" | "open" | "off" | "not-counted";

/** One day of a habit judged by day, or one week of a habit judged by week. */
export interface Period {
  /** The first and last day. They are equal for a day, and a week can be cut short by a change. */
  start: Day;
  end: Day;
  /** The goal it was judged by. `goal.per` says whether this is a day or a week. */
  goal: Goal;
  /** What its amounts were counted in. The newest settings can already have a different unit. */
  unit?: string;
  result: Result;
  /** What was recorded. `days` only counts days that were good enough for the goal. */
  progress: { days: number; times: number; amount: number };
  /** Days left that could still add to `progress.days`. Today is one of them until it counts. */
  daysLeft: number;
}

/**
 * The changes that took effect or still will, oldest first. Leaves out renames, which don't affect
 * results, and waiting edits that a later change replaced.
 */
export function appliedChanges(history: HabitHistory): HabitChange[] {
  return history
    .filter((change) => change.type !== "renamed")
    .filter((change, index, changes) => {
      const next = changes[index + 1];
      return change.type !== "edited" || !next || next.madeOn >= change.startsOn;
    });
}

/**
 * Says how every day or week of a habit turned out, oldest first, up to and including today.
 *
 * This is the only place that decides what was due, done or missed. Streaks, completion rates,
 * calendars and the list for today should all read its answer.
 *
 * A habit that was switched between daily and weekly has both kinds of period. Days while it was
 * archived have none.
 *
 * shortcut: a week with no days before a switch to daily, such as one switched on its Monday, has no
 * period even if it was already done. Add one if past weekly streaks ever need it.
 */
export function habitPeriods(
  history: HabitHistory,
  checkIns: readonly CheckIn[],
  today: Day,
): Period[] {
  const changes = appliedChanges(history);
  const checkInOn = new Map(checkIns.map((checkIn) => [checkIn.day, checkIn]));

  /** The settings a day belongs to, or nothing while the habit is archived. */
  function settingsOn(day: Day): HabitSettings | undefined {
    const index = changes.findLastIndex((change) => change.startsOn <= day);
    const change = changes[index];
    if (change?.type !== "archived") return change?.settings;
    // The day it was archived still belongs to the goal it had until then
    return change.startsOn === day ? changes[index - 1]?.settings : undefined;
  }

  /** The last day of the week that starts on `start`, which is earlier if the weekly goal ended. */
  function weekEnd(start: Day): Day {
    let end = start;
    for (let day = start; day <= addDays(startOfWeek(start), 6); day = addDays(day, 1)) {
      const goal = settingsOn(day)?.goal;
      if (goal?.per === "day") break;
      // Archived days are passed over, so archiving and restoring in one week doesn't split it
      if (goal) end = day;
    }
    return end;
  }

  function judge(start: Day, end: Day, { goal, unit }: HabitSettings): Period {
    const progress = { days: 0, times: 0, amount: 0 };
    let todayCounts = false;
    for (let day = start; day <= end; day = addDays(day, 1)) {
      const { times = 0, amount = 0 } = checkInOn.get(day) ?? {};
      const counts = goal.amount === undefined ? times > 0 : amount >= goal.amount;
      if (counts) progress.days += 1;
      if (counts && day === today) todayCounts = true;
      progress.times += times;
      // Rounded because adding decimals drifts: 0.7 + 0.1 comes out just under 0.8
      progress.amount = Math.round((progress.amount + amount) * 1e6) / 1e6;
    }
    const daysLeft = Math.max(0, daysBetween(today, end) + (todayCounts ? 0 : 1));

    // A single day is judged like a week that needs one day
    const { days = 0, times = 0, total = 0 } = goal.per === "day" ? { days: 1 } : goal;

    function result(): Result {
      if (goal.per === "day" && !goal.weekdays.includes(weekdayOf(start))) return "off";

      // Looks for a change that ended this goal before the day or week was over
      const current = changes.findLastIndex(
        (change) => change.startsOn <= end && change.type !== "archived",
      );
      const next = changes[current + 1];
      if (goal.per === "week" && next && next.startsOn <= addDays(startOfWeek(start), 6)) {
        return next.closedWeek ?? "not-counted";
      }

      const { days: doneDays, times: doneTimes, amount } = progress;
      if (doneDays >= days && doneTimes >= times && amount >= total) return "done";
      if (next?.type === "archived" && next.startsOn === end) return "off";
      if (today <= end && doneDays + daysLeft >= days) return "open";
      return startedLate(start, end, goal) ? "not-counted" : "missed";
    }

    return { start, end, goal, unit, result: result(), progress, daysLeft };
  }

  /** Whether the habit was created or restored during this day or week, with the checkbox off. */
  function startedLate(start: Day, end: Day, goal: Goal): boolean {
    const index = changes.findLastIndex(
      ({ type, startsOn }) => (type === "created" || type === "restored") && startsOn <= end,
    );
    const started = changes[index];
    if (!started || started.startNow) return false;
    if (goal.per === "day") return started.startsOn === start;

    const monday = startOfWeek(start);
    const archived = changes[index - 1];
    // Archiving and restoring a habit doesn't undo a week that was already missed
    const alreadyMissed = archived?.closedWeek === "missed" && archived.startsOn >= monday;
    return started.startsOn > monday && !alreadyMissed;
  }

  const periods: Period[] = [];
  let day = changes[0]?.startsOn ?? addDays(today, 1);
  while (day <= today) {
    const end = settingsOn(day)?.goal.per === "week" ? weekEnd(day) : day;
    // If the goal changed during a week, the newest one judges all of it
    const settings = settingsOn(end);
    if (settings) periods.push(judge(day, end, settings));
    day = addDays(end, 1);
  }
  return periods;
}
