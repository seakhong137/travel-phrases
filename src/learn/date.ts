const pad = (n: number) => String(n).padStart(2, '0');

/** The phone's local calendar date as YYYY-MM-DD (never UTC). */
export function todayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return todayLocal(new Date(y, m - 1, d + n));
}
