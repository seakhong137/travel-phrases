# Travel Language Trainer Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A phone-first, installable web app that teaches ~300 core travel phrases each in Vietnamese (Northern) and Mandarin, with spaced-repetition review, record-and-compare speaking practice (plus speech recognition where available), sign/menu reading, and an offline phrasebook.

**Architecture:** Static single-page app, no server. Content ships as JSON bundled with the app; progress, settings, favourites and recordings live in IndexedDB on the phone. Pure logic modules (SRS, session builder, matching, search, backup, voice picking) are unit-tested; screens are thin Preact components over them. A service worker caches everything for offline use.

**Tech Stack:** Vite 6, TypeScript (strict), Preact 10, Vitest + @testing-library/preact + jsdom, fake-indexeddb (tests), idb-keyval, vite-plugin-pwa.

**Spec:** `docs/superpowers/specs/2026-12-10-travel-language-trainer-design.md`

**Project root:** `/Users/khong/my project with claude/travel-language-trainer` — all files and commands are relative to this folder. Never touch the sibling `Income-2500_Wing` folder.

## Global Constraints

- Primary device: iPhone, iOS Safari (tab and home-screen app). Every screen usable one-handed at 375×812, tap targets ≥ 44×44 px, base font ≥ 17 px.
- Vietnamese: Northern (Hanoi) vocabulary and pronunciation. Mandarin: standard Mainland, simplified characters, pinyin with tone marks.
- No writing/handwriting/stroke-order features; no accounts; no server. AI chat uses only OpenRouter **free** models (`:free` IDs) with the user's own key, stored only on the phone; no paid AI usage ever.
- Record-and-compare is always available; speech recognition is shown only when the browser provides it, the device is online, and it hasn't failed this session.
- Audio: bundled file from `src/audio/manifest.json` if listed, else on-device `speechSynthesis`. Phrasebook and audio must work offline.
- Content: standard, textbook-safe phrasing only; skip slang and anything uncertain; cut volume before accuracy. Every item has `checked: false` until a native speaker reviews it.
- Defaults: new items per day Vietnamese 12, Chinese 6 (adjustable).
- "Today" is always the phone's **local** date (`YYYY-MM-DD`), never UTC.
- UI language: English.

## Review Focus

1. **Speech recognition exists on iOS but errors or returns nothing** (`not-allowed`, `network`, `no-speech`, `service-not-allowed`, or silence past 8 s) → the user is never stuck; the check hides for the rest of the session and record-and-compare remains. Test in Task 9.
2. **Microphone permission denied** → Speak screen shows "Microphone access is off — enable it in Settings › Safari › Microphone" and the play button still works. Test in Task 13.
3. **Offline on the trip** → recognition hidden when `navigator.onLine` is false; phrasebook search and playback still work. Tests in Task 9 and Task 14.
4. **Importing a corrupt, foreign or newer-version backup file** → rejected with a message; existing progress unchanged. Test in Task 7.
5. **iOS loads voices asynchronously** (`getVoices()` empty at first) or no voice for the language is installed → wait for `voiceschanged` up to 2 s, then show install instructions instead of silently doing nothing. Test in Task 10.
6. **AI request fails mid-conversation** (daily free limit hit → HTTP 429, wrong key → 401, free model removed → 404, no signal) → plain-English message plus "Continue in Claude app", conversation kept. Tests in Task 15 and Task 16.

---

### Task 1: Project scaffold

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/main.tsx`, `src/app/App.tsx`, `src/app/App.test.tsx`, `src/test-setup.ts`, `.gitignore`

**Interfaces:**
- Produces: `npm test` (vitest run), `npm run dev`, `npm run build`; `App` component rendered into `#app`.

- [ ] **Step 1:** `git init` in the project root; `.gitignore` with `node_modules`, `dist`, `.DS_Store`.
- [ ] **Step 2:** Create the Vite + Preact + TS project files by hand (do not run `npm create` into a non-empty folder). Dependencies: `preact`, `idb-keyval`; dev: `vite`, `@preact/preset-vite`, `typescript`, `vitest`, `jsdom`, `@testing-library/preact`, `fake-indexeddb`, `vite-plugin-pwa`. Vitest config: `environment: 'jsdom'`, `setupFiles: ['src/test-setup.ts']` (which imports `fake-indexeddb/auto`). `index.html` sets `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`.
- [ ] **Step 3: Write the failing test** `src/app/App.test.tsx`: `renders app title` — render `<App />`, expect text `Travel Phrases`.
- [ ] **Step 4:** Run `npm install && npm test` — expect FAIL (App missing).
- [ ] **Step 5:** Implement `App` rendering an `<h1>Travel Phrases</h1>`.
- [ ] **Step 6:** Run `npm test` — PASS; run `npm run build` — exits 0.
- [ ] **Step 7:** Commit `chore: scaffold Vite + Preact + TS app`.

---

### Task 2: Content types and validator

**Files:**
- Create: `src/content/types.ts`, `src/content/validate.ts`, `src/content/validate.test.ts`

**Interfaces:**
- Produces:
```ts
export type Lang = 'vi' | 'zh';
export type Situation = 'greetings' | 'numbers' | 'food' | 'transport' | 'hotel' | 'shopping' | 'emergency' | 'smalltalk';
export const SITUATIONS: Situation[];
export interface Item {
  id: string;            // `${lang}-${kind}-${nnn}`, e.g. "vi-phrase-001"
  lang: Lang;
  kind: 'phrase' | 'sign';
  text: string;          // target-language text as shown/spoken
  romanization?: string; // required for zh (pinyin with tone marks, one space-separated syllable per Han character); absent for vi
  meaning: string;       // English
  situation: Situation;
  priority: number;      // 1..N, unique per lang+kind, 1 = most essential
  note?: string;         // usage hint, English
  checked: boolean;
}
export function validateItems(items: Item[], lang: Lang): string[]; // [] = valid; each string names the item id and problem
```

- [ ] **Step 1: Write failing tests** in `validate.test.ts`, each building a tiny item list:
  - `accepts a valid vi item` → `[]`
  - `rejects duplicate ids`
  - `rejects wrong lang` (item.lang ≠ lang argument)
  - `rejects unknown situation`
  - `rejects duplicate or non-integer priority within the same kind`
  - `rejects zh item without romanization`
  - `rejects zh item whose pinyin syllable count ≠ Han character count` — `{text:'你好', romanization:'nǐhǎo'}` fails; `'nǐ hǎo'` passes (punctuation ignored on both sides)
  - `rejects zh text containing ASCII digits` (`'100元'` fails)
  - `rejects vi item with romanization`
  - `rejects empty text or meaning`
- [ ] **Step 2:** `npm test -- validate` — FAIL.
- [ ] **Step 3:** Implement types and `validateItems`. Han characters: `/\p{Script=Han}/u`.
- [ ] **Step 4:** `npm test -- validate` — PASS.
- [ ] **Step 5:** Commit `feat: content schema and validator`.

---

### Task 3: Vietnamese content

**Files:**
- Create: `src/content/vi.json`, `src/content/vi-guide.ts`, `src/content/vi.test.ts`

**Interfaces:**
- Consumes: `Item`, `validateItems`, `SITUATIONS` (Task 2).
- Produces: `vi.json` (Item[]); `export const VI_TONES: {name: string; mark: string; example: string; meaning: string; description: string}[]` (6 Northern tones on "ma": ma, mà, má, mả, mã, mạ) and `export const VI_LETTERS: {letter: string; sound: string; example: string}[]` (ă â ê ô ơ ư đ, plus d/gi/r → Northern "z" sound, x/s, ch/tr, nh, ng/ngh, kh, ph, th).

- [ ] **Step 1: Write failing tests** `vi.test.ts`:
  - `vi content is valid` → `validateItems(vi, 'vi')` equals `[]`
  - `has 280–320 phrases and 30–60 signs`
  - `every situation has ≥ 15 phrases`
  - `includes essentials in top 50 priority`: `Xin chào`, `Cảm ơn`, `Xin lỗi`, `Bao nhiêu tiền?`, `Nhà vệ sinh ở đâu?`, `Không`, `Vâng` (each matched by `text` after trimming final punctuation, case-insensitive)
  - `numbers cover 0–10, 20, 100, 1000 (nghìn), 10000, 100000` — texts `không, một … mười, hai mươi, một trăm, một nghìn, mười nghìn, một trăm nghìn` present
  - `uses Northern forms`: no item text contains the word `ngàn`; some item texts contain `nghìn` and `vâng`
  - `all checked flags are false`
  - `VI_TONES has 6 entries with examples ma, mà, má, mả, mã, mạ`
- [ ] **Step 2:** `npm test -- vi.test` — FAIL.
- [ ] **Step 3:** Author the content following the Global Constraints. Signs (kind `sign`) are words seen on signs and menus: Lối ra, Lối vào, Nhà vệ sinh, Nam, Nữ, Mở cửa, Đóng cửa, Đẩy, Kéo, phở, bún chả, bánh mì, cà phê sữa đá, trà đá, đồng, giá, khuyến mãi, etc. Priority order = what a tourist needs first.
- [ ] **Step 4:** `npm test -- vi.test` — PASS.
- [ ] **Step 5:** Commit `feat: Vietnamese (Northern) content`.

---

### Task 4: Chinese content

**Files:**
- Create: `src/content/zh.json`, `src/content/zh.test.ts`, `src/content/index.ts`

**Interfaces:**
- Consumes: Task 2.
- Produces: `zh.json`; `index.ts` exports `export function getItems(lang: Lang): Item[]` and `export function getItem(lang: Lang, id: string): Item | undefined`.

- [ ] **Step 1: Write failing tests** `zh.test.ts`:
  - `zh content is valid`
  - `has 280–320 phrases and 50–100 signs`
  - `every situation has ≥ 15 phrases`
  - `includes essentials in top 50`: `你好`, `谢谢`, `对不起`, `多少钱`, `厕所在哪里`, `不要`, `我不懂` (punctuation-insensitive)
  - `signs include` `出口`, `入口`, `厕所`, `洗手间`, `元`, `地铁`, `菜单`, `营业中`, `推`, `拉`
  - `no erhua` (no `儿` as a suffix in `text`; use `哪里` not `哪儿`)
  - `all checked flags are false`
  - `getItems('zh')` returns phrases + signs; `getItem('zh','zh-phrase-001')` returns the item
- [ ] **Step 2:** `npm test -- zh.test` — FAIL.
- [ ] **Step 3:** Author content (simplified characters, numbers written in characters, pinyin one syllable per character with tone marks, neutral tone unmarked). Implement `index.ts`.
- [ ] **Step 4:** `npm test -- zh.test` — PASS.
- [ ] **Step 5:** Commit `feat: Mandarin content and content index`.

---

### Task 5: Dates and spaced repetition

**Files:**
- Create: `src/learn/date.ts`, `src/learn/srs.ts`, `src/learn/srs.test.ts`

**Interfaces:**
- Produces:
```ts
export function todayLocal(now?: Date): string;               // 'YYYY-MM-DD' in local time
export function addDays(day: string, n: number): string;
export type Rating = 'again' | 'hard' | 'good' | 'easy';
export interface CardState { ease: number; intervalDays: number; reps: number; lapses: number; due: string; lastReviewed: string; }
export function newCard(today: string): CardState;           // ease 2.5, interval 0, reps 0, lapses 0, due today
export function review(s: CardState, r: Rating, today: string): CardState;
```

- [ ] **Step 1: Write failing tests** (all with `today = '2026-12-10'`):
  - `todayLocal uses local date` — for `new Date(2026, 11, 10, 23, 30)` returns `'2026-12-10'`
  - `addDays crosses month` — `addDays('2026-12-30', 3)` = `'2027-01-02'`
  - new card `good` → reps 1, interval 1, due `'2026-12-11'`
  - second `good` → interval 3; third `good` (ease 2.5) → interval 8 (`round(3 × 2.5)`)
  - new card `easy` → interval 3, ease 2.65
  - `hard` on interval 3 → interval 4 (`max(1, round(3 × 1.2))`), ease 2.35
  - `again` → reps 0, interval 0, due today, lapses +1, ease −0.2
  - ease never below 1.3 after many `again`
- [ ] **Step 2:** `npm test -- srs` — FAIL.
- [ ] **Step 3:** Implement. Rules: `again`: reps 0, interval 0, ease −0.2. `hard`: interval `max(1, round(i×1.2))`, ease −0.15. `good`: reps 0→1 day, reps 1→3 days, else `round(i×ease)`. `easy`: reps 0→3 days, else `round(i×ease×1.3)`, ease +0.15. Ease clamped to ≥ 1.3. Non-`again` ratings increment reps. `due = addDays(today, interval)`.
- [ ] **Step 4:** `npm test -- srs` — PASS.
- [ ] **Step 5:** Commit `feat: local dates and SM-2 style scheduler`.

---

### Task 6: Daily session builder

**Files:**
- Create: `src/learn/session.ts`, `src/learn/session.test.ts`

**Interfaces:**
- Consumes: `Item` (Task 2), `CardState` (Task 5).
- Produces:
```ts
export interface SessionCard { itemId: string; mode: 'review' | 'speak'; isNew: boolean; }
export function buildSession(items: Item[], states: Record<string, CardState>, today: string, newLimit: number): SessionCard[];
export function countToday(items: Item[], states: Record<string, CardState>, today: string, newLimit: number): { due: number; new: number };
```

- [ ] **Step 1: Write failing tests:**
  - due cards (state.due ≤ today) come first, oldest due first, ties by priority
  - then up to `newLimit` unseen items (no state) in priority order, phrases before signs
  - cards due in the future are excluded
  - new cards are always `mode: 'review'`; among non-new cards, every 3rd (indexes 2, 5, 8… within the non-new list) is `mode: 'speak'`, and only for `kind: 'phrase'`
  - `countToday` matches the session's split
  - empty state + `newLimit 12` → 12 cards, all new
- [ ] **Step 2:** `npm test -- session` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test -- session` — PASS.
- [ ] **Step 5:** Commit `feat: daily session builder`.

---

### Task 7: Storage and backup

**Files:**
- Create: `src/storage/db.ts`, `src/storage/backup.ts`, `src/storage/storage.test.ts`

**Interfaces:**
- Consumes: `CardState`, `Lang`.
- Produces:
```ts
export interface Settings { lang: Lang; newPerDay: Record<Lang, number>; openrouterKey?: string; aiModel?: Record<Lang, string>; } // default { lang: 'vi', newPerDay: { vi: 12, zh: 6 } }
export function loadSettings(): Promise<Settings>;
export function saveSettings(s: Settings): Promise<void>;
export function loadProgress(lang: Lang): Promise<Record<string, CardState>>;
export function saveCardState(lang: Lang, itemId: string, s: CardState): Promise<void>;
export function loadFavourites(lang: Lang): Promise<string[]>;
export function toggleFavourite(lang: Lang, itemId: string): Promise<string[]>;
export function saveRecording(lang: Lang, itemId: string, blob: Blob): Promise<void>;
export function loadRecording(lang: Lang, itemId: string): Promise<Blob | undefined>;
// backup.ts
export function exportBackup(now?: Date): Promise<string>;               // JSON text
export function importBackup(json: string): Promise<{ ok: true } | { ok: false; error: string }>;
```
Keys (idb-keyval): `settings`, `progress:vi|zh`, `fav:vi|zh`, `rec:<lang>:<itemId>`. Backup format: `{ app: 'travel-language-trainer', version: 1, exportedAt, settings, progress: {vi, zh}, favourites: {vi, zh} }` — recordings excluded (too large); `settings.openrouterKey` excluded (a secret must not end up in a file), and import keeps the key already on the phone.

- [ ] **Step 1: Write failing tests** (fake-indexeddb, cleared between tests):
  - `loadSettings` returns defaults when empty
  - `saveCardState` then `loadProgress` round-trips
  - `toggleFavourite` adds then removes
  - recordings round-trip
  - export → clear → import restores settings, progress, favourites
  - exported JSON never contains `openrouterKey`; import keeps the existing key
  - import rejects: invalid JSON, `app` mismatch, `version: 2`, `progress.vi` not an object — each returns `{ok:false}` and leaves existing stored progress unchanged
- [ ] **Step 2:** `npm test -- storage` — FAIL.
- [ ] **Step 3:** Implement. Import validates fully before writing anything.
- [ ] **Step 4:** `npm test -- storage` — PASS.
- [ ] **Step 5:** Commit `feat: on-device storage and backup`.

---

### Task 8: Speech match

**Files:**
- Create: `src/speech/match.ts`, `src/speech/match.test.ts`

**Interfaces:**
- Produces:
```ts
export function normalize(text: string, lang: Lang): string;
export function matchSpeech(target: string, heard: string[], lang: Lang): { pass: boolean; heard: string };
// heard = recogniser alternatives, best first; result.heard = best alternative shown to the user ('' if none)
```

- [ ] **Step 1: Write failing tests:**
  - vi normalize: NFC, lowercase, strip punctuation, collapse spaces, **keep diacritics** — `'Cảm ơn!'` → `'cảm ơn'`
  - vi: `'cam on'` does not pass for `'Cảm ơn'` (tones matter); `'cám ơn'` does not pass
  - zh normalize strips spaces and CJK/ASCII punctuation — `'你好！'` → `'你好'`
  - pass if any alternative normalizes equal to target
  - pass if an alternative contains the normalized target and adds ≤ 2 extra characters (zh) / ≤ 1 extra word (vi) — recognisers add particles like `啊`, `ạ`
  - fail with `heard` = first alternative when nothing matches; `heard: []` → `{pass:false, heard:''}`
- [ ] **Step 2:** `npm test -- match` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test -- match` — PASS.
- [ ] **Step 5:** Commit `feat: speech result matching`.

---

### Task 9: Recognition and recorder wrappers

**Files:**
- Create: `src/speech/recognize.ts`, `src/speech/recorder.ts`, `src/speech/speech.test.ts`

**Interfaces:**
- Produces:
```ts
export function recognitionAvailable(): boolean; // API present && navigator.onLine && not disabled this session
export function disableRecognitionForSession(): void;
export function listen(lang: Lang, timeoutMs?: number): Promise<string[]>; // lang tag 'vi-VN' | 'zh-CN', maxAlternatives 5, default timeout 8000; rejects on error/timeout and calls disableRecognitionForSession() for not-allowed, service-not-allowed, network, and timeout
export function pickMimeType(isSupported: (t: string) => boolean): string | undefined; // prefer 'audio/mp4', then 'audio/webm;codecs=opus', then 'audio/webm'
export interface Recorder { start(): Promise<void>; stop(): Promise<Blob>; }
export function createRecorder(): Recorder; // getUserMedia({audio:true}); throws Error('mic-denied') on NotAllowedError
```

- [ ] **Step 1: Write failing tests** with stubbed `window.webkitSpeechRecognition`, `navigator.onLine`, fake timers:
  - unavailable when API missing; unavailable when offline; available when present and online
  - `listen` resolves alternatives from a fake `result` event; uses `'vi-VN'` / `'zh-CN'`
  - `listen` rejects on `error: 'not-allowed'` and afterwards `recognitionAvailable()` is false
  - `listen` rejects after 8000 ms with no result and disables recognition
  - `no-speech` error rejects but does **not** disable
  - `pickMimeType` prefers `audio/mp4` when supported
  - `createRecorder().start()` throws `mic-denied` when getUserMedia rejects with `NotAllowedError`
- [ ] **Step 2:** `npm test -- speech.test` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test -- speech.test` — PASS.
- [ ] **Step 5:** Commit `feat: speech recognition and recorder wrappers`.

---

### Task 10: Audio layer

**Files:**
- Create: `src/audio/speak.ts`, `src/audio/manifest.json` (`{}`), `src/audio/speak.test.ts`

**Interfaces:**
- Consumes: `Item`.
- Produces:
```ts
export function pickVoice(voices: SpeechSynthesisVoice[], lang: Lang): SpeechSynthesisVoice | undefined;
// match voice.lang starting with 'vi' / 'zh-CN' (fallback any 'zh' except zh-HK/zh-TW); prefer names containing 'Enhanced' or 'Premium'
export function waitForVoices(timeoutMs?: number): Promise<SpeechSynthesisVoice[]>; // default 2000; resolves on voiceschanged or timeout
export function playItem(item: Item, rate?: number): Promise<'file' | 'tts' | 'no-voice'>;
// manifest maps item id → path under /audio/; if listed, play that file; else speechSynthesis with pickVoice, utterance.lang set, default rate 0.9
```

- [ ] **Step 1: Write failing tests:**
  - `pickVoice` prefers `'Linh (Enhanced)'` over `'Linh'` for vi; picks `zh-CN` over `zh-TW`; returns undefined when no match
  - `waitForVoices` resolves after a later `voiceschanged` when `getVoices()` is initially empty
  - `waitForVoices` resolves `[]` after 2000 ms if nothing arrives
  - `playItem` returns `'file'` and plays `Audio` with the manifest path when the id is in the manifest (mock manifest)
  - `playItem` returns `'tts'` and speaks with the picked voice otherwise
  - `playItem` returns `'no-voice'` and does not call `speak` when no voice matches
- [ ] **Step 2:** `npm test -- speak` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** `npm test -- speak` — PASS.
- [ ] **Step 5:** Commit `feat: audio layer with file/TTS switch`.

---

### Task 11: Phrasebook search

**Files:**
- Create: `src/phrasebook/search.ts`, `src/phrasebook/search.test.ts`

**Interfaces:**
- Produces: `export function searchItems(items: Item[], query: string): Item[];`

- [ ] **Step 1: Write failing tests:**
  - matches English meaning, case-insensitive (`'toilet'` finds the toilet phrase)
  - matches target text (`'厕所'`, `'cảm ơn'`)
  - matches without tone marks/diacritics: `'xie xie'` and `'xiexie'` find 谢谢; `'cam on'` finds `Cảm ơn`; `đ` folds to `d`
  - empty query returns `[]`
  - results ordered: exact meaning/text match first, then by priority
- [ ] **Step 2:** `npm test -- search` — FAIL.
- [ ] **Step 3:** Implement (fold with `NFD` + strip `\p{M}`, map `đ→d`, remove spaces for a second comparison key).
- [ ] **Step 4:** `npm test -- search` — PASS.
- [ ] **Step 5:** Commit `feat: phrasebook search`.

---

### Task 12: App shell, Home and Settings

**Files:**
- Create: `src/app/state.ts`, `src/app/styles.css`, `src/screens/Home.tsx`, `src/screens/Settings.tsx`, `src/screens/screens.home.test.tsx`
- Modify: `src/app/App.tsx`

**Interfaces:**
- Consumes: Tasks 4–7.
- Produces: `type Screen = 'home' | 'practice' | 'speak' | 'phrasebook' | 'read' | 'progress' | 'settings'`; `useAppState()` hook exposing `{ settings, setLang, setNewPerDay, progress, recordReview(itemId, rating), go(screen) }` (navigation via `location.hash`, so the iOS back gesture works).

- [ ] **Step 1: Write failing tests:**
  - Home shows `Today: N reviews, M new` from `countToday` and a `Start practice` button
  - language switch toggles 🇻🇳 Vietnamese / 🇨🇳 Chinese and persists via `saveSettings`
  - bottom nav buttons Speak · Phrasebook · Read · Progress change the hash
  - Settings changes new-per-day (range 0–30) and persists
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement. CSS: mobile-first, safe-area padding, primary actions in the bottom half of the screen, tap targets ≥ 44 px.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat: app shell, home and settings`.

---

### Task 13: Practice and Speak screens

**Files:**
- Create: `src/screens/Practice.tsx`, `src/screens/SpeakCard.tsx`, `src/screens/Speak.tsx`, `src/screens/screens.practice.test.tsx`

**Interfaces:**
- Consumes: `buildSession`, `review`, `playItem`, `matchSpeech`, `recognitionAvailable`, `listen`, `createRecorder`, `saveRecording`, `loadRecording`, `useAppState`.
- Produces: `<SpeakCard item onResult={(pass: boolean) => void} />` reused by Practice and Speak.

- [ ] **Step 1: Write failing tests** (modules mocked):
  - Practice: card shows text, romanization (zh), meaning after "Show"; rating buttons Again/Hard/Good/Easy call `recordReview`; `again` cards are re-queued at the end of the session; finishing shows "Done for today"
  - SpeakCard with recognition available: after recording, `pass` shows green "Understood ✓"; fail shows `Heard: <text>` and calls `onResult(false)` → rated `again`
  - SpeakCard with recognition unavailable: no "Understood" check; shows "Play mine" next to "Play original" and self-rate buttons "Sounded right" / "Not yet" (→ `good` / `again`)
  - **mic denied**: shows "Microphone access is off — enable it in Settings › Safari › Microphone"; Play original still works
  - Speak screen filters phrases by situation chips
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement. Mic button: press-and-hold (touchstart/touchend, with mouse fallback); recording and recognition run in parallel when available.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat: practice and speaking screens`.

---

### Task 14: Phrasebook, Read and Progress screens

**Files:**
- Create: `src/screens/Phrasebook.tsx`, `src/screens/Read.tsx`, `src/screens/Progress.tsx`, `src/screens/screens.other.test.tsx`

**Interfaces:**
- Consumes: `searchItems`, `playItem`, favourites, `VI_TONES`, `VI_LETTERS`, `exportBackup`, `importBackup`, `getItems`.

- [ ] **Step 1: Write failing tests:**
  - Phrasebook: typing `toilet` lists the phrase; browse by situation; star toggles favourite; "Favourites" filter; tapping a phrase opens a **Show** view with the text at ≥ 40 px for showing to someone, plus play button
  - Phrasebook works with `navigator.onLine = false` (search + play still called)
  - `playItem` returning `'no-voice'` shows: "No Vietnamese voice installed — Settings › Accessibility › Spoken Content › Voices › Vietnamese" (Chinese equivalent for zh)
  - Read (vi): six tone rows with play buttons; letters list; sign cards. Read (zh): sign/menu character cards — character big, tap to reveal pinyin + meaning + play
  - Progress: learned (reps ≥ 1), due today, weak (lapses ≥ 2) counts per situation; Export downloads `travel-phrases-backup-YYYY-MM-DD.json`; Import shows the error string on failure and "Progress restored" on success
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement. Export uses a Blob download link (iOS saves to Files); import uses `<input type="file" accept="application/json">`.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat: phrasebook, reading and progress screens`.

---

### Task 15: OpenRouter client and scenarios

**Files:**
- Create: `src/ai/openrouter.ts`, `src/ai/scenarios.ts`, `src/ai/prompt.ts`, `src/ai/ai.test.ts`

**Interfaces:**
- Consumes: `Lang`, `Item`, `CardState`.
- Produces:
```ts
export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string; }
export type AiError = 'bad-key' | 'rate-limited' | 'model-unavailable' | 'offline' | 'unknown';
export class AiRequestError extends Error { kind: AiError; }
export function chat(key: string, model: string, messages: ChatMessage[], signal?: AbortSignal): Promise<string>;
// POST https://openrouter.ai/api/v1/chat/completions, headers Authorization: Bearer <key>, X-Title: 'Travel Phrases'; temperature 0.7, max_tokens 300.
// 401/403 → bad-key; 429 or 402 → rate-limited; 404/503 or "no endpoints" message → model-unavailable; fetch TypeError or !navigator.onLine → offline
export function listFreeModels(): Promise<{ id: string; name: string }[]>; // GET /api/v1/models; keep ids ending ':free'
export function freeRequestsLeft(key: string): Promise<number | undefined>; // GET /api/v1/key; read data.free_model_daily_requests.remaining if present, else undefined (never throw)
export interface Scenario { id: string; lang: Lang; title: string; role: string; goal: string; situation: Situation; }
export const SCENARIOS: Scenario[]; // ≥ 6 per language
export function buildSystemPrompt(s: Scenario, studyWords: Item[], weakWords: Item[]): string;
export function buildClipboardPrompt(s: Scenario, studyWords: Item[], weakWords: Item[], history: ChatMessage[]): string; // for "Continue in Claude app"
```

- [ ] **Step 1: Write failing tests** (mock `fetch`):
  - `chat` sends the right URL, bearer header, model and messages; returns `choices[0].message.content`
  - `chat` maps 401 → `bad-key`, 429 → `rate-limited`, 404 → `model-unavailable`, fetch rejection → `offline`
  - `listFreeModels` keeps only `:free` ids
  - `freeRequestsLeft` returns the number when present, `undefined` on missing field or error
  - `SCENARIOS` has ≥ 6 per language, including vi `pho-stall` ("Order phở at a street stall") and `dong-xuan-haggle`, zh `didi-to-hotel` and `dumpling-shop`
  - `buildSystemPrompt` for vi names Northern (Hanoi) Vietnamese; for zh requires simplified characters and a pinyin line under each reply; both include the role, ≤ 2 short sentences per reply, the study words' texts, the weak words' texts, and "after the learner's message, if it had a mistake, add one line starting `Tip:` in English"
  - `buildClipboardPrompt` contains the system instructions and the conversation so far, and never contains the API key
- [ ] **Step 2:** `npm test -- ai.test` — FAIL.
- [ ] **Step 3:** Implement. Default models (in `scenarios.ts`, `DEFAULT_MODEL: Record<Lang,string>`): a current Qwen `:free` model for both; the implementer checks `listFreeModels()` output once at build time to pick an id that exists, and the Settings picker lets the user change it.
- [ ] **Step 4:** `npm test -- ai.test` — PASS.
- [ ] **Step 5:** Commit `feat: OpenRouter free-model client and role-play scenarios`.

---

### Task 16: Talk screen and AI settings

**Files:**
- Create: `src/screens/Talk.tsx`, `src/screens/screens.talk.test.tsx`
- Modify: `src/screens/Settings.tsx`, `src/app/App.tsx` (add `'talk'` to `Screen` and the bottom nav)

**Interfaces:**
- Consumes: Task 15, `playItem`-style playback (add `export function speakText(text: string, lang: Lang): Promise<'tts' | 'no-voice'>` to `src/audio/speak.ts`, sharing `pickVoice`), `useAppState`, `getItems`, `loadProgress`.

- [ ] **Step 1: Write failing tests** (mock `src/ai/openrouter.ts`):
  - Settings: paste key → saved; key field shows only last 4 chars afterwards; model picker lists `listFreeModels()` results and saves per language
  - Talk without key: shows "Add your free OpenRouter key in Settings" and the "Continue in Claude app" button
  - Talk: choose scenario → AI opening line shown and `speakText` called; user sends text → assistant reply appended; `Tip:` lines are shown in a separate highlighted style
  - study words = next 20 items by priority the user has seen (reps ≥ 1); weak words = items with lapses ≥ 2 (max 10)
  - free requests left shown when `freeRequestsLeft` returns a number
  - error `rate-limited` → "Today's free AI messages are used up (resets 7am Vietnam / 8am China)." + Continue in Claude app; `bad-key` → "Your OpenRouter key was rejected — check it in Settings."; `model-unavailable` → "This free model isn't available — pick another in Settings."; `offline` → "No internet — AI chat needs a connection." In all cases the conversation stays on screen
  - "Continue in Claude app" writes `buildClipboardPrompt(...)` via `navigator.clipboard.writeText` and shows "Copied — paste it into the Claude app and tap the voice button"
  - one-time tip explains adding Vietnamese and Chinese keyboards (Settings › General › Keyboard › Keyboards) to use the keyboard mic
  - privacy line visible: "Free AI models may log chats — don't share personal details."
  - conversation survives remounting (kept in `sessionStorage`)
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement. Input is a normal text field (so iOS keyboard dictation works) with a Send button; each assistant reply has a replay button.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat: AI talk screen with OpenRouter and Claude-app fallback`.

---

### Task 17: Offline install and on-phone check

**Files:**
- Modify: `vite.config.ts`, `index.html`
- Create: `public/icons/icon-192.png`, `public/icons/icon-512.png`, `public/apple-touch-icon.png`, `src/screens/InstallHint.tsx`, `README.md`

**Interfaces:**
- Consumes: App shell (Task 12).

- [ ] **Step 1:** Configure `vite-plugin-pwa`: `registerType: 'autoUpdate'`, precache all JS/CSS/HTML/JSON and `audio/**` (never cache `openrouter.ai` requests), manifest `name: 'Travel Phrases'`, `display: 'standalone'`, theme colour. Add `apple-mobile-web-app-capable` meta and `apple-touch-icon`.
- [ ] **Step 2:** `InstallHint`: shown on iOS Safari when not standalone (`navigator.standalone !== true`) and not dismissed: "Tap Share → Add to Home Screen to use offline." Also a one-time tip to install the Enhanced Vietnamese and Chinese voices.
- [ ] **Step 3:** `npm test` — all PASS; `npm run build` — exits 0; `dist/sw.js` exists.
- [ ] **Step 4:** `npm run preview`, open in the browser pane at 375×812: walk Home → Practice → Speak → Phrasebook → Read → Progress → Talk (Talk with a mocked key only — never a real key in the preview); set the browser offline, reload, confirm the phrasebook still works. Screenshot each screen.
- [ ] **Step 5:** README: how to run, how to add audio files (option B: put files in `public/audio/<lang>/<id>.mp3` and list them in `src/audio/manifest.json`), how to deploy `dist/` to any free HTTPS static host.
- [ ] **Step 6:** Commit `feat: offline install support`.
- [ ] **Step 7:** Ask the user which free HTTPS host to publish to (needed for the iPhone mic) before deploying anything — publishing is their call.
