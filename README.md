# GAMEDLE

A sleek dark-mode daily video game guessing web app inspired by **Spotle** and **Onepiecedle**, featuring **4 daily modes**, **Unlimited Practice**, a **14-day Archive**, **local statistics & streaks**, and **IGDB v4 catalog/cover sync**.

## Features

- **4 Daily Game Modes** (every calendar day deterministically picks 4 distinct games with zero backend required):
  1. **Classic (8 Guesses)** — Spotle-style 7-tile staggered 3D flip grid comparing **Year**, **Studio**, **Genres**, **Platforms**, **Metascore**, **Perspective**, and **Play Mode**.
     - **Green**: Exact match
     - **Gold**: Close or partial match (±3 years, ±3 Metascore, same publisher, overlapping genres/platforms, or `Both` mode overlap)
     - **Slate**: No match (`↑` / `↓` arrows point toward the target)
     - Includes a live **Deduced Intel Tracker** and free hints unlocking after 3 and 6 misses.
  2. **Cover (6 Guesses)** — *Wanted*-style mystery box-art reveal. Starts heavily blurred, zoomed in, and monochrome; each miss restores color, zooms out, sharpens focus, and unlocks progressive clues (Year & Platforms, Genres, Studio, Masked Title). Uses official **IGDB** cover art when synced, with a spoiler-free stylized fallback poster.
  3. **Quote (6 Guesses)** — Identify the mystery game from an iconic in-game line or tagline, unlocking 5 progressive clues on misses.
  4. **Dossier (5 Guesses)** — Classified 5-clue dossier starting with Intel 01 declassified; each wrong guess un-redacts the next clue.
- **Unlimited Practice Mode** — Endless randomized rounds in any mode with an independent practice streak counter.
- **14-Day Archive** — Catch up on missed daily puzzles from the past 14 days.
- **Stats, Streaks & Share** — Per-mode win rate, current/best streak, guess distribution chart, midnight reset countdown, and one-click clipboard emoji-grid sharing.
- **Curated + IGDB Catalog** — Ships with **140 handcrafted games** (complete with iconic quotes & spoiler-free clues) merged seamlessly with **IGDB v4** synced games & official cover art.

## How Automatic Daily Puzzles Work

Daily puzzles require **no backend or database**. In `src/logic/daily.ts`, the user's local calendar date (`YYYY-MM-DD`) seeds a deterministic PRNG (`cyrb128` + `mulberry32`) that selects 4 distinct games for that date. Every player gets the exact same 4 puzzles on any given day, and new days roll over automatically at local midnight forever.

## Tech Stack

- **React 19** + **TypeScript 5**
- **Vite 6** + **Tailwind CSS v4**
- **Lucide React** icons
- **Vitest** unit test suite
- **Node.js 24** native `fetch` IGDB v4 sync script

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Type-check (`tsc -b`) and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest unit test suite (`vitest run`) |
| `npm run sync:igdb` | Sync popular games & official cover art from IGDB v4 into `src/data/igdb-games.json` |

## IGDB Integration Setup

The app works immediately out of the box using the merged catalog (`src/data/games.ts` + `src/data/igdb-games.json`). To refresh or expand the IGDB dataset with your own Twitch Developer credentials:

1. Create a free app at the [Twitch Developer Console](https://dev.twitch.tv/console) to obtain a **Client ID** and **Client Secret**.
2. Copy `.env.example` to `.env` in the project root:
   ```env
   IGDB_CLIENT_ID=your_twitch_client_id
   IGDB_CLIENT_SECRET=your_twitch_client_secret
   ```
3. Run the sync script:
   ```bash
   npm run sync:igdb
   # Optional flags:
   npm run sync:igdb -- --limit=1000 --min-ratings=50
   ```

> **Security Note:** `.env` is listed in `.gitignore` and never committed. Because the variables do not use Vite's `VITE_` prefix, credentials are only read locally by `scripts/sync-igdb.mjs` and are never bundled into frontend code.

## Project Structure

```text
gamedle/
├── scripts/
│   └── sync-igdb.mjs            # IGDB v4 OAuth2 + catalog/cover sync script
├── src/
│   ├── components/              # Header, ModeTabs, Search, Classic/Cover/Quote/Dossier boards, Modals
│   ├── data/
│   │   ├── games.ts             # 140 curated games with quotes & 5 clues each
│   │   ├── igdb-games.json      # Synced IGDB games & official cover URLs
│   │   └── catalog.ts           # Deduplicated catalog merger & per-mode pools
│   ├── logic/
│   │   ├── daily.ts             # Deterministic daily PRNG, puzzle numbers & countdown
│   │   ├── compare.ts           # Attribute comparison, deduction tracker & share text
│   │   ├── igdbMapper.ts        # IGDB payload normalization & catalog merge
│   │   ├── storage.ts           # localStorage persistence for daily progress & stats
│   │   └── __tests__/           # Vitest suite covering dataset integrity, IGDB & game logic
│   └── types/
│       └── game.ts              # Shared TypeScript interfaces
├── .env.example
├── .gitignore
└── package.json
```
