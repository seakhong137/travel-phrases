import type { Lang } from '../content/types';

export function NoVoiceHint({ lang }: { lang: Lang }) {
  const name = lang === 'vi' ? 'Vietnamese' : 'Chinese';
  return (
    <p class="notice">
      No {name} voice installed — Settings › Accessibility › Spoken Content › Voices › {name}
    </p>
  );
}
