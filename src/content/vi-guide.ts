export interface ToneInfo { name: string; mark: string; example: string; meaning: string; description: string; }
export interface LetterInfo { letter: string; sound: string; example: string; }

/** The six Northern (Hanoi) tones, shown on the syllable "ma". */
export const VI_TONES: ToneInfo[] = [
  { name: 'ngang', mark: '(none)', example: 'ma', meaning: 'ghost', description: 'Level and mid — keep your voice flat.' },
  { name: 'huyền', mark: '`', example: 'mà', meaning: 'but', description: 'Low and falling gently — relaxed, a little breathy.' },
  { name: 'sắc', mark: '´', example: 'má', meaning: 'mother (Southern) / cheek', description: 'High and rising sharply.' },
  { name: 'hỏi', mark: '̉ (hook)', example: 'mả', meaning: 'tomb', description: 'Dips low then comes back up a little, like a questioning "huh?".' },
  { name: 'ngã', mark: '~', example: 'mã', meaning: 'horse (in "con mã" chess piece) / code', description: 'Rises with a break (glottal catch) in the middle.' },
  { name: 'nặng', mark: '. (dot below)', example: 'mạ', meaning: 'rice seedling', description: 'Short, low and heavy — cut off abruptly.' },
];

/** Letters that don't sound like English, Northern pronunciation. */
export const VI_LETTERS: LetterInfo[] = [
  { letter: 'ă', sound: 'short "a" as in "cut"', example: 'ăn (eat)' },
  { letter: 'â', sound: 'short "uh"', example: 'cần (need)' },
  { letter: 'ê', sound: '"ay" without the glide, as in "bed"', example: 'đêm (night)' },
  { letter: 'ô', sound: '"o" as in "go", without the glide', example: 'cô (miss)' },
  { letter: 'ơ', sound: '"er" as in "her" (no r)', example: 'phở (phở)' },
  { letter: 'ư', sound: '"oo" with unrounded lips', example: 'người (person)' },
  { letter: 'đ', sound: 'English "d"', example: 'đi (go)' },
  { letter: 'd / gi / r', sound: 'all sound like "z" in Hanoi', example: 'da (skin), gì (what), rau (vegetable)' },
  { letter: 'x / s', sound: 'both "s" in Hanoi', example: 'xin (please), sáu (six)' },
  { letter: 'ch / tr', sound: 'both like "ch" in Hanoi', example: 'chợ (market), trà (tea)' },
  { letter: 'nh', sound: '"ny" as in "canyon"', example: 'nhà (house)' },
  { letter: 'ng / ngh', sound: '"ng" as in "singer", even at the start', example: 'ngon (tasty)' },
  { letter: 'kh', sound: 'rough "kh", like Scottish "loch"', example: 'không (no)' },
  { letter: 'ph', sound: '"f"', example: 'phở' },
  { letter: 'th', sound: '"t" with a puff of air (not English "th")', example: 'thịt (meat)' },
];
