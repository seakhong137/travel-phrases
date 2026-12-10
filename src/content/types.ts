export type Lang = 'vi' | 'zh';
export type Situation =
  | 'greetings' | 'numbers' | 'food' | 'transport'
  | 'hotel' | 'shopping' | 'emergency' | 'smalltalk';

export const SITUATIONS: Situation[] = [
  'greetings', 'numbers', 'food', 'transport', 'hotel', 'shopping', 'emergency', 'smalltalk',
];

export interface Item {
  id: string;
  lang: Lang;
  kind: 'phrase' | 'sign';
  text: string;
  romanization?: string;
  meaning: string;
  situation: Situation;
  priority: number;
  note?: string;
  checked: boolean;
}
