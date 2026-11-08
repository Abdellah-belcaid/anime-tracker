# Kiroku 記録 — Anime Notebook

Kiroku is a personal anime tracker with a light Japanese look and a few samurai touches. You can browse what's airing, keep a shelf, log episodes, rate shows, collect goshuin seals and look back on your year.

It runs as a website, and also as an Android app built from the same code. All your data is stored on your device, with no account and no server.

> **For whoever edits this:** this README is the technical map of the project. Each section points to the files that own that part of the app.

---

## Contents

1. [Features](#features)
1. [Feature guide: how everything works](#feature-guide-how-everything-works)
1. [Quick start](#quick-start)
1. [Scripts](#scripts)
1. [Tech stack](#tech-stack)
1. [Project structure](#project-structure)
1. [Architecture](#architecture)
1. [Design system](#design-system)
1. [Animations](#animations)
1. [Android app (APK)](#android-app-apk)
1. [Deploying the website](#deploying-the-website)
1. [Common edits](#common-edits)
1. [Troubleshooting](#troubleshooting)
1. [Credits and license](#credits-and-license)

---

## Features

| Area                                  | What it does                                                                                                                                                                                       | Main files                                                                                                  |
| ------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Franchises** (`/franchise/:id`)     | Seasons, movies, OVAs, spin-offs and recaps of one series grouped on one page, with watch order, overall progress and "where you stopped". Rename, detach, add entries, plan the whole story       | `lib/franchise.ts`, `pages/Franchise.tsx`, `components/FranchiseStrip.tsx`, `components/FranchiseShelf.tsx` |
| **Recommendations**                   | A taste profile learned from your shelf. "For you" on Home; "Fans also watch" and "Same themes" on every anime page; a reason on each card and "Not interested" to teach it                        | `lib/taste.ts`, `components/Recommendations.tsx`                                                            |
| **Collections**                       | Your own named lists ("Comfort shows"), chosen from the anime page, filtered in the Library                                                                                                        | `components/CollectionPicker.tsx`, `components/CollectionsBar.tsx`                                          |
| **Up next / This week**               | The next unstarted season of every franchise you've begun; your shows airing in the next 7 days                                                                                                    | `components/HomeSections.tsx`                                                                               |
| **Home**                              | Hero with shoji doors, a turning crest, seasonal particles and the omikuji. Then a bushidō band, "continue watching", "For you", this season, trending (ranked in kanji), coming soon and classics | `pages/Home.tsx`                                                                                            |
| **Browse**                            | Search plus filters for type, status, season, year, genre and sort. Filters live in the URL, so searches can be shared or bookmarked                                                               | `pages/Browse.tsx`                                                                                          |
| **Anime page**                        | Banner, score and rank, next-episode countdown, synopsis, streaming links, trailer, characters, relations and recommendations. Also your shelf panel: status, episodes, score, notes and favourite | `pages/AnimeDetail.tsx`, `components/LibraryPanel.tsx`                                                      |
| **Schedule**                          | Weekly airing timeline in your local time, with an "only my shows" filter                                                                                                                          | `pages/Schedule.tsx`                                                                                        |
| **Library**                           | Shelf by status plus favourites and "new episodes", in a grid or list view. Has the import, omikuji and tier list buttons                                                                          | `pages/Library.tsx`                                                                                         |
| **Journal**                           | Count-up stats, ink calendar heatmap, streak, status and genre breakdowns, score distribution, activity log, and backup/restore                                                                    | `pages/Journal.tsx`, `components/InkHeatmap.tsx`                                                            |
| **Seal book** (`/stamps`)             | 21 goshuin achievements, stamped as you earn them                                                                                                                                                  | `pages/Stamps.tsx`, `lib/stamps.ts`                                                                         |
| **Tier list** (`/tiers`)              | Rank your shows S to D by tapping or dragging, then save the board as a PNG                                                                                                                        | `pages/Tiers.tsx`                                                                                           |
| **Year in review** (`/review`)        | A keepsake card for any year, saved as a PNG                                                                                                                                                       | `pages/Review.tsx`                                                                                          |
| **Omikuji**                           | Shake the box and a fortune slip picks a show from Plan to watch                                                                                                                                   | `components/Omikuji.tsx`                                                                                    |
| **Command palette**                   | <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> jumps to pages, your shelf or AniList                                                                                                                  | `components/CommandPalette.tsx`                                                                             |
| **Import**                            | Bring in a list from an AniList username or a MyAnimeList XML export                                                                                                                               | `components/ImportDialog.tsx`, `lib/importers.ts`                                                           |
| **New episodes**                      | "新 +2" badges, a red count on the Library tab, and phone notifications in the Android app                                                                                                         | `lib/airing.ts`, `hooks/useAiringSync.ts`                                                                   |
| **Themes**                            | Light (washi), dark (sumi ink) or auto, switched with an ink-spread circle                                                                                                                         | `context/prefs.tsx`, `components/DisplayMenu.tsx`                                                           |
| **Settings and themes** (`/settings`) | Six hand-made themes, each with a light and a dark side (Washi, Sakura, Matcha, Aizome, Kitsunebi, Yuki) plus Seasonal; light/dark/auto; Full or Calm motion; particles; alerts                    | `pages/Settings.tsx`, `styles/palettes.css`, `lib/palettes.ts`, `context/prefs.tsx`                         |
| **Shrine 社**                         | Three original characters on Home: Mamori's seal wheel turns with every episode, Kitsu the fox and Pon the tanuki react to your day                                                                | `components/mascots/`, `styles/mascots.css`                                                                 |
| **Tonight**                           | Pick how much time you have and a mood; three suggestions from your shelf first, then AniList                                                                                                      | `components/Tonight.tsx`                                                                                    |
| **Backup and restore** (`/backup`)    | One-tap backup of the whole notebook, restore with a preview (adds, never deletes), backup reminder, protected erase                                                                               | `pages/Backup.tsx`, `components/BackupNudge.tsx`                                                            |
| **About** (`/about`)                  | Credits, disclaimer, privacy and license                                                                                                                                                           | `pages/About.tsx`                                                                                           |

---

## Feature guide: how everything works

This is the user's tour of every feature. The technical details are in [Architecture](#architecture).

### Your data, in one sentence

Everything you save (shows, progress, scores, notes, episode history, seals, franchises, collections) lives **only on the device you use**: your browser's storage, or the Android app's own storage. There's no account. Use **Backup** to keep a copy or move to another device.

### Home 家

- **Hero**: the season's three most popular shows behind two **shoji doors** that slide open, a slowly turning **family crest**, a faint 侍 outline, and **seasonal particles** (sakura in spring, fireflies in summer, maple leaves in autumn, snow in winter).
  - **Search box**: jumps to Browse.
  - **おまかせ Surprise me**: opens a random popular anime.
  - **Draw a fortune**: the omikuji, see below.
  - **Shelf counts**: your watching, completed and planned totals.
- **Bushidō band**: the eight samurai virtues scroll past. Hover to pause.
- **Continue watching**: the shows you're watching, most recent first, each with a ± episode stepper.
- **This week on your shelf**: episodes of your watching or planned shows airing in the next 7 days, with day, time and countdown. Tap for the anime; "Full schedule" opens the Schedule filtered to your shows.
- **Up next in your franchises**: for every franchise you've started, the next season or movie you haven't begun ("Up next: Season 3"), with franchise progress.
- **For you**: personal recommendations (see Recommendations). Each card says _why_, for example "Because you liked Frieren" or "Your kind of psychological". **✕ Not interested** removes it and teaches the app, with Undo.
- **This season / Trending / Coming soon / Classics**: trending is ranked with kanji numerals (一, 二, 三…) and has next-episode countdowns. On phones these sections are **swipeable rails**.

### Browse 探す

- **Search** by title (as you type). Your searches are remembered as **recent searches**.
- **Filters**: type (TV, Movie, OVA, ONA, Special), status (airing, finished, upcoming), **season + year** (explore any past season, e.g. Spring 2019), genre chips, and sort (popular, trending, highest rated, newest, A→Z).
- **Hide my shelf**: hides shows you already have.
- Filters live in the URL, so you can bookmark or share a search.

### Anime page

- **Header**: Japanese and English titles, format, episodes, length, season, status, community score, rank, popularity, members and favourites. If it's airing, a live **next-episode countdown**.
- **系譜 Franchise strip**: every season and movie of the series in watch order, with your status on each (完了, 5/12…), the one you're on highlighted, overall progress, and **Continue / Up next**. "All N" opens the franchise page.
- **Story, genres, themes, studio, source, air dates.**
- **Where to watch**: official streaming links from AniList.
- **Trailer** (YouTube, privacy-enhanced) and **characters** with their Japanese voice actors.
- **Fans also watch**: AniList community recommendations, re-ranked for your taste.
- **Same themes**: other highly rated anime with this show's genres and themes. Neither row repeats this show's own franchise.
- **Your shelf panel**: status, episode stepper and progress bar, **score 1–10** (with words: "Great", "Masterpiece"…), **favourite ♥**, **collections**, **notes**, remove (with Undo). Finishing a show plays the red **完 stamp**.
- **On phones**: a poster-beside-title header, a colour wash from the poster, and a **sticky bar** above the tabs with your status (a sheet slides up to change it) and the episode stepper, always within reach.

### Franchises 系譜

Seasons, movies, OVAs, spin-offs and recaps of one series are grouped automatically from AniList's links. One page shows the whole franchise.

- **Sections**: Main story (the TV seasons in order), Movies, OVAs and specials, Spin-offs, Recaps (optional, safe to skip).
- **Grouped / Watch order**: switch between sections and a single release-order list.
- **Progress**: a ring with story entries done and episodes watched across the main story and movies, plus a big **Continue** or **Up next** card. If you're mid-season it says "Continue · ep 6/12"; otherwise it's the next main-story season after the last one you finished.
- **Per season**: status, ± stepper and progress for each entry. Your progress is stored per anime, so moving between seasons never loses anything.
- **Plan N more**: adds every unstarted story entry to Plan to watch in one tap.
- **Fix the grouping** when AniList's links are incomplete:
  - **✕ on a row** removes an entry that doesn't belong (with Undo; "Put back" at the bottom).
  - **Add entry** searches AniList and adds any anime (for example, joining Fullmetal Alchemist 2003 and Brotherhood).
  - **✎ Rename** the franchise.
  - Your edits survive the automatic weekly refresh. **Refresh** rebuilds it now.

### Library 本棚

- **Tabs**: All, Watching, Planned, Completed, On hold, Dropped, Favourites and **New episodes** (shows with aired episodes you haven't logged), with counts.
- **Collections chips**: tap one to show just that list; rename or delete it there (delete has Undo).
- **Filter** by title and **sort** by recently updated, recently added, title, your score or progress.
- **Three views**:
  - **Grid**: posters with status, score, favourite, new-episode badge and progress.
  - **List**: rows with ± steppers.
  - **系 Franchise view**: seasons of the same series folded into one card, with stacked posters, progress ring and Up next. **Organize my shelf** groups everything you've saved.
- **Buttons**: 籤 Omikuji, 番 Tier list, **Import** (from AniList or MyAnimeList), Add anime.
- **Backup reminder**: if you have 3+ shows and no backup in 14 days, a banner offers one tap to back up (snooze for 3 days with ✕).

### Collections 集

Your own named lists ("Comfort shows", "Watch with friends"). Create one from an anime page (Collections → **New collection**, pick a name and a kanji seal). Tap a chip to add or remove that show. Adding a show that isn't on your shelf puts it in Plan to watch first. Browse your collections from the chips at the top of the Library.

### Schedule 放送

The current week (Mon–Sun) as a timeline in **your local time**, grouped by airing time, with aired / upcoming markers, episode numbers and your status on each show. **Only shows on my shelf** filters it to what you follow.

### New episodes and alerts 新 / 通知

- Kiroku refreshes airing info for your watching and planned shows when the app opens (at most every 30 minutes), even if you don't open them.
- **新 +2 badges** on cards, a red count on the Library tab and a dot on the mobile tab bar show aired episodes you haven't logged.
- **Phone alerts (Android app)**: turn on **New-episode alerts** in the moon/sun menu. You get a notification when each new episode of a show you're watching airs (scheduled up to 7 days ahead), and tapping it opens the anime.

### Journal 日誌

- **Stats** that count up: titles, episodes watched, time spent, mean score.
- **墨 Ink calendar**: six months of watching, each day darker the more episodes you logged. **炎 Streak**: current and best days in a row.
- **By status**, **top genres**, **score distribution**, and the **activity log** (added, status changes, progress, ratings, favourites).
- Shortcuts to the **Seal book**, **Tier list**, **Year in review** and **Backup and restore**.

### Seal book 御朱印帳

Like temple seals collected by pilgrims in Japan, 21 achievements are stamped into your book with an animation the moment you earn them:

| Seal | Name              | How to earn                               |
| ---- | ----------------- | ----------------------------------------- |
| 初   | First step        | Add your first anime                      |
| 完   | The end           | Finish your first show                    |
| 十   | Ten tales told    | Finish 10 shows                           |
| 達   | Master of tales   | Finish 50 shows                           |
| 百   | Hundred episodes  | Watch 100 episodes                        |
| 千   | Thousand episodes | Watch 1,000 episodes                      |
| 日   | A full day        | Spend 24 hours watching                   |
| 連   | Seven-day path    | Watch something 7 days in a row           |
| 道   | The way           | Keep a 30-day streak                      |
| 夜   | Night owl         | Log an episode between midnight and 4am   |
| 評   | Critic            | Rate 25 shows                             |
| 極   | Masterpiece       | Give something a perfect 10               |
| 愛   | Devoted           | Mark 10 favourites                        |
| 筆   | Brush in hand     | Write notes on 5 shows                    |
| 旅   | Wanderer          | Collect 12 different genres               |
| 季   | In season         | Watch 5 shows from the current season     |
| 古   | Old soul          | Finish a show from before 2000            |
| 長   | Long road         | Finish a show with 100+ episodes          |
| 運   | Fortune seeker    | Draw an omikuji                           |
| 裁   | The judge         | Place 10 shows on your tier list          |
| 移   | New home          | Import a list from MyAnimeList or AniList |

### Omikuji 御神籤

Can't decide what to watch? Shake the fortune box: a stick pops out, a paper slip unfolds with your fortune (大吉 Great blessing … 凶 Curse) and picks a show from your **Plan to watch** list (or your unfinished shows if that's empty). Tap **Watch it** or **Draw again**.

### Tier list 番付

Rank everything you've watched from **S 神** to **D 凡**. Tap a poster, then tap a row (or drag on a computer). Tap a ranked poster to move it, or drop it back into Unranked. **Save image** exports the board as a PNG to share.

### Year in review 年鑑

A keepsake card for any year: episodes, hours, shows finished, seals earned, your **show of the year** (highest-rated show you finished), top 3 genres, and a month-by-month bar chart with your busiest month. **Save image** exports it as a PNG. Pick other years from the dropdown.

### Recommendations おすすめ

Kiroku learns your taste from what you do. Finished and high-rated shows count most, favourites add more, dropped shows and **Not interested** count against their genres. It updates instantly and gets sharper the more you track. It never recommends shows already on your shelf, dismissed ones, or later seasons of franchises you've started (those appear in **Up next**).

### Search and quick jump ⌘K

- **Computer**: press <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + <kbd>K</kbd> anywhere, or <kbd>/</kbd> to focus the header search.
- **Phone**: tap 🔍 in the header for a full-screen search.
- **Inside it**: recent searches, genre shortcuts, every page, matches on your shelf and AniList results, plus "See all results". Use the arrow keys and Enter on a computer.

### Import from MyAnimeList or AniList 移

Library → **Import**.

- **AniList**: type your username (the profile must be public).
- **MyAnimeList**: Profile → Settings → Export, download the anime list, unzip it, choose the `.xml`.

Statuses, progress and scores come with your shows. Shows already on your shelf are never overwritten.

### Backup and restore 保存

Open it from the moon/sun menu → **Backup and restore**, from the Journal, or by searching "backup".

- **Save a backup**: one file with everything. In a browser it downloads; in the Android app the share menu opens, so choose **Google Drive** (Personal/Kiroku/Backups) or Files.
- **Restore**: choose a backup file and Kiroku shows what's inside (shows, how many are new here, episodes, seals, collections) before you confirm. Restoring **adds and updates; it never deletes**. Older backup versions work too.
- **Reminder**: the page shows when you last backed up, and the Library nudges you after 14 days.
- **Erase this notebook**: wipes the device after you type `erase` to confirm.
- **Moving to a new phone**: save a backup on the old one, install the APK on the new one, then Restore.

### Settings and themes 設定

Open it from the moon/sun menu → **All settings**, or by searching "settings".

- **Theme**: six palettes, each designed with a light and a dark side. Tap a card (it's a live preview) and the new look spreads across the app from your finger.

  | Theme              | Light                                                                   | Dark                              | Particles         |
  | ------------------ | ----------------------------------------------------------------------- | --------------------------------- | ----------------- |
  | 和紙 **Washi**     | Warm paper, sumi ink, vermilion                                         | Black paper, red ink              | Follow the season |
  | 桜 **Sakura**      | Blossom pink on rose paper                                              | Plum night                        | Sakura petals     |
  | 抹茶 **Matcha**    | Tea green and bamboo                                                    | Deep forest                       | Fireflies         |
  | 藍染 **Aizome**    | Indigo dye                                                              | Night sky with a gold moon accent | Gold fireflies    |
  | 狐火 **Kitsunebi** | Amber lanterns                                                          | Fox fire on dark wood             | Maple leaves      |
  | 雪 **Yuki**        | Fresh snow, ice blue                                                    | Winter night                      | Snow              |
  | 季節 **Seasonal**  | Sakura in spring, Matcha in summer, Kitsunebi in autumn, Yuki in winter |                                   |                   |

- **Light or dark**: Light 昼, Dark 夜 or Auto 自動 (follows your device).
- **Motion**: **Full 動** (katana page cuts, particles, shoji doors, tilting posters, every flourish) or **Calm 静** (quiet fades only; feedback such as stamps and progress stays). Your device's "reduce motion" setting is always respected too.
- **Particles** on the home page, on or off.
- **Notifications** (Android app): new-episode alerts.
- **Your data**: shortcuts to Backup and to Import.
- **About**: the app version, credits and privacy.

### The shrine 社: Mamori, Kitsu and Pon

Three original Kiroku characters live on a small shrine stage on the Home page (and Mamori's wheel sits in the Journal header):

- **守 Mamori, the guardian**: a masked shrine keeper with a ringed staff, standing before a halo of eight bushidō seals (義 勇 仁 礼 誠 名 忠 克). **Every episode you log turns the wheel one notch** and lights a seal; at 8 episodes it completes a full turn, flashes, and Mamori salutes. His aura is bright when you've watched today, dims when your streak is about to break, and fades at night.
- **狐 Kitsu, the fox**, keeps a paper lantern lit, peeks up when a new episode of your show has aired, and hops when you finish a show.
- **狸 Pon, the tanuki**, guards the sake (mostly from himself), naps in the early afternoon, and drops a fortune slip whenever you draw an omikuji.
- **Moods**: everyone sleeps from midnight to 6am (with drifting Zzz). Speech bubbles explain what's happening ("新! A new episode of … is out", "The flame dims. One episode keeps your 4-day streak"). **Tap a character** to poke it and hear something new.
- **Dressed for the theme**: a knitted cap in Yuki, a maple leaf in Kitsunebi, a petal in Sakura, a tea leaf in Matcha, a gold moon in Aizome, a red cord knot in Washi.
- Animations stop under **Calm** motion and the device's reduce-motion setting; the characters stay.

### Tonight 今夜

"What to watch tonight?" from the home page, or **今夜 Tonight** on the Library. Choose **how much time you have** (20 minutes, about an hour, movie night) and a **mood** (Laugh 笑, Thrill 燃, Feel 泣, Unwind 癒, Think 謎, or Surprise me). You get three picks with a reason:

- **From your shelf first**: the show you're watching ("2 episodes fit · you're on ep 5 · 新 3 new"), then your plans. Movie night also suggests binging the show you're on.
- **Then from AniList**: highly rated, finished anime in that mood and format (movies for movie night), ranked by your taste.

### Display menu (moon/sun button)

A quick menu: **Mode** (Light / Dark / Auto), a row of **theme swatches** (tap to switch), **All settings**, and **Backup and restore**.

### Motion and feel

Pages change with a 居合 **katana-slash** wipe, posters **morph** into the anime page, sections fade in as you scroll, posters tilt and gleam on hover, and taps give a short **vibration** in the Android app. Every press on a button leaves a small **ink ripple**, and the home hero has two slowly drifting glows in the theme's colour. Everything respects your device's **Reduce motion** setting and the app's **Calm** motion setting.

### About 紹介

Credits (AniList data, fonts), a disclaimer (not affiliated with AniList, MyAnimeList or any studio), privacy (no account, no tracking, data stays on your device) and the MIT license.

---

## Quick start

Requirements: **Node.js 20+** (developed on Node 25) and npm.

```bash
npm install
npm run dev          # http://localhost:5173
```

Everything you save goes into the browser's IndexedDB under that origin. A different port or domain starts with an empty library, so use Export/Import to move data between them.

---

## Version control

The project is a local **git** repository (branch `main`, no remote yet, so nothing is pushed). The author is set for this repo only (`git config user.email`). `.gitattributes` keeps LF line endings (needed for `android/gradlew`). Ignored: `node_modules`, `dist`, `releases/` (APK copies), Android build output and `local.properties`.

```bash
git status
git add -A
git commit -m "Describe the change"
```

To publish later, create an empty repository on GitHub, then `git remote add origin <url>` and `git push -u origin main`.

## Scripts

| Script                 | What it does                                                   |
| ---------------------- | -------------------------------------------------------------- |
| `npm run dev`          | Vite dev server with hot reload                                |
| `npm run build`        | Type-check (`tsc -b`) and build the site to `dist/`            |
| `npm run preview`      | Serve the built `dist/` locally                                |
| `npm run lint`         | ESLint                                                         |
| `npm run format`       | Prettier: formats everything and sorts Tailwind classes        |
| `npm run format:check` | Prettier, check only                                           |
| `npm run check`        | **Run before committing:** types, lint and formatting together |
| `npm run android:sync` | Build the site and copy it into `android/`                     |
| `npm run android:open` | Open the Android project in Android Studio                     |
| `npm run android:apk`  | Build the site, sync it and build a **debug APK**              |
| `npm run release`      | **Signed release APK** in one command (see Android → Release)  |

---

## Tech stack

| Concern        | Choice                                                                                         |
| -------------- | ---------------------------------------------------------------------------------------------- |
| UI             | React 18 and TypeScript (strict)                                                               |
| Build          | Vite 5                                                                                         |
| Styling        | Tailwind CSS v4. Design tokens are in `src/index.css` (`@theme`)                               |
| Routing        | React Router 7 **data router** (`createBrowserRouter`), needed for view transitions            |
| Local database | Dexie 4 over IndexedDB, with `dexie-react-hooks` for live queries                              |
| Data source    | [AniList GraphQL API](https://docs.anilist.co): free, no key, about 90 requests per minute     |
| Image export   | `html-to-image`                                                                                |
| Android        | Capacitor 8 (`@capacitor/android`), plus the Filesystem, Share and Local Notifications plugins |
| Quality        | ESLint 9, Prettier 3 with `prettier-plugin-tailwindcss`                                        |

There's no backend. The only network calls go to AniList (data and images), YouTube (trailer embeds) and Google Fonts.

---

## Project structure

```
anime-tracker/
├─ index.html              App shell. An inline script applies the saved theme before first paint
├─ public/                 favicon.svg, _redirects (Netlify / Cloudflare SPA fallback)
├─ assets/                 Source images for the Android icons and splash screens
├─ android/                Generated Capacitor Android project (Gradle). The icon and notification drawables live here
├─ capacitor.config.ts     App id, name, web dir
├─ vercel.json             SPA rewrite for Vercel
├─ src/
│  ├─ main.tsx             React entry
│  ├─ App.tsx              Providers and router (all routes are listed here)
│  ├─ index.css            Design tokens, dark theme, keyframes, component classes
│  ├─ api/
│  │  ├─ anilist.ts        GraphQL client: queue, retry, dedupe, cache
│  │  └─ queries.ts        Every GraphQL document, its raw types and the adapters (toAnime, toDetail…)
│  ├─ db/
│  │  ├─ db.ts             Dexie schema and row types (LibraryEntry, Watch, Stamp, Meta…)
│  │  └─ library.ts        All writes: add, status, progress, score, tier, meta, backup…
│  ├─ context/
│  │  ├─ library.tsx       Live library list and map for the whole app
│  │  ├─ prefs.tsx         Theme, particles, alerts. Theme switch animation
│  │  └─ toast.tsx         Toasts with an optional Undo action
│  ├─ hooks/               useAniList, useAiringSync, useCountUp, useTilt, useDismiss, useDebounce
│  ├─ lib/
│  │  ├─ airing.ts         AniList airing refresh and phone notifications
│  │  ├─ importers.ts      MyAnimeList XML and AniList username importers
│  │  ├─ stats.ts          Day counts, streaks, unwatched episodes, computeStats()
│  │  ├─ stamps.ts         Seal definitions (add new achievements here)
│  │  ├─ saveFile.ts       Save or share text and PNGs (browser download or Android share sheet)
│  │  ├─ format.ts         Titles, numbers, seasons, countdowns, kanji numerals
│  │  ├─ status.ts         Watch statuses and their labels and colours
│  │  └─ motion.ts         prefersReducedMotion()
│  ├─ components/          UI pieces (see Architecture)
│  ├─ pages/               One file per route
│  └─ types/anime.ts       App-level Anime and AnimeDetail types
└─ README.md
```

---

## Architecture

### Data flow

```
AniList GraphQL ──► api/anilist.ts (cache) ──► api/queries.ts adapters ──► pages/components
                                                                            │
                         user actions ──► db/library.ts ──► IndexedDB (Dexie)
                                                                            │
          context/library.tsx (useLiveQuery) ◄────────────────────────────────┘
                     │
                     ├─► every page re-renders automatically
                     ├─► StampWatcher awards seals
                     └─► useAiringSync refreshes airing info and notifications
```

Remote data (AniList) and your data (Dexie) are kept apart. The app never writes AniList data into the database except a small cached copy of each saved show: title, image, episodes and airing info.

### AniList API client

`src/api/anilist.ts` exports `gql<T>(query, variables, { fresh })`. It:

- **Queues** requests 350 ms apart, to stay under AniList's rate limit.
- **Retries** on 429 and 5xx responses, using `Retry-After` when it's sent, and on network errors (up to 3 times).
- **Dedupes** identical requests that are in flight at the same time.
- **Caches** results in memory and in `sessionStorage` (prefix `al:`) for 15 minutes. Pass `{ fresh: true }` to skip the cache.
- **Removes `null` variables** before sending, because AniList returns a 500 error on explicit nulls.

React code uses `useAniList(query | null, vars)` (`hooks/useAniList.ts`), which returns `{ data, stale, loading, error, retry }`. Passing `null` as the query skips the request.

All GraphQL lives in `src/api/queries.ts`: the `CARD` fragment, the queries (`HOME`, `SEARCH`, `DETAIL`, `SCHEDULE`, `AIRING`, `BY_MAL`, `USER_LIST`, `FOR_YOU`…), the raw response types, and the adapters (`toAnime`, `toAnimeList`, `toDetail`, `toSlots`). Adult titles are filtered out in `toAnimeList`.

### Local database (Dexie)

The database is named `kiroku-library` and defined in `src/db/db.ts`.

| Table                | Key / indexes                                                | Row            | Purpose                                                                                                                                            |
| -------------------- | ------------------------------------------------------------ | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| `library`            | `id` (AniList id), `status`, `updatedAt`, `addedAt`, `title` | `LibraryEntry` | Your shelf: status, progress, score, notes, favourite, tier, dates, plus cached `nextAiring` / `airingStatus` / `season`                           |
| `activity`           | `++id`, `at`, `animeId`                                      | `Activity`     | Journal activity log. Progress changes within 10 minutes are merged into one entry                                                                 |
| `watches` _(v2)_     | `++id`, `at`, `animeId`, `[animeId+episode]`                 | `Watch`        | One row per episode you logged. Drives the heatmap, streaks, the night-owl seal and the year review                                                |
| `stamps` _(v2)_      | `id`                                                         | `Stamp`        | Seals earned, with the date                                                                                                                        |
| `meta` _(v2)_        | `key`                                                        | `Meta`         | Small key/value store: `omikujiDraws`, `imported`, `stampsInit`, `dismissed` (JSON)                                                                |
| `franchises` _(v3)_  | `id` (root anime), `*memberIds`, `*allIds`, `builtAt`        | `Franchise`    | Grouped seasons/movies with member snapshots (title, format, episodes, start date, kind) and your edits (`customName`, `excluded`, manual members) |
| `collections` _(v3)_ | `++id`, `name`, `updatedAt`                                  | `Collection`   | Your custom lists                                                                                                                                  |

**Schema changes:** add a new `this.version(n).stores({...})` block in `db.ts` and never edit an old version. Fields that aren't indexed can be added to a row type without a version bump; mark them optional (`?`) because old rows won't have them.

### Library actions

All writes go through `src/db/library.ts`. Components never write to Dexie directly.

- `addToLibrary(anime, status)` and `entryFromAnime(anime, status)`
- `setStatus`. Setting **completed** fills progress to the episode count.
- `stepProgress(id, ±1)` runs `setProgress` in a transaction, so fast clicks are never lost. `setProgress`:
  - moves a show from **planned** to **watching**, and marks it **completed** at the last episode
  - adds `watches` rows going up (only for jumps of 5 episodes or fewer, so catch-up jumps don't flood the heatmap) and removes them going down
- `setScore`, `setNotes`, `toggleFavorite`, `setTier`, `setEpisodeNote`
- `removeFromLibrary` returns the removed entry so the toast's **Undo** can call `restoreEntry`.
- `addEntries(entries)` adds in bulk and skips shows you already have. Used by import.
- `getMeta`, `setMeta`, `bumpMeta`
- `exportBackup`, `importBackup`, `clearAll`

### Seals (achievements)

- **Definitions:** `src/lib/stamps.ts`. Each `StampDef` has `id`, `kanji`, `reading`, `title`, `hint`, `color` and `earned(stats)`.
- **Stats:** `computeStats()` in `src/lib/stats.ts` builds one `LibraryStats` object: totals, episodes, minutes, genres, streaks, night watches, omikuji draws, tier count and so on.
- **Awarding:** `components/StampWatcher.tsx`, mounted once in `Layout`. When any table changes, it re-reads everything **inside one transaction** (so it never acts on stale data, for example right after "Clear everything"), awards newly earned seals, and queues the full-screen stamp moment. On the very first run, seals you already qualify for are awarded silently, using the `stampsInit` meta flag.
- **Visual:** `components/Seal.tsx`. The book page is `pages/Stamps.tsx`.

To add a seal, add an entry to `STAMPS`. If it needs a new number, add it to `LibraryStats` and `computeStats`. Existing users earn it automatically on their next visit.

### Airing sync, badges and notifications

- `lib/airing.ts` → `syncAiring(force?)` asks AniList (`AIRING_QUERY`, 50 ids per request) for fresh `nextAiringEpisode`, `episodes` and `status` for every **watching or planned** show that isn't finished. It's throttled to once every 30 minutes (localStorage key `kiroku:airingSyncedAt`).
- `hooks/useAiringSync.ts` runs it when the app opens and whenever it returns to the foreground. If alerts are on, it then calls `scheduleAlerts(list)`.
- `lib/stats.ts` → `unwatchedCount(entry)` returns the latest aired episode minus your progress. This drives `NewBadge` (`components/LibraryControls.tsx`), the Library "New episodes" tab and the header count.
- **Notifications (Android only):** `scheduleAlerts` cancels all pending alerts and schedules one per upcoming episode of each **watching** show over the next 7 days. The id is stable per show and episode. The small status-bar icon is `android/app/src/main/res/drawable/ic_stat_kiroku.xml`. Tapping a notification opens that anime's page (`onAlertTap`). The toggle is in the header **Display** menu, and only appears inside the app.

### Import

`lib/importers.ts`:

- **AniList:** `importAniListUser(name)` reads a **public** profile's `MediaListCollection`. Statuses are mapped CURRENT/REPEATING → watching, PLANNING → planned, PAUSED → on hold.
- **MyAnimeList:** `importMalXml(xml)` parses the official export (`<myanimelist><anime>…`), then looks up the AniList entries with `idMal_in`, 50 at a time.

Both return `{ entries, missed }`. `ImportDialog` saves them with `addEntries`, which never overwrites shows you already have, and sets the `imported` meta flag.

### Backups and image export

- **Backup format** (`db/library.ts`): `{ app: "kiroku", version: 3, exportedAt, library, activity, watches, stamps, meta, franchises, collections }`. Version 1 and 2 backups still import. Importing upserts the library, appends activity, replaces the episode log for the imported titles, and merges seals and meta.
- **Saving files** (`lib/saveFile.ts`):
  - `saveTextFile(name, text)`: the browser downloads it; on Android it's written to the cache folder and the **share sheet** opens, so you can save it to Files or Drive or email it.
  - `saveNodeAsImage(node, name)`: renders a DOM node to a 2× PNG with `html-to-image` (`skipFonts: true`, because embedding the Japanese web fonts adds about 20 MB, so the device's own serif font is used), then downloads or shares it.
  - `exportableSrc(url)`: posters in exportable nodes need `crossOrigin="anonymous"` **and** a distinct URL, otherwise a copy the browser cached without CORS headers taints the canvas.

### Backup page

`pages/Backup.tsx`: `exportBackup()` → `saveTextFile()` (download in the browser, share sheet on Android) and `markBackedUp()` (time stored in localStorage `kiroku:lastBackupAt`, so restoring an old file can't rewind it). Restore reads the file with `inspectBackup()` for the preview, then `importBackup()`. Erase uses `clearAll()` behind a typed confirmation. `components/BackupNudge.tsx` shows on the Library when there are 3+ shows and no backup in `BACKUP_REMINDER_DAYS` (14). It can be snoozed for 3 days (`kiroku:backupSnooze`).

### Franchises (grouping seasons, movies and specials)

AniList links every anime to its relatives (`SEQUEL`, `PREQUEL`, `PARENT`, `SIDE_STORY`, `ALTERNATIVE`, `SUMMARY`, `SPIN_OFF`, `OTHER`, `CHARACTER`…). `lib/franchise.ts` turns that into one group:

1. **Crawl** (`crawl`): breadth-first from any entry using `FRANCHISE_QUERY` (50 ids per request, so a franchise costs about 3–8 requests). Story relations (`SEQUEL`, `PREQUEL`, `PARENT`, `SIDE_STORY`, `ALTERNATIVE`, `SUMMARY`, `COMPILATION`, `CONTAINS`) are followed. `SPIN_OFF` and `OTHER` are included but **not** expanded (that keeps huge universes like Gundam bounded). `CHARACTER` crossovers and manga links are ignored. Caps: 80 members, depth 8.
2. **Root** (`pickRoot`): the most popular TV/ONA series, then the earliest series on its `SEQUEL`/`PREQUEL` chain. That gives a stable id (Attack on Titan → Season 1, Naruto → Naruto 2002) whichever entry you start from.
3. **Classify** (`classify`): the _main story_ is everything reachable from the root through `SEQUEL`/`PREQUEL`/`PARENT` only. Every other entry keeps its strongest incoming link, so the result doesn't depend on crawl order. Kinds are `main`, `movie`, `extra` (OVA/special), `spinoff` and `recap`. Movies that are an `ALTERNATIVE` of a main season are retellings, so they're recaps.
4. **Store** in the `franchises` table, merging with any stored record that shares a member, so **your rename, detached and manually added entries survive rebuilds**. Records refresh in the background after 7 days (`FRANCHISE_TTL_MS`).

Your progress isn't stored on the franchise: it's computed from the normal library entries (`franchiseProgress`). So nothing is duplicated and nothing is lost when you move between seasons. "Story" progress counts the main series and movies (a movie counts as one episode). _Next_ is the entry in progress, otherwise the next main-story series after the last one you finished, then movies.

Manual fixes, for when AniList's links are incomplete (for example FMA 2003 ↔ Brotherhood): **Add entry** (`addMember`, which removes it from any other franchise), **✕** on a row (`detachMember`, with Undo), and **Rename**. In the UI, `useFranchise(animeId)` builds on demand and reads live from Dexie, and the Library's 系 view has **Organize my shelf** to build groups for every saved show.

### Recommendations and taste profile

- `lib/taste.ts` → `buildTaste(list, dismissed)` gives every saved show a vote for its genres (and theme tags, saved from the detail page): **completed 1, watching 0.8, on hold 0.35, planned 0.25, dropped −0.7**, plus `(score − 6) / 4`, plus 0.8 for favourites. "Not interested" subtracts 0.3 from that show's genres. It's recomputed live on every change, so it sharpens as you track more.
- `rankScore` = 55% taste fit + 30% community score + 25% fan-link strength.
- **Home "For you"**: AniList recommendations from your top-rated / favourite / finished shows, plus `DISCOVER_QUERY` (score > 68, popularity > 8000) in your top 3 genres and top 2 themes. Shows you already have, dismissed ones, and **every member of franchises you've started** are excluded (sequels belong in "Up next").
- **Anime page**: "Fans also watch" (AniList community picks, re-ranked by your taste) and "Same themes" (discover query with this show's genres you like most plus its top 2 themes), both excluding its own franchise.
- "Not interested" is stored in `meta.dismissed` (most recent 300), so it's included in backups.

### Shrine mascots

- `components/mascots/Characters.tsx`: the three characters as SVG (`Mamori`, `Kitsu`, `Pon`) plus `Accessory` (theme items). Character colours are fixed; accessories follow the active palette. Parts are tagged `data-part="body|eyes|tail|head|wheel|tile|staff|bottle|lantern-glow|aura|zzz|slip"`.
- `styles/mascots.css`: idle loops (breathe, blink, tail wag, lantern flicker, aura) and one-shot reactions toggled by classes on the root: `is-sleeping`, `is-cheering`, `is-saluting`, `is-turned`, `is-peeking`, `is-fortune`, `is-poked`. All stop under `[data-motion="calm"]`.
- `components/mascots/Shrine.tsx`: the wheel angle is `−episodesLogged × 45°` (`WHEEL_SIZE` = 8, from the `watches` table); tiles counter-rotate to stay upright. Reactions fire on live changes only (completed count up → cheer; full turns up → turn; `kiroku:omikuji` window event → fortune). `compact` renders Mamori alone for the Journal.

### Collections

`collections` table: `{ id, name, kanji, animeIds, createdAt, updatedAt }`. Adding a show that isn't on your shelf yet plans it first (`toggleInCollection`). Delete has Undo. Backups merge collections by name, so restoring twice doesn't duplicate them.

### Preferences and theming

- **Palettes**: colour values live in `src/styles/palettes.css`. Every palette is a block `[data-palette="id"] { … }` plus a dark block `[data-theme="dark"][data-palette="id"], [data-theme="dark"] [data-palette="id"] { … }`. A palette only redefines the paper/ink tokens (`washi`, `kinu`, `paper`, `line`, `sumi`, `sumi-2`, `mute`), the accent (`shu`, `shu-soft`), the particle colour (`sakura`) and `--palette-glow`. Status colours (ai, matcha, kincha, nezumi) never change, so meaning stays the same. Because the selectors aren't tied to `:root`, any element can show another palette: the Settings previews are just `<div data-palette="sakura">`.
- **Metadata** (name, kanji, mood, particles, seasonal mapping) is in `lib/palettes.ts` (`PALETTES`, `resolvePalette`, `particlesFor`).
- **Adding a theme**: add both CSS blocks to `palettes.css`, add an entry to `PALETTES`, add its id to `PaletteId`, and, if it should be seasonal, update `BY_SEASON` and the month list in `index.html`.
- **Motion**: `data-motion="calm"` on `<html>` hides `.calm-hide` elements (particles, shoji doors, hero glows), stops `.marquee-track`, removes `.tilt`/`.gleam`, makes page changes a quick fade, and makes `KatanaSlash` / `useTilt` bail out.
- **Ripple**: `hooks/useRipple.ts` is one global `pointerdown` listener that adds a `.ripple` span to any `.btn` or `[data-ripple]` element (which must be `relative overflow-hidden`).

- `context/prefs.tsx` stores `{ theme, palette, motion, petals, alerts }` in localStorage under `kiroku:prefs` and writes `data-theme`, `data-palette` and `data-motion` on `<html>`. `petals` controls all the seasonal particles; the name is kept so older saves still load.
- `index.html` has a tiny inline script that applies theme, palette (including Seasonal) and motion **before first paint**, to avoid a flash. Keep it in sync with `prefs.tsx` and `lib/palettes.ts`.
- Dark mode works by redefining the colour tokens under `:root[data-theme="dark"]` in `index.css`, so every Tailwind class adapts automatically. `dark:` variants work too, through `@custom-variant`.
- **Theme switch animation:** `spread()` in `prefs.tsx` uses the View Transitions API with a `clip-path` circle that grows from the tap point, for both mode and palette changes. `html.theme-switch` turns off the page-cut animation for that transition.
- On Android, the status bar icon style follows the theme (`SystemBars.setStyle`).

### Routing and page transitions

- Routes are in `App.tsx` (`createBrowserRouter`): `/`, `/browse`, `/anime/:id`, `/schedule`, `/library`, `/journal`, `/stamps`, `/tiers`, `/review`, `/about` and `*` (404).
- Links that should animate pass `viewTransition` (`<Link viewTransition>` or `navigate(to, { viewTransition: true })`).
- **居合 Iai cut:** `::view-transition-new(root)` is revealed with a slanted `clip-path` wipe (`iai-in` in `index.css`). `components/KatanaSlash.tsx` draws a glowing blade along the same diagonal. It has its own `view-transition-name: katana` so it sits above the page snapshots. It only triggers when the **path** changes, not on filter or query changes.
- **Poster morph:** `AnimeCard` sets `view-transition-name: poster` on the clicked card while navigating (`useViewTransitionState`). The detail page's poster always has that name. While details load, `AnimeDetail` renders a `Preview` with the poster from router state, so the morph has something to land on.
- `ScrollRestoration` in `Layout` handles scroll position.

---

## Mobile experience

The phone layout (below `md`, 768px) is designed as an app, not a squeezed website:

- **Floating tab bar** (`Layout.tsx`): rounded, blurred, with an ink pill that slides to the active tab. It and the header **hide while you scroll down** and come back on scroll up (`hooks/useScrollHide.ts`).
- **Search sheet**: the header search button opens the command palette full screen (`openSearch()` in `lib/recent.ts`), with recent searches, genre chips, your shelf, AniList results and "See all results".
- **Anime page**: poster-beside-title hero, colour wash from the poster, and a **sticky action bar** (`components/MobileActionBar.tsx`) with status (bottom sheet) and the episode stepper always in reach. The full shelf panel moves to the end of the page.
- **Rails**: Home sections, recommendations and the franchise strip are swipeable snap-scroll rails on phones and grids on wider screens (`RailGrid`, `Rail`), with a single DOM, so images load once.
- **Bottom sheets**: `<Modal sheet>` slides up from the bottom on phones.
- **Touch feedback**: `active:scale` on cards and buttons, plus a short vibration (`lib/haptics.ts`, `navigator.vibrate`, so no plugin) on taps, episode steps and status changes in the Android app.
- **Images**: `PosterImage` uses `srcset` (AniList `large` ≈ 230px for phones, `extraLarge` for wide screens), `decoding="async"`, lazy loading, and fades in over the poster's own colour.

## Design system

All tokens are in `src/index.css`:

| Token                                        | Light                      | Dark      | Use                               |
| -------------------------------------------- | -------------------------- | --------- | --------------------------------- |
| `washi`                                      | `#f7f4ee`                  | `#14120f` | Page background                   |
| `kinu`                                       | `#fcfaf6`                  | `#1b1915` | Cards, inputs                     |
| `paper`                                      | `#efe9dd`                  | `#24211c` | Subtle fills, skeletons           |
| `line`                                       | `#e4ddcf`                  | `#322e27` | Borders                           |
| `sumi` / `sumi-2` / `mute`                   | ink shades                 | inverted  | Text: primary, secondary, muted   |
| `shu`                                        | `#c8442c`                  | `#e5604a` | Vermilion accent (hanko, CTAs)    |
| `ai`, `matcha`, `kincha`, `nezumi`, `sakura` | traditional colours        | adjusted  | Status colours, charts, particles |
| `ink` / `snow`                               | always dark / always light | same      | Text on photos or solid accents   |

- **Fonts:** Shippori Mincho (`font-serif`) for headings and kanji, and Zen Kaku Gothic New (`font-sans`) for UI text. Both come from Google Fonts and are licensed under the SIL OFL.
- **Component classes:** `.shell`, `.card`, `.chip`, `.btn` with `.btn-ink`, `.btn-shu`, `.btn-line` or `.btn-ghost`, `.field`, `.select`, `.eyebrow`, `.skeleton`, `.seigaiha`, `.shoji`, `.tate` (vertical text), `.reveal`, `.reveal-line`, `.line-mask`, `.tilt`, `.gleam`, `.safe-top`, `.safe-bottom`.
- **Ornaments** (`components/Ornaments.tsx`): `Kamon` (crest), `ShojiDoors`, `KatanaDivider` and `BushidoMarquee`. **Brand** (`components/Brand.tsx`): `Hanko`, `Enso`, `Loader` and `Stamp`.

---

## Animations

Every effect respects **prefers-reduced-motion**: a global rule in `index.css` shortens CSS animations, and JS effects check `lib/motion.ts`.

| Effect                                         | Where                            | How                                                            |
| ---------------------------------------------- | -------------------------------- | -------------------------------------------------------------- |
| Iai page cut and katana blade                  | Every page change                | View transition plus `KatanaSlash`                             |
| Poster → detail morph                          | Clicking a card                  | `view-transition-name: poster`                                 |
| Ink-spread theme switch                        | Display menu                     | View transition with a `clip-path` circle                      |
| Shoji doors, rising heading, crest, 侍 outline | Home hero                        | `ShojiDoors`, `.line-mask`, `Kamon`                            |
| Seasonal particles                             | Home hero                        | `components/Particles.tsx` (sakura, fireflies, momiji or snow) |
| Bushidō marquee, katana divider gleam          | Home                             | `Ornaments.tsx`                                                |
| Scroll reveal and brush underline              | Section headers                  | `.reveal`, `.reveal-line` (CSS `animation-timeline: view()`)   |
| Card tilt and blade gleam                      | Poster hover                     | `useTilt`, `.gleam`                                            |
| Seal stamp                                     | Earning a seal, finishing a show | `StampWatcher`, `Seal`, `Stamp`                                |
| Count-up numbers                               | Journal, year review             | `useCountUp`                                                   |
| Omikuji shake, stick and unfolding slip        | Omikuji                          | `shake`, `stick-out`, `unfold` keyframes                       |
| Ink heatmap fill, pulsing 新 badges            | Journal, cards                   | `InkHeatmap`, `NewBadge`                                       |

Keyframes that are used by name in inline styles must sit **outside** `@theme`. Tailwind only outputs keyframes inside `@theme` when an `--animate-*` token uses them.

---

## Android app (APK)

The site is wrapped as a native app with **Capacitor** (`capacitor.config.ts`: id `app.kiroku.notebook`, name `Kiroku`, web dir `dist`). Your data stays on the phone, inside the app's WebView storage. Searching and loading anime still need internet.

### Requirements (one time)

- **Android Studio**, which installs the Android SDK. Set `ANDROID_SDK_ROOT` (or `ANDROID_HOME`) to the SDK path, for example `%LOCALAPPDATA%\Android\Sdk`.
- **JDK 21** (`JAVA_HOME`).

### Build a debug APK

```bash
npm run android:apk
```

This runs `npm run build`, then `cap sync android` (copies `dist/` and the plugins), then `gradlew assembleDebug` in `android/`. The output is:

```
android/app/build/outputs/apk/debug/app-debug.apk
```

The first Gradle build downloads dependencies and takes a few minutes. Later builds take under a minute.

### Install on a phone

- Copy the APK over (USB, Drive or email), open it, and allow "install unknown apps" for the app you opened it from.
- Or, with USB debugging on, run `adb install -r android/app/build/outputs/apk/debug/app-debug.apk`.
- **Updating:** install the new APK _over_ the old one. Your data is kept. Uninstalling first deletes it, so Export a backup first if you need to.

### Uploading the APK to Google Drive

Drive layout: `Personal/Kiroku/APK` (APKs), `Personal/Kiroku/Backups`, `Personal/Kiroku/Source`, and `Clients/` for work. The simplest way: open the APK folder in Drive and drag `releases/kiroku-<version>-<date>-debug.apk` in, or install **Google Drive for desktop** and copy it into the synced folder.

How Claude uploads it (for future sessions): the Drive connector can only send small text files and can only see files it created itself, so it **can't** upload or verify a 5 MB APK. Instead, Claude in Chrome (your signed-in Chrome) opens the APK folder, adds a temporary file input, sends the APK in about 1.4 MB pieces (the extension's per-call limit), rebuilds the exact file in the page (checked against the SHA-256 of the local file), and drops it onto Drive's folder view. The upload is verified in the Drive web UI ("1 upload complete" and the file listed with its size).

### Release builds: `npm run release`

```bash
npm run release            # 1.3.0 → 1.3.1
npm run release -- minor   # 1.3.0 → 1.4.0
npm run release -- major   # 1.3.0 → 2.0.0
npm run release -- none    # rebuild the current version
```

`scripts/release.mjs` does the following:

1. Bumps the version in `package.json` and `android/app/build.gradle` (`versionName` plus `versionCode + 1`).
2. Runs `npm run check`.
3. Builds the site and runs `cap sync`.
4. Runs `gradlew assembleRelease`, signed with your release key.
5. Verifies the signature with `apksigner`.
6. Copies the result to `releases/kiroku-<version>-release.apk` and prints its SHA-256.

If the environment variable `KIROKU_DRIVE_DIR` points to a Google Drive for desktop folder (for example `G:\My Drive\Personal\Kiroku\APK`), the APK is copied there too.

**The signing key** (`android/keystore/kiroku-release.jks` + `android/keystore.properties`, which holds the password) is git-ignored on purpose. **Back up both files somewhere private** (for example an encrypted USB drive or a password manager's file vault). Every future update must be signed with the same key: if it's lost, the phone won't accept updates, and you'd have to uninstall, which wipes the app's data unless you have a backup.

**Moving from the debug app to the release app (once):** the release APK is signed with a different key than the old debug builds, so Android won't install it over them.

1. In the old app, go to **Backup → Save a backup** and save it to Drive.
2. Uninstall the old Kiroku.
3. Install `kiroku-<version>-release.apk`.
4. Go to **Backup → Restore**.

From then on, every release installs over the previous one and keeps your data.

### Release / signed APK by hand (optional, for the Play Store)

`npm run release` already produces a signed APK. For the Play Store you'd need an App Bundle: open the project with `npm run android:open`, then **Build → Generate Signed App Bundle** with the same keystore. **Keep the keystore safe**, because updates must be signed with the same key. Don't commit it.

### Native details

- **Icons and splash screens:** generated from `assets/` (`icon-only.png`, `icon-foreground.png`, `icon-background.png`, `splash.png`, `splash-dark.png`). To regenerate:
  ```bash
  npx capacitor-assets generate --android --iconBackgroundColor "#f7f4ee" --iconBackgroundColorDark "#14120f" --splashBackgroundColor "#f7f4ee" --splashBackgroundColorDark "#14120f"
  ```
- **Notification icon:** `android/app/src/main/res/drawable/ic_stat_kiroku.xml`, a vector that must be white on transparent.
- **Edge-to-edge:** `viewport-fit=cover` in `index.html`. Capacitor injects `--safe-area-inset-*`, which `.safe-top` and `.safe-bottom` use.
- **Permissions:** notifications (asked when you turn on alerts), exact alarms and boot-completed come from the Local Notifications plugin's manifest.
- After changing **native** config or adding a plugin, run `npm run android:sync`. After changing **web** code only, `npm run android:apk` is enough.

---

## Deploying the website

It's a static site. Vercel, Netlify and Cloudflare Pages all work with: build command `npm run build`, output folder `dist`. `vercel.json` and `public/_redirects` send every path to `index.html`, so a refresh on `/anime/123` works.

---

## Common edits

| I want to…                           | Edit                                                                                                                                   |
| ------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- |
| Change colours or fonts              | `src/index.css` (`@theme` and the `:root[data-theme="dark"]` block). Fonts are in `index.html`                                         |
| Add a page                           | Create `src/pages/X.tsx`, add a route in `App.tsx`, and optionally add it to `NAV` in `Layout.tsx` and `PAGES` in `CommandPalette.tsx` |
| Add a seal                           | `src/lib/stamps.ts`, plus `lib/stats.ts` if it needs a new number                                                                      |
| Add an omikuji fortune               | `FORTUNES` in `components/Omikuji.tsx` (weights are relative)                                                                          |
| Change what Home shows               | `HOME_QUERY` in `api/queries.ts` and `pages/Home.tsx`                                                                                  |
| Fetch a new AniList field            | Add it to the `CARD` fragment, `RawMedia`, `toAnime` and the `Anime` type                                                              |
| Store a new per-show field           | Add an optional field to `LibraryEntry` (bump the Dexie version only if it needs an index) and write it in `db/library.ts`             |
| Change the airing refresh rate       | `SYNC_EVERY_MS` in `lib/airing.ts`                                                                                                     |
| Add or change a theme                | `styles/palettes.css` + `PALETTES` in `lib/palettes.ts` (see Preferences and theming)                                                  |
| Change Tonight's moods or time slots | `MOODS` / `TIMES` in `components/Tonight.tsx`                                                                                          |
| Tune franchise grouping              |                                                                                                                                        | `TRAVERSE` / `LEAF` / `STRENGTH` and `kindOf` in `lib/franchise.ts` |
| Tune recommendations                 | `STATUS_WEIGHT`, `entryWeight` and `rankScore` in `lib/taste.ts`; filters in `DISCOVER_QUERY`                                          |
| Change the particle season           | `BY_SEASON` in `components/Particles.tsx`                                                                                              |

---

## Troubleshooting

- **The library is empty after changing port or domain.** IndexedDB is per origin. Use Export and Import.
- **"The anime service is busy" errors.** AniList is rate limiting. The client retries automatically; wait a moment.
- **A saved image has blank posters.** The `<img>` needs `crossOrigin="anonymous"` and `src={exportableSrc(url)}`.
- **Gradle: SDK location not found.** Set `ANDROID_SDK_ROOT`, or create `android/local.properties` with `sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk`.
- **No notifications on the phone.** Turn on alerts in the Display menu inside the app and allow notifications. Alerts only exist for **watching** shows with a known next episode within 7 days.
- **Dev server shows stale errors after a big change.** Reload the page; hot reload can leave two copies of a module loaded.

---

## Credits and license

- Data and images come from [AniList](https://anilist.co). Kiroku isn't affiliated with AniList, MyAnimeList or any studio. Titles and artwork belong to their owners. See the in-app **About** page.
- Fonts: Shippori Mincho and Zen Kaku Gothic New (SIL Open Font License).
- The code is MIT licensed (`LICENSE`).
