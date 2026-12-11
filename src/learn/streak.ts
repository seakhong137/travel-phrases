import { addDays } from './date';

/** Reviews done per local day, e.g. { '2026-12-11': 14 }. */
export type Activity = Record<string, number>;

/**
 * Days in a row with practice, ending today. Not having practised yet today
 * doesn't break the streak until the day is over.
 */
export function streakDays(a: Activity, today: string): number {
  let day = a[today] ? today : addDays(today, -1);
  let n = 0;
  while (a[day]) { n++; day = addDays(day, -1); }
  return n;
}

const WEEKDAY = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

/** The last `n` days, oldest first, for the weekly chart. */
export function lastDays(a: Activity, today: string, n: number) {
  return Array.from({ length: n }, (_, i) => {
    const date = addDays(today, i - n + 1);
    const [y, m, d] = date.split('-').map(Number);
    return { date, count: a[date] ?? 0, label: WEEKDAY[new Date(y, m - 1, d).getDay()] };
  });
}
