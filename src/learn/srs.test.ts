import { todayLocal, addDays } from './date';
import { newCard, review } from './srs';

const T = '2026-12-10';

test('todayLocal uses local date', () => {
  expect(todayLocal(new Date(2026, 11, 10, 23, 30))).toBe('2026-12-10');
  expect(todayLocal(new Date(2026, 0, 5, 0, 5))).toBe('2026-01-05');
});
test('addDays crosses month and year', () => {
  expect(addDays('2026-12-30', 3)).toBe('2027-01-02');
  expect(addDays('2026-12-10', 0)).toBe('2026-12-10');
});
test('new card good → 1 day', () => {
  const s = review(newCard(T), 'good', T);
  expect(s).toMatchObject({ reps: 1, intervalDays: 1, due: '2026-12-11', lastReviewed: T });
});
test('good, good, good → 1, 3, 8 days', () => {
  let s = review(newCard(T), 'good', T);
  s = review(s, 'good', T);
  expect(s.intervalDays).toBe(3);
  s = review(s, 'good', T);
  expect(s.intervalDays).toBe(8);
});
test('new card easy → 3 days, ease 2.65', () => {
  const s = review(newCard(T), 'easy', T);
  expect(s.intervalDays).toBe(3);
  expect(s.ease).toBeCloseTo(2.65);
});
test('hard on interval 3 → 4 days, ease 2.35', () => {
  const s = review({ ...newCard(T), reps: 2, intervalDays: 3 }, 'hard', T);
  expect(s.intervalDays).toBe(4);
  expect(s.ease).toBeCloseTo(2.35);
});
test('again resets, due today, counts a lapse', () => {
  const s = review({ ...newCard(T), reps: 3, intervalDays: 8 }, 'again', T);
  expect(s).toMatchObject({ reps: 0, intervalDays: 0, due: T, lapses: 1 });
  expect(s.ease).toBeCloseTo(2.3);
});
test('ease never below 1.3', () => {
  let s = newCard(T);
  for (let i = 0; i < 20; i++) s = review(s, 'again', T);
  expect(s.ease).toBeCloseTo(1.3);
});
