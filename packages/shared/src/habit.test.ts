/** Follows the examples in the habit rules. The week used throughout is December 21 to 27, 2026. */
import { describe, expect, test } from "vitest";
import {
  archiveHabit,
  canApplyNow,
  canStartNow,
  createHabit,
  editHabit,
  isArchived,
  latestSettings,
  restoreHabit,
} from "./changes.ts";
import type { CheckIn, Goal, HabitChange, HabitHistory, HabitSettings, WeeklyGoal } from "./habit.ts";
import { habitPeriods } from "./periods.ts";

const LAST_MON = "2026-12-14";
const MON = "2026-12-21";
const TUE = "2026-12-22";
const WED = "2026-12-23";
const THU = "2026-12-24";
const FRI = "2026-12-25";
const SAT = "2026-12-26";
const SUN = "2026-12-27";
const NEXT_MON = "2026-12-28";

const everyDay = (amount?: number): Goal => ({ per: "day", weekdays: [1, 2, 3, 4, 5, 6, 7], amount });
const weekly = (goal: Omit<WeeklyGoal, "per">): Goal => ({ per: "week", ...goal });
const habit = (goal: Goal, unit?: string): HabitSettings => ({ name: "Habit", unit, goal });
const did = (day: string, times = 1, amount?: number): CheckIn => ({ day, times, amount });
const cups = (day: string, amount: number) => did(day, 1, amount);

const created = (settings: HabitSettings, today: string, startNow = false): HabitChange[] => [
  createHabit(settings, { today, startNow }),
];

/** Adds an edit and fails the test if there was nothing to change. */
function edited(
  history: HabitHistory,
  settings: HabitSettings,
  today: string,
  { startNow = false, checkIns = [] as CheckIn[] } = {},
): HabitChange[] {
  const change = editHabit(history, settings, { today, startNow, checkIns });
  if (!change) throw new Error("Expected a change");
  return [...history, change];
}

const archived = (history: HabitHistory, today: string, checkIns: CheckIn[] = []) => [
  ...history,
  archiveHabit(history, { today, checkIns }),
];
const restored = (history: HabitHistory, today: string, startNow = false) => [
  ...history,
  restoreHabit(history, { today, startNow }),
];

const results = (history: HabitHistory, checkIns: CheckIn[], today: string) =>
  habitPeriods(history, checkIns, today).map((period) => period.result);
const latest = (history: HabitHistory, checkIns: CheckIn[], today: string) =>
  habitPeriods(history, checkIns, today).at(-1);

describe("habits judged by day", () => {
  test("each day is done, missed, off or open", () => {
    const history = created(habit({ per: "day", weekdays: [1, 3, 5] }), MON);
    expect(results(history, [did(MON)], FRI)).toEqual(["done", "off", "missed", "off", "open"]);
  });

  test("an amount below the goal is kept but isn't done", () => {
    const history = created(habit(everyDay(20), "pages"), MON);
    expect(latest(history, [cups(TUE, 12)], TUE)).toMatchObject({
      result: "open",
      progress: { amount: 12, days: 0 },
      daysLeft: 1,
    });
  });

  test("nothing is reported before the habit was created", () => {
    const history = created(habit(everyDay()), WED);
    expect(habitPeriods(history, [], WED).map((period) => period.start)).toEqual([WED]);
    expect(habitPeriods(history, [], TUE)).toEqual([]);
  });
});

describe("habits judged by week", () => {
  const checkIns = [did(MON), did(SUN, 2)];

  test("days a week is missed as soon as too few days are left", () => {
    const history = created(habit(weekly({ days: 3 })), MON);
    expect(latest(history, [did(MON)], SAT)).toMatchObject({ result: "open", daysLeft: 2 });
    expect(latest(history, [did(MON)], SUN)).toMatchObject({ result: "missed", daysLeft: 1 });
    expect(latest(history, checkIns, SUN)).toMatchObject({ result: "missed", progress: { days: 2 } });
  });

  test("times a week can still be reached on the last day", () => {
    const history = created(habit(weekly({ times: 3 })), MON);
    expect(latest(history, [did(MON)], SUN)?.result).toBe("open");
    expect(latest(history, checkIns, SUN)?.result).toBe("done");
    expect(results(history, [did(MON)], NEXT_MON)).toEqual(["missed", "open"]);
  });

  test("with a second goal, the week needs both", () => {
    const history = created(habit(weekly({ times: 3, total: 100 }), "pages"), MON);
    const week = (times: number, amount: number) =>
      results(history, [did(TUE, times, amount)], NEXT_MON)[0];
    expect(week(2, 100)).toBe("missed");
    expect(week(4, 80)).toBe("missed");
    expect(week(3, 120)).toBe("done");

    const onlyTotal = created(habit(weekly({ total: 100 }), "pages"), MON);
    expect(latest(onlyTotal, [did(TUE, 2, 100)], WED)?.result).toBe("done");
  });

  test("an amount per day decides which days count", () => {
    const history = created(habit(weekly({ days: 2, amount: 5 }), "km"), MON);
    const runs = [did(MON, 1, 5), did(TUE, 1, 4)];
    expect(latest(history, runs, WED)?.progress).toEqual({ days: 1, times: 2, amount: 9 });
  });

  test("decimal amounts add up exactly", () => {
    const history = created(habit(weekly({ total: 0.8 }), "km"), MON);
    expect(latest(history, [did(MON, 1, 0.7), did(TUE, 1, 0.1)], TUE)?.result).toBe("done");
  });
});

describe("creating a habit", () => {
  test("with the checkbox off, the first day or week can't be missed", () => {
    expect(results(created(habit(everyDay()), MON), [], TUE)).toEqual(["not-counted", "open"]);
    expect(results(created(habit(everyDay()), MON), [did(MON)], TUE)).toEqual(["done", "open"]);

    const late = created(habit(weekly({ days: 4 })), FRI);
    expect(latest(late, [], FRI)?.result).toBe("not-counted");
    expect(results(created(habit(weekly({ days: 1 })), FRI), [did(SAT)], NEXT_MON)[0]).toBe("done");
  });

  test("with it on, they are judged like any other", () => {
    expect(results(created(habit(everyDay()), MON, true), [], TUE)[0]).toBe("missed");
    expect(latest(created(habit(weekly({ days: 4 })), FRI, true), [], FRI)).toMatchObject({
      result: "missed",
      daysLeft: 3,
    });
  });

  test("the checkbox shows only when it changes something", () => {
    const weekdays: Goal = { per: "day", weekdays: [1, 3, 5] };
    expect(canStartNow(weekdays, MON)).toBe(true);
    expect(canStartNow(weekdays, TUE)).toBe(false);
    expect(canStartNow(weekly({ days: 3 }), MON)).toBe(false);
    expect(canStartNow(weekly({ days: 3 }), TUE)).toBe(true);
    // A weekly habit created on a Monday has a whole week, so it can be missed
    expect(results(created(habit(weekly({ days: 1 })), MON), [], NEXT_MON)[0]).toBe("missed");
  });
});

describe("editing a habit", () => {
  const water = (amount: number, unit = "cups") => habit(everyDay(amount), unit);

  test("a new daily goal waits until tomorrow", () => {
    const history = edited(created(water(8), LAST_MON), water(10), MON);
    expect(history.at(-1)).toMatchObject({ madeOn: MON, startsOn: TUE });
    const checkIns = [cups(MON, 8), cups(TUE, 8)];
    expect(latest(history, checkIns, MON)?.result).toBe("done");
    expect(latest(history, checkIns, TUE)).toMatchObject({ result: "open", goal: { amount: 10 } });
  });

  test("applied today, the new goal judges what is already recorded", () => {
    const start = created(water(8), LAST_MON);
    const raised = edited(start, water(10), MON, { startNow: true });
    expect(latest(raised, [cups(MON, 8)], MON)?.result).toBe("open");
    const lowered = edited(start, water(5), MON, { startNow: true });
    expect(latest(lowered, [cups(MON, 5)], MON)?.result).toBe("done");
    // The days before it keep the old goal
    expect(results(raised, [cups(LAST_MON, 8)], MON)[0]).toBe("done");
  });

  test("today can become a day off", () => {
    const notMonday = habit({ per: "day", weekdays: [2, 3], amount: 8 }, "cups");
    const start = created(water(8), LAST_MON);
    expect(latest(edited(start, notMonday, MON), [cups(MON, 3)], MON)?.result).toBe("open");
    const applied = edited(start, notMonday, MON, { startNow: true });
    expect(latest(applied, [cups(MON, 3)], MON)).toMatchObject({
      result: "off",
      progress: { amount: 3 },
    });
  });

  test("a weekly goal waits until Monday, or judges the whole week if applied now", () => {
    const start = created(habit(weekly({ days: 3 })), LAST_MON);
    const checkIns = [did(MON), did(TUE)];
    const waiting = edited(start, habit(weekly({ days: 5 })), THU);
    expect(waiting.at(-1)?.startsOn).toBe(NEXT_MON);
    expect(latest(waiting, checkIns, THU)?.goal).toEqual({ per: "week", days: 3 });

    const applied = edited(start, habit(weekly({ days: 5 })), THU, { startNow: true, checkIns });
    expect(latest(applied, checkIns, THU)).toMatchObject({
      start: MON,
      result: "open",
      progress: { days: 2 },
      daysLeft: 4,
    });
    const tooLate = edited(start, habit(weekly({ days: 5 })), SAT, { startNow: true, checkIns });
    expect(latest(tooLate, checkIns, SAT)).toMatchObject({ result: "missed", daysLeft: 2 });
  });

  test("a missed week can be rescued, but not an earlier one", () => {
    const start = created(habit(weekly({ days: 3 })), LAST_MON);
    const checkIns = [did(MON)];
    const lowerTo = (days: number) =>
      results(edited(start, habit(weekly({ days })), SUN, { startNow: true, checkIns }), checkIns, SUN);
    expect(results(start, checkIns, SUN)).toEqual(["missed", "missed"]);
    expect(lowerTo(1)).toEqual(["missed", "done"]);
    expect(lowerTo(2)).toEqual(["missed", "open"]);
  });

  test("a later edit replaces one that is still waiting", () => {
    const first = edited(created(water(8), LAST_MON), water(10), MON);
    const second = edited(first, water(6), MON);
    expect(latest(second, [], TUE)?.goal).toMatchObject({ amount: 6 });
    // Going back to the current goal cancels the waiting one
    expect(latest(edited(first, water(8), MON), [], TUE)?.goal).toMatchObject({ amount: 8 });
    // A waiting edit can be applied early by ticking the checkbox afterwards
    const early = edited(first, water(10), MON, { startNow: true });
    expect(latest(early, [], MON)?.goal).toMatchObject({ amount: 10 });
    // Once it has started, it stays in the record
    const third = edited(first, water(6), TUE);
    expect(latest(third, [], TUE)?.goal).toMatchObject({ amount: 10 });
  });

  test("a new unit always waits", () => {
    const start = created(water(8), LAST_MON);
    expect(canApplyNow(start, water(2, "litres"), MON)).toBe(false);
    expect(canApplyNow(start, water(10), MON)).toBe(true);

    const history = edited(start, water(2, "litres"), MON, { startNow: true });
    expect(history.at(-1)).toMatchObject({ startsOn: TUE, startNow: false });
    expect(canApplyNow(start, habit(everyDay()), MON)).toBe(false);
    // Each day keeps the unit it was recorded in
    expect(latest(history, [cups(MON, 5)], MON)?.unit).toBe("cups");
    expect(latest(history, [], TUE)?.unit).toBe("litres");
  });

  test("a new name shows right away and leaves a waiting edit alone", () => {
    const waiting = edited(created(water(8), LAST_MON), water(10), MON);
    const renamed = edited(waiting, { ...water(10), name: "Drink water" }, MON);
    expect(renamed.at(-1)?.type).toBe("renamed");
    expect(latestSettings(renamed).name).toBe("Drink water");
    expect(habitPeriods(renamed, [], TUE)).toEqual(habitPeriods(waiting, [], TUE));
  });

  test("saving without changes adds nothing", () => {
    const start = created(water(8), MON);
    expect(editHabit(start, water(8), { today: MON, startNow: true, checkIns: [] })).toBeUndefined();
  });

  test("editing on the first day doesn't make that day missable", () => {
    const history = edited(created(water(8), MON), water(10), MON, { startNow: true });
    expect(results(history, [], TUE)[0]).toBe("not-counted");
  });
});

describe("switching between daily and weekly", () => {
  test("waits until Monday by default", () => {
    const toWeekly = edited(created(habit(everyDay()), MON), habit(weekly({ days: 3 })), WED);
    const toDaily = edited(created(habit(weekly({ days: 3 })), MON), habit(everyDay()), WED);
    expect(toWeekly.at(-1)?.startsOn).toBe(NEXT_MON);
    expect(toDaily.at(-1)?.startsOn).toBe(NEXT_MON);
  });

  test("daily to weekly now carries over only today", () => {
    const checkIns = [did(MON), did(TUE), did(WED)];
    const start = created(habit(everyDay()), MON);
    const history = edited(start, habit(weekly({ days: 3 })), WED, { startNow: true, checkIns });
    const periods = habitPeriods(history, checkIns, WED);
    expect(periods.map(({ goal, result }) => [goal.per, result])).toEqual([
      ["day", "done"],
      ["day", "done"],
      ["week", "open"],
    ]);
    expect(periods[2]).toMatchObject({ start: WED, end: SUN, progress: { days: 1 } });
  });

  test("weekly to daily now keeps a settled week and doesn't count any other", () => {
    const start = created(habit(weekly({ days: 3 })), LAST_MON);
    const switchOn = (today: string, checkIns: CheckIn[]) =>
      edited(start, habit(everyDay()), today, { startNow: true, checkIns });

    const partial = [did(MON), did(TUE)];
    const history = switchOn(WED, partial);
    expect(results(history, partial, WED)).toEqual(["missed", "not-counted", "open"]);
    // Doing it after the switch counts for the day, not for the week that was closed
    expect(results(history, [...partial, did(WED)], WED)).toEqual(["missed", "not-counted", "done"]);

    const full = [...partial, did(WED)];
    expect(results(switchOn(WED, full), full, WED)).toEqual(["missed", "done", "done"]);
    expect(results(switchOn(SUN, []), [], SUN)).toEqual(["missed", "missed", "open"]);
  });

  test("switching there and back on the same day changes nothing", () => {
    const start = created(habit(weekly({ days: 3 })), MON);
    const there = edited(start, habit(everyDay()), WED, { startNow: true });
    const back = edited(there, habit(weekly({ days: 3 })), WED, { startNow: true });
    expect(habitPeriods(back, [did(MON)], WED)).toEqual(habitPeriods(start, [did(MON)], WED));
  });
});

describe("archiving and restoring", () => {
  test("today counts if it is done, and isn't due if it isn't", () => {
    const start = created(habit(everyDay()), MON);
    const history = archived(start, WED);
    expect(results(history, [did(MON), did(TUE), did(WED)], FRI)).toEqual(["done", "done", "done"]);
    expect(results(history, [did(MON), did(TUE)], FRI)).toEqual(["done", "done", "off"]);
  });

  test("the archived days are left out", () => {
    const history = restored(archived(created(habit(everyDay()), MON), TUE), FRI);
    const periods = habitPeriods(history, [did(MON), did(TUE), did(FRI)], SAT);
    expect(periods.map((period) => period.start)).toEqual([MON, TUE, FRI, SAT]);
    expect(results(history, [did(MON), did(TUE)], SAT)[2]).toBe("not-counted");
    expect(results(restored(archived(created(habit(everyDay()), MON), TUE), FRI, true), [], SAT)[2]).toBe("missed");
  });

  test("a weekly habit keeps a settled week and doesn't count any other", () => {
    const start = created(habit(weekly({ days: 2 })), MON);
    const done = [did(MON), did(TUE)];
    expect(results(archived(start, TUE, done), done, NEXT_MON)).toEqual(["done"]);
    expect(results(archived(start, TUE, [did(MON)]), [did(MON)], NEXT_MON)).toEqual(["not-counted"]);
    expect(results(archived(start, SUN), [], NEXT_MON)).toEqual(["missed"]);
  });

  test("restoring in the same week carries on with it, but can't undo a miss", () => {
    const start = created(habit(weekly({ days: 2 })), LAST_MON);
    const history = restored(archived(start, TUE, [did(MON)]), THU);
    expect(latest(history, [did(MON), did(THU)], THU)).toMatchObject({ start: MON, result: "done" });
    expect(results(restored(archived(start, SUN), SUN), [], SUN)).toEqual(["missed", "missed"]);
  });

  test("a waiting edit takes effect when the habit is restored", () => {
    const start = created(habit(weekly({ days: 3 })), LAST_MON);
    const history = archived(edited(start, habit(everyDay()), WED), THU);
    expect(results(history, [], NEXT_MON)).toEqual(["missed", "not-counted"]);
    expect(latest(restored(history, NEXT_MON), [], NEXT_MON)?.goal.per).toBe("day");
  });

  test("only active habits can be edited or archived, and only archived ones restored", () => {
    const start = created(habit(everyDay()), MON);
    const history = archived(start, TUE);
    expect([isArchived(start), isArchived(history)]).toEqual([false, true]);
    expect(() => edited(history, habit(weekly({ days: 3 })), WED)).toThrow("Restore");
    expect(() => archived(history, WED)).toThrow("already archived");
    expect(() => restored(start, WED)).toThrow("isn't archived");
  });
});
