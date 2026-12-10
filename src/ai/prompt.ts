import type { Item } from '../content/types';
import type { ChatMessage } from './openrouter';
import type { Scenario } from './scenarios';

function languageRules(s: Scenario): string {
  return s.lang === 'vi'
    ? 'Speak Northern (Hanoi) Vietnamese only, with full tone marks. Use Northern words (e.g. "vâng", "nghìn", "bát").'
    : 'Speak standard Mainland Mandarin in simplified Chinese characters. Under every Chinese line, add a second line with the pinyin (with tone marks).';
}

export function buildSystemPrompt(s: Scenario, studyWords: Item[], weakWords: Item[]): string {
  const words = (items: Item[]) => items.map((i) => i.text).join(' · ') || '(none yet)';
  return [
    `You are helping a beginner tourist practise speaking. Role-play: you are ${s.role}.`,
    `Scene: ${s.title}. The learner's goal: ${s.goal}.`,
    languageRules(s),
    'Keep every reply to at most 2 short sentences, using simple beginner words. Stay in character and keep the scene moving; start the conversation yourself.',
    `Try to use these phrases the learner is studying: ${words(studyWords)}.`,
    `They find these hard, so bring them in gently: ${words(weakWords)}.`,
    'After the learner\'s message, if it had a mistake, add one extra line starting "Tip:" in English with the correction. Only write English otherwise if the learner asks for it.',
  ].join('\n');
}

export function buildClipboardPrompt(s: Scenario, studyWords: Item[], weakWords: Item[], history: ChatMessage[]): string {
  const lines = [
    buildSystemPrompt(s, studyWords, weakWords),
    '',
    'I will talk to you using voice. Please continue the role-play.',
  ];
  const convo = history.filter((m) => m.role !== 'system');
  if (convo.length) {
    lines.push('', 'Our conversation so far:');
    for (const m of convo) lines.push(`${m.role === 'user' ? 'Me' : 'You'}: ${m.content}`);
  }
  return lines.join('\n');
}
