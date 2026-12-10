import type { Lang } from '../content/types';

export function normalize(text: string, lang: Lang): string {
  const t = text.normalize('NFC').toLowerCase().replace(/[\p{P}\p{S}]/gu, ' ');
  if (lang === 'zh') return t.replace(/\s+/g, '');
  return t.replace(/\s+/g, ' ').trim();
}

function closeEnough(target: string, heard: string, lang: Lang): boolean {
  if (heard === target) return true;
  if (!heard.includes(target)) return false;
  if (lang === 'zh') return heard.length - target.length <= 2;
  const extra = heard.split(' ').length - target.split(' ').length;
  return extra <= 1;
}

export function matchSpeech(target: string, heard: string[], lang: Lang): { pass: boolean; heard: string } {
  const want = normalize(target, lang);
  const hit = heard.find((h) => closeEnough(want, normalize(h, lang), lang));
  if (hit !== undefined) return { pass: true, heard: hit };
  return { pass: false, heard: heard[0] ?? '' };
}
