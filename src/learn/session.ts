import type { Item } from '../content/types';
import type { CardState } from './srs';

export interface SessionCard {
  itemId: string;
  mode: 'review' | 'speak';
  isNew: boolean;
}

function split(items: Item[], states: Record<string, CardState>, today: string, newLimit: number) {
  const due = items
    .filter((i) => states[i.id] && states[i.id].due <= today)
    .sort((a, b) => states[a.id].due.localeCompare(states[b.id].due) || a.priority - b.priority);
  const fresh = items
    .filter((i) => !states[i.id])
    .sort((a, b) => (a.kind === b.kind ? a.priority - b.priority : a.kind === 'phrase' ? -1 : 1))
    .slice(0, Math.max(0, newLimit - Object.values(states).filter((s) => s.introduced === today).length));
  return { due, fresh };
}

export function buildSession(
  items: Item[], states: Record<string, CardState>, today: string, newLimit: number,
): SessionCard[] {
  const { due, fresh } = split(items, states, today, newLimit);
  const reviews: SessionCard[] = due.map((item, idx) => ({
    itemId: item.id,
    mode: idx % 3 === 2 && item.kind === 'phrase' ? 'speak' : 'review',
    isNew: false,
  }));
  const news: SessionCard[] = fresh.map((item) => ({ itemId: item.id, mode: 'review', isNew: true }));
  return [...reviews, ...news];
}

export function countToday(
  items: Item[], states: Record<string, CardState>, today: string, newLimit: number,
): { due: number; new: number } {
  const { due, fresh } = split(items, states, today, newLimit);
  return { due: due.length, new: fresh.length };
}
