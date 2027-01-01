import type { Period } from "./periods.ts";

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

    if (period.result == "done") done++;
    else if (period.result == "missed") missed++;
  }

  if (done + missed === 0) return undefined; 
  return done / (done + missed); 
}
