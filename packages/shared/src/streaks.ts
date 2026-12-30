import type { Period } from "./periods.ts";

export interface Streaks {
  current: number;
  longest: number;
}
/**
 * Calculates the current running streak, and the longest.
 * open, off, not-counted, dont change the streak
 * 
 * Editing a goals "per" does not carry over the streak (longest or current). Beacuse days and weeks cannot be added.
 * 
 * Returnes the current and longest
 **/
export function habitStreaks(periods: readonly Period[]): Streaks {
  let current = 0;
  let longest = 0;

  let lastPer = periods[0]?.goal.per;

  for (const period of periods){
    if (period.goal.per !== lastPer){
      current = 0;
      longest = 0;
      lastPer = period.goal.per;
    }

    if (period.result === "done"){
      current++;
      longest = Math.max(current, longest);
    }else if(period.result === "missed") {
      current = 0;
    }
  }
  return { current, longest };
}
