import type { Period } from "./periods.ts";

/**
 * Calculates how often a habit was done, from 0 to 1.
 * Only done and missed count, and switching between daily and weekly starts over.
 *
 * Returns undefined if nothing was done or missed yet, so a new habit doesn't show 0%.
 */
export function completionRate (periods: readonly Period[]): number | undefined{
  
  let done = 0;
  let missed = 0;
  let lastPer = periods[0]?.goal.per;

  for (const period of periods){

    if (lastPer !== period.goal.per){
      done = 0;
      missed = 0;
      lastPer = period.goal.per;
    }

    if (period.result === "done") done++;
    else if (period.result === "missed") missed++;
  }

  if (done + missed === 0) return undefined; 
  return done / (done + missed); 
}

/**
 * Calculates the average of every habit's completion rate, so each habit counts the same.
 * Habits without a rate yet are skipped.
 */
export function overallCompletionRate(rates: readonly(number | undefined)[]): number | undefined {
  let total = 0;
  let count = 0;

  for (const rate of rates) {
    if (rate !== undefined){
      total += rate;
      count++;
    }
  }
  return count === 0 ? undefined : total / count;
}
