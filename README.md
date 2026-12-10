# Travel Phrases

A phone-first web app for a tourist trip to Vietnam (Hanoi) and China: about 300 core
phrases per language with daily spaced review, speaking practice (record and compare, plus
speech recognition where the browser supports it), sign and menu reading, an offline
phrasebook, and free AI role-play through your own OpenRouter account.

Design: `docs/superpowers/specs/2026-12-10-travel-language-trainer-design.md`
Plan: `docs/superpowers/plans/2026-12-10-travel-language-trainer.md`

## Run it

```bash
npm install
npm test          # unit and screen tests
npm run dev       # local development
npm run build     # production build in dist/
npm run preview   # serve the production build (offline/PWA works here)
```

## Publish

Live at https://seakhong137.github.io/travel-phrases/ (GitHub Pages, `gh-pages` branch).
After changes, run:

```bash
npm run deploy
```

## On the iPhone

Open the site above in Safari, then:

1. Open the site in Safari → Share → **Add to Home Screen** (works offline after that).
2. Settings › Accessibility › Spoken Content › Voices → install the **Enhanced**
   Vietnamese and Chinese voices for clearer audio.
3. Settings › General › Keyboard › Keyboards → add Vietnamese and Chinese keyboards so
   you can talk to the AI with the keyboard mic.
4. In the app's Settings, paste your free OpenRouter key (it stays on the phone and is
   never included in backups).

Save a backup from the Progress screen now and then: iOS can clear website data.

## Swapping in recorded audio (option B)

If the phone voices sound too robotic, generate one audio file per phrase and put them in
`public/audio/<lang>/<id>.mp3` (ids are in `src/content/vi.json` and `zh.json`), then list
them in `src/audio/manifest.json`:

```json
{ "vi-phrase-001": "vi/vi-phrase-001.mp3" }
```

Any phrase listed there plays the file; everything else keeps using the phone voice.

## Content

Phrases live in `src/content/vi.json` and `src/content/zh.json`. Every item has
`"checked": false`; a native speaker can review an item and set it to `true`.
