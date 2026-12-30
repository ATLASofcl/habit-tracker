import type { Period } from "./periods.ts";

export interface Streaks {
  current: number;
  longest: number;
}

export function habitStreaks(periods: readonly Period[]): Streaks {
  let current = 0;
  let longest = 0;

  for (const period of periods){
    if (period.result === "done"){
      current++;
      longest = Math.max(current, longest);
    }else if(period.result === "missed") {
      current = 0;
    }
  }
  return { current, longest };
}
