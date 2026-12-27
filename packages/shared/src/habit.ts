import type { Day, Weekday } from "./day.ts";

/** A goal judged one day at a time. */
export interface DailyGoal {
  per: "day";
  /** The days it is due. All seven means every day. */
  weekdays: Weekday[];
  /** How much is needed each day. Left out for a habit that is only done or not done. */
  amount?: number;
}

/**
 * A goal judged one week at a time, from Monday to Sunday.
 *
 * It sets `days`, `times` or `total`. A `total` can be paired with `days` or `times`, and then
 * the week needs both. `amount` only goes with `days`.
 */
export interface WeeklyGoal {
  per: "week";
  /** How many different days it has to be done on. */
  days?: number;
  /** How many times it has to be done. Twice in one day counts as two. */
  times?: number;
  /** How much is needed over the whole week. */
  total?: number;
  /** How much a day needs before it counts towards `days`. */
  amount?: number;
}

export type Goal = DailyGoal | WeeklyGoal;

/** Everything the user chooses about a habit. */
export interface HabitSettings {
  name: string;
  /** What amounts are counted in, such as "pages". Only habits with an amount have one. */
  unit?: string;
  goal: Goal;
}

/**
 * One entry in a habit's history. Entries are only ever added, never edited, which is what keeps
 * past results from changing.
 */
export interface HabitChange {
  type: "created" | "edited" | "renamed" | "archived" | "restored";
  /** The day the user made the change. */
  madeOn: Day;
  /** The first day it applies to. Later than `madeOn` when the change waits. */
  startsOn: Day;
  /** The full settings after the change. The entry before it has the old ones. */
  settings: HabitSettings;
  /** Whether "Starting today", "Apply to today too" or the matching weekly checkbox was on. */
  startNow: boolean;
  /**
   * Set when the change ended a weekly goal partway through a week that was already done or missed.
   * It has to be saved, because check-ins alone don't show which came first, the last one or the change.
   */
  closedWeek?: "done" | "missed";
}

/** All of a habit's changes, oldest first. The first one is always "created". */
export type HabitHistory = readonly HabitChange[];

/** What was recorded for a habit on one day. There is at most one per day. */
export interface CheckIn {
  day: Day;
  /** How many times it was done that day. */
  times: number;
  /** The day's total amount, for habits that have one. */
  amount?: number;
}
