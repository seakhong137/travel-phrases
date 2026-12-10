import type { Lang, Situation } from './types';

/** How each situation looks on tiles and chips. `tone` picks the tile colour in styles.css. */
export const SITUATION_INFO: Record<Situation, { label: string; emoji: Record<Lang, string>; tone: string }> = {
  greetings: { label: 'Greetings', emoji: { vi: '👋', zh: '👋' }, tone: 'sun' },
  food: { label: 'Food & drink', emoji: { vi: '🍜', zh: '🥟' }, tone: 'coral' },
  transport: { label: 'Getting around', emoji: { vi: '🛵', zh: '🚇' }, tone: 'teal' },
  shopping: { label: 'Shopping', emoji: { vi: '🛍️', zh: '🛍️' }, tone: 'amber' },
  hotel: { label: 'Hotel', emoji: { vi: '🛏️', zh: '🛏️' }, tone: 'violet' },
  numbers: { label: 'Numbers & money', emoji: { vi: '💵', zh: '💴' }, tone: 'green' },
  smalltalk: { label: 'Small talk', emoji: { vi: '💬', zh: '💬' }, tone: 'pink' },
  emergency: { label: 'Emergency', emoji: { vi: '🆘', zh: '🆘' }, tone: 'red' },
};

/** Tile order on Home: the situations you meet most often on the street first. */
export const TILE_ORDER: Situation[] = ['food', 'transport', 'shopping', 'hotel', 'greetings', 'numbers', 'smalltalk', 'emergency'];
