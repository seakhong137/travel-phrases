import { buildSession, countToday } from './session';
import { newCard, type CardState } from './srs';
import type { Item } from '../content/types';

const T = '2026-12-10';
const mk = (n: number, kind: 'phrase' | 'sign' = 'phrase'): Item => ({
  id: `vi-${kind}-${String(n).padStart(3, '0')}`, lang: 'vi', kind, text: `t${n}`,
  meaning: `m${n}`, situation: 'greetings', priority: n, checked: false,
});
const st = (due: string, reps = 1): CardState => ({ ...newCard('2026-11-01'), due, reps, intervalDays: 1 });
const items = [...Array.from({ length: 30 }, (_, i) => mk(i + 1)), mk(1, 'sign'), mk(2, 'sign')];

test('due cards first, oldest due first, ties by priority', () => {
  const states = { 'vi-phrase-005': st('2026-12-09'), 'vi-phrase-002': st('2026-12-10'), 'vi-phrase-003': st('2026-12-08'), 'vi-phrase-001': st('2026-12-09') };
  const s = buildSession(items, states, T, 0);
  expect(s.map((c) => c.itemId)).toEqual(['vi-phrase-003', 'vi-phrase-001', 'vi-phrase-005', 'vi-phrase-002']);
  expect(s.every((c) => !c.isNew)).toBe(true);
});
test('then new items in priority order, phrases before signs, up to the limit', () => {
  const states: Record<string, CardState> = {};
  items.filter((i) => i.kind === 'phrase' && i.priority <= 29).forEach((i) => (states[i.id] = st('2026-12-20')));
  const s = buildSession(items, states, T, 2);
  expect(s.map((c) => c.itemId)).toEqual(['vi-phrase-030', 'vi-sign-001']);
  expect(s.every((c) => c.isNew && c.mode === 'review')).toBe(true);
});
test('future cards are excluded', () => {
  expect(buildSession(items, { 'vi-phrase-001': st('2026-12-11') }, T, 0)).toEqual([]);
});
test('every third non-new phrase card is a speak turn', () => {
  const states: Record<string, CardState> = {};
  for (let n = 1; n <= 6; n++) states[mk(n).id] = st('2026-12-09');
  states['vi-sign-001'] = st('2026-12-01');
  const s = buildSession(items, states, T, 0);
  // order: sign-001 (oldest), phrase 1..6 → non-new indexes 0..6; speak at 2 and 5 (phrases only)
  expect(s.map((c) => c.mode)).toEqual(['review', 'review', 'speak', 'review', 'review', 'speak', 'review']);
});
test('a sign at a speak index stays review', () => {
  const states = { 'vi-phrase-001': st('2026-12-01'), 'vi-phrase-002': st('2026-12-02'), 'vi-sign-001': st('2026-12-03') };
  expect(buildSession(items, states, T, 0).map((c) => c.mode)).toEqual(['review', 'review', 'review']);
});
test('countToday matches the session split', () => {
  const states = { 'vi-phrase-001': st('2026-12-09') };
  expect(countToday(items, states, T, 5)).toEqual({ due: 1, new: 5 });
});
test('empty state and limit 12 gives 12 new cards', () => {
  const s = buildSession(items, {}, T, 12);
  expect(s.length).toBe(12);
  expect(s.every((c) => c.isNew)).toBe(true);
});
