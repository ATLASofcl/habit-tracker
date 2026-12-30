import type { Period } from "./periods.ts";

export interface Streaks {
  current: number;
  longest: number;
}

export function habitStreaks(periods: readonly Period[]): Streaks {
  return { current: 0, longest: 0 };
}
