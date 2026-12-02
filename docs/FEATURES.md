# Features

[← Back to the README](../README.md)

## Overview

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

## Feature guide: how everything works

This is the user's tour of every feature. The technical details are in [Architecture](ARCHITECTURE.md#architecture).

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

- **Save a backup**: one file with everything. In a browser it downloads; in the Android app the share menu opens, so choose Google Drive, Files or another app.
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
