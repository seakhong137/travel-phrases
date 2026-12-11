import { streakDays, lastDays } from './streak';

test('streak counts consecutive days ending today', () => {
  expect(streakDays({ '2026-12-09': 3, '2026-12-10': 5, '2026-12-11': 1 }, '2026-12-11')).toBe(3);
});

test('a streak survives until you miss a whole day', () => {
  expect(streakDays({ '2026-12-09': 3, '2026-12-10': 5 }, '2026-12-11')).toBe(2);
  expect(streakDays({ '2026-12-08': 3 }, '2026-12-11')).toBe(0);
  expect(streakDays({}, '2026-12-11')).toBe(0);
});

test('lastDays lists the past week oldest first, zero where nothing was done', () => {
  const d = lastDays({ '2026-12-11': 4, '2026-12-06': 2 }, '2026-12-11', 7);
  expect(d.map((x) => x.count)).toEqual([0, 2, 0, 0, 0, 0, 4]);
  expect(d[6]).toEqual({ date: '2026-12-11', count: 4, label: 'F' });
});
