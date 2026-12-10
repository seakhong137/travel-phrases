import { addDays } from './date';

export type Rating = 'again' | 'hard' | 'good' | 'easy';

export interface CardState {
  ease: number;
  intervalDays: number;
  reps: number;
  lapses: number;
  due: string;
  lastReviewed: string;
  /** Day the card was first studied; used for the per-day new-card limit. */
  introduced?: string;
}

const MIN_EASE = 1.3;

export function newCard(today: string): CardState {
  return { ease: 2.5, intervalDays: 0, reps: 0, lapses: 0, due: today, lastReviewed: '', introduced: today };
}

export function review(s: CardState, r: Rating, today: string): CardState {
  let { ease, intervalDays: i, reps, lapses } = s;
  switch (r) {
    case 'again':
      reps = 0; i = 0; ease -= 0.2; lapses += 1;
      break;
    case 'hard':
      i = Math.max(1, Math.round(i * 1.2)); ease -= 0.15; reps += 1;
      break;
    case 'good':
      i = reps === 0 ? 1 : reps === 1 ? 3 : Math.round(i * ease); reps += 1;
      break;
    case 'easy':
      i = reps === 0 ? 3 : Math.round(i * ease * 1.3); ease += 0.15; reps += 1;
      break;
  }
  ease = Math.max(MIN_EASE, Math.round(ease * 100) / 100);
  const next: CardState = { ease, intervalDays: i, reps, lapses, due: addDays(today, i), lastReviewed: today };
  if (s.introduced) next.introduced = s.introduced;
  return next;
}
