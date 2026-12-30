import { expect, test } from "vitest";
import { habitStreaks } from "./streaks.ts";
import type { Period, Result } from "./periods.ts";


function period(result: Result, per: "day" | "week" = "day"): Period {
  return {
    start: "2005-04-05",
    end: "2005-04-05",
    goal: per === "day" ? { per: "day", weekdays: [1]} : {per: "week", days: 3},
    result: result,
    progress: { days: 1, times: 2, amount: 3 },
    daysLeft: 1,
  };
}

test ("a miss ends the current streak but not the longest", ()=> {
  const periods = [period("done"), period("done"), period("missed"), period("done")];
  expect(habitStreaks(periods)).toEqual({ current: 1, longest: 2 });
});

test ("days that arent done or missed dont affect the streak", ()=> {
  const periods_off = [period("done"), period("done"), period("off"), period("done")];
  expect(habitStreaks(periods_off)).toEqual({ current: 3, longest: 3 });

  const periods_open = [period("done"), period("done"), period("open"), period("done")];
  expect(habitStreaks(periods_open)).toEqual({ current: 3, longest: 3 });

  const periods_not_counted = [period("done"), period("done"), period("not-counted"), period("done")];
  expect(habitStreaks(periods_not_counted)).toEqual({ current: 3, longest: 3 });
});

test ("switch between daily and weekly starts a new streak", ()=> {
  const period_switch_daily_to_weekly =[period("done"), period("done"), period("done"), period("done", "week")];
  expect(habitStreaks(period_switch_daily_to_weekly)).toEqual({current: 1, longest: 1});
});