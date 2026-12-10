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

export interface MatchResult { pass: boolean; heard: string; unsure?: boolean }

export function matchSpeech(target: string, heard: string[], lang: Lang): MatchResult {
  const want = normalize(target, lang);
  const hit = heard.find((h) => closeEnough(want, normalize(h, lang), lang));
  if (hit !== undefined) return { pass: true, heard: hit };
  // Recognisers write numbers as digits ("15", "100块"); our phrases spell them out, so we can't judge.
  if (heard.some((h) => /\d/.test(h)) && !/\d/.test(target)) return { pass: false, heard: heard[0], unsure: true };
  return { pass: false, heard: heard[0] ?? '' };
}
