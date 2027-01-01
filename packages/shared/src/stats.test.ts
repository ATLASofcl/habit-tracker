import { expect, test } from "vitest";
import { completionRate, overallCompletionRate } from "./stats.ts";
import { habitPeriods, type Period, type Result } from "./periods.ts";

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

test("Calculates complition rate, of 3/4 days", () => {
  const periods = [period("done"), period("done"), period("missed"), period("done")];
  expect(completionRate(periods)).toBe(0.75);
})

test("Calculates complition rate, open day", () => {
  const periods = [period("open")];
  expect(completionRate(periods)).toBe(undefined)
})


test("days done, 1 missed, then 1 week done", () => {
  const periods = [period("done"), period("done"), period("missed"), period("done", "week")];
  expect(completionRate(periods)).toBe(1);
})


test("Checks the average", () => {
  const rates = [1, 0.5];
  expect(overallCompletionRate(rates)).toBe(0.75);
})


test("a new habbit is skipped", () => {
  const rates = [1, undefined];
  expect(overallCompletionRate(rates)).toBe(1);
})


test("0% still counts", () => {
  const rates = [1, 0];
  expect(overallCompletionRate(rates)).toBe(0.5);
})


test("nothing to measure", () => {
  const rates = [undefined];
  expect(overallCompletionRate(rates)).toBe(undefined);
})