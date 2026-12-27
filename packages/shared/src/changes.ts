/**
 * What happens when the user creates, edits, archives or restores a habit.
 *
 * Each function returns the one entry to add to the habit's history and saves nothing itself.
 * To preview a change, pass `[...history, change]` to `habitPeriods`.
 *
 * Deleting has no function here, because it removes the habit and its history completely.
 */
import { addDays, startOfWeek, weekdayOf, type Day } from "./day.ts";
import type { CheckIn, Goal, HabitChange, HabitHistory, HabitSettings } from "./habit.ts";
import { appliedChanges, habitPeriods } from "./periods.ts";

interface When {
  /** The user's date, from `localDay()` in the browser. */
  today: Day;
  /** Whether the checkbox was ticked. Ignored where the form shouldn't have shown it. */
  startNow?: boolean;
}

interface WhenWithCheckIns extends When {
  /** This week's check-ins are enough. */
  checkIns: readonly CheckIn[];
}

/** Whether to show "Starting today" or "Starting this week" when creating or restoring a habit. */
export function canStartNow(goal: Goal, today: Day): boolean {
  const weekday = weekdayOf(today);
  // A weekly habit that starts on a Monday gets a full week anyway
  return goal.per === "day" ? goal.weekdays.includes(weekday) : weekday !== 1;
}

export function createHabit(
  settings: HabitSettings,
  { today, startNow = false }: When,
): HabitChange {
  return {
    type: "created",
    madeOn: today,
    startsOn: today,
    settings,
    startNow: startNow && canStartNow(settings.goal, today),
  };
}

/** Whether to show "Apply to today too" or "Apply to this week too" for an edit. */
export function canApplyNow(history: HabitHistory, settings: HabitSettings, today: Day): boolean {
  const current = settingsOn(history, today);
  // Amounts are never converted, so a new unit can't apply to what is already recorded
  return current.unit === settings.unit && !sameGoal(current.goal, settings.goal);
}

/**
 * Changes a habit's settings. Returns nothing if they are the same as before.
 *
 * A new goal or unit starts tomorrow, or next Monday if the habit is or becomes weekly, unless
 * `startNow` is on. It replaces an earlier edit that is still waiting. A new name shows right away.
 */
export function editHabit(
  history: HabitHistory,
  settings: HabitSettings,
  { today, startNow = false, checkIns }: WhenWithCheckIns,
): HabitChange | undefined {
  if (isArchived(history)) throw new Error("Restore this habit before editing it.");

  const latest = latestSettings(history);
  const applyNow = startNow && canApplyNow(history, settings, today);
  const change = { madeOn: today, settings, startNow: applyNow };

  if (!applyNow && latest.unit === settings.unit && sameGoal(latest.goal, settings.goal)) {
    if (latest.name === settings.name) return undefined;
    return { ...change, type: "renamed", startsOn: today };
  }

  const wasWeekly = settingsOn(history, today).goal.per === "week";
  const isWeekly = settings.goal.per === "week";
  if (applyNow) {
    const closedWeek = wasWeekly && !isWeekly ? weekSoFar(history, checkIns, today) : undefined;
    return { ...change, type: "edited", startsOn: today, closedWeek };
  }
  const startsOn = wasWeekly || isWeekly ? addDays(startOfWeek(today), 7) : addDays(today, 1);
  return { ...change, type: "edited", startsOn };
}

/** Stops a habit right away. Today or this week still counts if it is already done. */
export function archiveHabit(
  history: HabitHistory,
  { today, checkIns }: Omit<WhenWithCheckIns, "startNow">,
): HabitChange {
  if (isArchived(history)) throw new Error("This habit is already archived.");
  return {
    type: "archived",
    madeOn: today,
    startsOn: today,
    settings: latestSettings(history),
    startNow: false,
    closedWeek: weekSoFar(history, checkIns, today),
  };
}

/** Starts an archived habit again with the settings it had last. */
export function restoreHabit(
  history: HabitHistory,
  { today, startNow = false }: When,
): HabitChange {
  if (!isArchived(history)) throw new Error("This habit isn't archived.");
  return { ...createHabit(latestSettings(history), { today, startNow }), type: "restored" };
}

export function isArchived(history: HabitHistory): boolean {
  return history.at(-1)?.type === "archived";
}

/** The newest settings, including an edit that hasn't started yet. Use them to fill the edit form. */
export function latestSettings(history: HabitHistory): HabitSettings {
  const latest = history.at(-1);
  if (!latest) throw new Error("A habit's history can't be empty.");
  return latest.settings;
}

/** The settings in effect on a day. */
function settingsOn(history: HabitHistory, day: Day): HabitSettings {
  const change = appliedChanges(history).findLast(({ startsOn }) => startsOn <= day);
  return change?.settings ?? latestSettings(history);
}

/** This week's result if it is already settled, for a change that ends the weekly goal now. */
function weekSoFar(history: HabitHistory, checkIns: readonly CheckIn[], today: Day) {
  const period = habitPeriods(history, checkIns, today).at(-1);
  if (period?.goal.per !== "week") return undefined;
  return period.result === "done" || period.result === "missed" ? period.result : undefined;
}

function sameGoal(a: Goal, b: Goal): boolean {
  if (a.amount !== b.amount) return false;
  if (a.per === "day") {
    if (b.per !== "day" || a.weekdays.length !== b.weekdays.length) return false;
    return a.weekdays.every((weekday) => b.weekdays.includes(weekday));
  }
  return b.per === "week" && a.days === b.days && a.times === b.times && a.total === b.total;
}
