# Architecture and development notes

[← Back to the README](../README.md)

This is the technical map of the project. Each section points to the files that own that part of the app.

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

## Project structure

```
anime-tracker/
├─ index.html              App shell. An inline script applies the saved theme before first paint
├─ public/                 favicon.svg, _redirects (Netlify / Cloudflare SPA fallback)
├─ assets/                 Source images for the Android icons and splash screens
├─ android/                Generated Capacitor Android project (Gradle). The icon and notification drawables live here
├─ docs/                   Feature guide, this file, the Android guide and screenshots
├─ scripts/release.mjs     Signed Android release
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
| Tune franchise grouping              | `TRAVERSE` / `LEAF` / `STRENGTH` and `kindOf` in `lib/franchise.ts`                                                                    |
| Tune recommendations                 | `STATUS_WEIGHT`, `entryWeight` and `rankScore` in `lib/taste.ts`; filters in `DISCOVER_QUERY`                                          |
| Change the particle season           | `BY_SEASON` in `components/Particles.tsx`                                                                                              |

## Troubleshooting

- **The library is empty after changing port or domain.** IndexedDB is per origin. Use Export and Import.
- **"The anime service is busy" errors.** AniList is rate limiting. The client retries automatically; wait a moment.
- **A saved image has blank posters.** The `<img>` needs `crossOrigin="anonymous"` and `src={exportableSrc(url)}`.
- **Gradle: SDK location not found.** Set `ANDROID_SDK_ROOT`, or create `android/local.properties` with `sdk.dir=C:\\Users\\<you>\\AppData\\Local\\Android\\Sdk`.
- **No notifications on the phone.** Turn on alerts in the Display menu inside the app and allow notifications. Alerts only exist for **watching** shows with a known next episode within 7 days.
- **Dev server shows stale errors after a big change.** Reload the page; hot reload can leave two copies of a module loaded.
