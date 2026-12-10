# Travel Language Trainer — Design

Date: 2026-12-10
Status: draft, awaiting approval

## Intent and why

The user is travelling to Vietnam and China as a tourist in about one month.
They want a personal website that gets them speaking basic Vietnamese and
Mandarin Chinese fast: a large set of the most useful everyday words and
phrases, plus spoken practice with feedback. They do not want to learn to
write. "Reading" means recognising what they'll see: signs, menus, prices.

Success: by the trip, the user can say and understand the core travel
phrases in both languages well enough to be understood by locals, and during
the trip can pull up any phrase on their phone in seconds, even offline, and
play it or show it to someone.

The single user is the person who asked; there are no other users.

## Goals

- Learn ~300–500 high-frequency travel words/phrases per language in a month
  at ~15–30 minutes a day.
- Practise speaking with feedback on whether they were understood, including
  tones (both languages are tonal).
- Read: Vietnamese with its accented Latin letters; Mandarin through pinyin,
  plus recognition of a small set of characters seen in daily travel.
- Work as an offline phrasebook during the trip.

## Non-goals

- Writing or handwriting practice, character stroke order, typing in the
  target language.
- Grammar courses or long lessons.
- Multiple users, accounts, syncing across devices.
- A server, or paying for any AI usage. AI conversation practice is in scope
  but must stay free (see "AI conversation practice").

## Anti-goals (would make it a failure even if it works)

- Slow to start a session on a phone: if a review session takes more than a
  tap or two to begin, it won't get used daily.
- The phrasebook not working without signal on the trip.
- Wrong or unnatural phrases or tones taught as correct. Content accuracy
  matters more than volume.
- Desktop-first layout that is awkward one-handed on a phone.

## Constraints

- Primary device: the user's **iPhone** (user confirmed). Must be comfortable
  one-handed, short sessions. Every iPhone browser runs Safari's engine, so
  design and test for iOS Safari, both in a tab and installed to the home
  screen.
- Speaking practice on iPhone: **record-and-compare is the main path**, always
  available. The speech check (browser speech recognition, `vi-VN` / `zh-CN`)
  is an extra layered on top: used when the browser offers it and it actually
  returns results, hidden otherwise. It needs internet. The app must detect
  this at runtime and never leave the user on a broken mic screen.
- Known limit: Mandarin recognition can "pass" a slightly wrong tone because
  it guesses words from context. Text matching is accepted as good enough;
  the side-by-side recording is how the user checks tones by ear. A tone
  (pitch) graph is a possible later add-on, not in the first release.
- Progress safety: iOS can clear website data, so the app has an
  **export/import backup** of progress (a file the user can save to Files).
- Audio: iPhone's built-in Vietnamese and Chinese voices run on the device, so
  phrase playback should work offline; the app should point the user to
  installing the "Enhanced" voices in iOS settings for better quality.
- Microphone access requires HTTPS, so hosting must serve HTTPS.
- Free to run: static hosting, no server.
- Timeline: usable for daily study within the first days of the month. The
  core flows should ship first; extras after.

## Approaches considered

- **A. Installable web app (PWA), all data on the phone — chosen.** Static
  site added to the home screen. Vocabulary bundled with the app, progress
  stored on the device, audio from the phone's built-in text-to-speech voices,
  speech check via browser speech recognition. Free, offline phrasebook,
  no accounts. Trade-offs: voice quality depends on the phone; progress lives
  on one device.
- **B. A + pre-generated audio files.** Same app, but each phrase's audio is
  generated once with a high-quality cloud text-to-speech service and bundled.
  Consistent clear voice for copying tones; costs a one-time generation step,
  maybe a few dollars, and a 20–40 MB download.
- **C. Full app with server and accounts.** Sync, AI role-play. Dropped:
  far more to build and run than one month allows, for one user.

**Decision:** the user picked **A, built so it can switch to B**. Audio
playback goes through one audio layer that, for each phrase, plays a bundled
audio file if one exists and otherwise uses the phone's text-to-speech. If the
phone's Vietnamese or Chinese voice turns out robotic, audio files are
generated and dropped in without changing the rest of the app.

## What the user decided

- Purpose: tourism, ~1 month until the trip.
- Skills: speaking and reading; no writing.
- Speaking practice: **speech recognition + recording**. For each phrase:
  1. Tap play to hear the phrase.
  2. Hold a mic button and say it.
  3. The app shows what the recogniser heard. Match → green / pass. Mismatch →
     show the words it heard instead, so the user sees what they said.
  4. The user's recording is kept so they can play it back next to the
     original and hear the difference.
  5. A failed phrase comes back for review sooner.
- Usage: on the phone during the month, and as a phrasebook during the trip.
- Device: iPhone.
- Trip order: **Vietnam first, then China.** Vietnam: **northern (Hanoi)**
  pronunciation and vocabulary.
- Build approach: A, switchable to B (above).
- AI conversation practice: **yes**, using the user's existing **free
  OpenRouter account**, with "copy the scenario into the Claude app" as the
  backup. No money spent on AI.

## AI conversation practice

Added after the first draft at the user's request.

**Approaches considered:**
- **In-site chat via OpenRouter free models — chosen.** The user already has a
  free OpenRouter account. Free models (`:free` IDs) cost nothing; limits at
  the time of writing are ~20 requests/minute and ~50 requests/day for
  accounts that never bought credits, resetting at midnight UTC. One AI reply
  = one request, so ~2–3 short role-plays a day.
- **Copy a scenario prompt into the Claude app (voice mode) — kept as the
  backup.** $0, best voice, but means switching apps.
- Google Gemini free key: similar to OpenRouter, not needed since the user
  has OpenRouter.
- On-device model in the browser: dropped (multi-GB download, slow on iPhone,
  weak Vietnamese).
- The user's Claude subscription cannot be used by a website; only via the
  Claude apps, which is what the backup route does.

**Design:**
- Settings: the user pastes their OpenRouter API key once; it is stored only
  on the phone (never in the code or repo). A model picker lists current free
  models from OpenRouter, with a sensible default per language (e.g. a Qwen
  model, strong in Chinese and Vietnamese). Free models come and go, so the
  choice must be changeable.
- Talk screen: pick a scenario per language, e.g. order phở at a street
  stall, haggle at Đồng Xuân market, check into a hotel, ask a Didi driver to
  go to the hotel, ask for directions to the metro, order at a dumpling shop.
  The AI plays the local: short, simple sentences in the target language at a
  beginner level, using words the user is studying (and their weak words). It
  includes pinyin for Chinese and an English line only when asked. After each
  user turn, a short English correction if something was wrong.
- Speaking to the AI: the user talks into the **iPhone keyboard's dictation
  mic** (Vietnamese and Chinese keyboards added in iOS settings), which is more
  reliable on iPhone than browser speech recognition. The app shows a one-time
  tip on how to add those keyboards. Typing also works.
- Hearing the AI: each reply is played with the same audio layer (phone voice).
- Shows the free requests left today (from OpenRouter's key-info endpoint) and
  handles: daily limit reached, wrong key, model unavailable, offline. In each
  case it offers **"Continue in Claude app"**, which copies the scenario prompt
  (with the conversation so far) to the clipboard.
- Privacy note in the UI: free-model providers may log conversations; don't
  type personal details.
- Conversations aren't kept long-term; the current one survives switching
  apps.

## Proposed design (Claude's calls, open to correction)

### Content

- Two languages: Vietnamese and Mandarin Chinese. A language switch at the top
  of the app; each language has its own progress.
- ~300 core items per language (realistic for one month at ~10 new a day),
  ordered by priority so stopping early still leaves the essentials; grouped by travel situation:
  greetings & politeness; numbers & prices (incl. bargaining); food &
  ordering; transport & directions (taxi/Grab/Didi, train); hotel; shopping;
  emergencies & health; small talk (where are you from, thank you, sorry).
- Each item has: target-language text; romanisation (Vietnamese is already
  Latin script, so it shows as-is; Mandarin shows pinyin with tone marks);
  English meaning; situation tag; priority rank (most essential first); optional
  usage note (e.g. "say this to call the waiter").
- Chinese character recognition: a small set (~50–100) of characters/words
  the user will actually see — 出口 exit, 入口 entrance, 厕所 / 洗手间 toilet,
  元 yuan, 地铁 metro, 菜单 menu, common dishes, open/closed, push/pull. These
  are recognition cards (see character → recall meaning and pronunciation).
- Vietnamese reading: a short guide to the tone marks and vowel letters with
  audio, plus reading cards for signs and menu words.
- Content is stored as plain data files in the project (e.g. JSON), one per
  language, so it can be reviewed and corrected easily.
- Content is drafted by Claude. No native-speaker reviewer is assumed, so
  accuracy (anti-goal) is protected by sticking to standard, textbook-safe
  phrasing and skipping slang or anything uncertain; volume is cut before
  accuracy. Each item carries a `checked` flag so a native speaker can review
  later if one becomes available. Vietnamese is Northern (Hanoi); Mandarin is
  standard Mainland Mandarin with simplified characters.

### Screens (phone-first)

```
┌───────────────────────────┐
│ 🇻🇳 Vietnamese  ▾          │  ← language switch
│                           │
│  Today: 12 reviews, 8 new │
│  [   Start practice   ]   │  ← one tap into the daily session
│                           │
│  Speak  ·  Phrasebook  ·  │
│  Read   ·  Progress       │
└───────────────────────────┘
```

1. **Home** — today's counts and one big "Start practice" button.
2. **Daily practice** — a mixed session of due reviews and new items. Because
   Vietnam comes first, default new items per day are weighted: Vietnamese
   ~12, Chinese ~6 (adjustable in settings). Both languages are studied from
   day one; the user can shift the balance once in Vietnam. Each card: hear it, see meaning,
   self-rate (again / hard / good / easy). Speaking turns are mixed in.
3. **Speak** — the speaking drill described above, filterable by situation.
4. **Phrasebook** — search (English, target language, or pinyin without tone
   marks) and browse by situation. Each phrase: big text to show someone,
   play button, favourite star. Works fully offline.
5. **Read** — Vietnamese tone/letter guide; Chinese sign-and-menu characters.
6. **Progress** — learned / due / weak items per language and situation.
7. **Talk** — AI role-play conversations (see "AI conversation practice").

### Learning engine

- Spaced repetition per item, per language: a simple, well-known scheme
  (SM-2 style or Leitner boxes) is fine. Speech-check failures count as
  "again".
- New items introduced in priority order, so the most essential phrases come
  first if the user only gets partway through.

### Technical shape

- Static single-page web app, installable to the home screen, with a service
  worker that caches the app and all content for offline use.
- Progress and recordings stored on the device (IndexedDB or similar).
- Audio layer: bundled file if present → otherwise the phone's text-to-speech
  for the language → if no voice for that language is installed, tell the
  user how to install one.
- Speaking: record-and-compare always; speech recognition added on top when
  the browser supports it and is online (see Constraints).
- Matching what was heard against the target: normalise (case, punctuation,
  spacing); for Mandarin compare characters; for Vietnamese compare with tone
  marks (a different tone is a different word). Allow near-matches when the
  recogniser returns several alternatives.
- Free HTTPS static hosting.

## Left to the builder

- Framework, libraries, build tooling, and exact data schema.
- Exact spaced-repetition algorithm and its parameters.
- Visual style, within "phone-first, one-handed, large tap targets".
- Choice of static host.
- The B switch-over tooling (script to generate audio files), unless needed.
