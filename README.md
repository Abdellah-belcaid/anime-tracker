<div align="center">

<img src="public/favicon.svg" alt="" width="72" height="72" />

# Kiroku 記録

**A personal anime notebook with a Japanese soul.**

Track what you watch, collect temple seals and look back on your year.<br />
Runs on the web and Android from one code base. No account, no server: your library stays on your device.

[![CI](https://github.com/Abdellah-belcaid/anime-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/Abdellah-belcaid/anime-tracker/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-c8442c)](LICENSE)

[Features](docs/FEATURES.md) · [Architecture](docs/ARCHITECTURE.md) · [Android guide](docs/ANDROID.md)

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/shrine-dark.png" />
  <img src="docs/screenshots/shrine-light.png" alt="The Kiroku shrine: Kitsu the fox with a lantern, Mamori the guardian in front of a wheel of kanji seals, and Pon the tanuki" />
</picture>

</div>

## Highlights

- **Track everything.** Status, episodes, scores, notes, favourites and your own collections, with badges when a new episode airs.
- **Whole franchises.** Seasons, movies, OVAs and spin-offs are grouped on one page with a watch order and what's up next.
- **Recommendations that explain themselves.** They're based on your own shelf, and all the ranking happens on your device.
- **The shrine 社.** Three original characters live on the home page. Mamori's seal wheel turns with every episode you log, while Kitsu and Pon react to your day.
- **Seals and fortunes.** Earn 21 goshuin achievements, or shake the omikuji box to let fate pick your next show.
- **Look back.** Ink-calendar heatmap, streaks, a tier list and a year in review. The last two can be saved as images.
- **Six themes.** Each has a light and a dark side, and Seasonal changes with the time of year. Calm motion turns off the decorative effects.
- **Your data stays yours.** Import from AniList or MyAnimeList, and back up or restore everything with one file.
- **Android extras.** New-episode notifications, the share sheet and light haptics.

The [feature guide](docs/FEATURES.md) covers every feature in detail.

## Screenshots

|                                        Themes                                        |                              Journal (Matcha theme)                              |
| :----------------------------------------------------------------------------------: | :------------------------------------------------------------------------------: |
| ![Settings page showing the six colour themes as cards](docs/screenshots/themes.png) | ![Journal with viewing stats and the ink calendar](docs/screenshots/journal.png) |

![Seal book with earned goshuin seals and empty slots still to earn](docs/screenshots/seals.png)

<p align="center">
  <img src="docs/screenshots/phone-journal.png" alt="Journal on a phone, light Washi theme" width="30%" />
  <img src="docs/screenshots/phone-themes.png" alt="Theme settings on a phone, dark Kitsunebi theme" width="30%" />
  <img src="docs/screenshots/phone-seals.png" alt="Seal book on a phone, dark Sakura theme" width="30%" />
</p>

<p align="center"><sub>Screenshots use invented sample data.</sub></p>

## Quick start

You need **Node.js 22 or newer**. There are no API keys or environment variables to set up.

```bash
git clone https://github.com/Abdellah-belcaid/anime-tracker.git
cd anime-tracker
npm install
npm run dev
```

Then open http://localhost:5173.

Your library is saved in the browser for that exact address. If you change the port or domain, move your data with **Backup and restore**.

## Scripts

| Script                | What it does                                                       |
| --------------------- | ------------------------------------------------------------------ |
| `npm run dev`         | Start the dev server with hot reload                               |
| `npm run build`       | Type-check and build the site to `dist/`                           |
| `npm run preview`     | Serve the built site locally                                       |
| `npm run check`       | Types, lint and formatting. Run it before committing               |
| `npm run format`      | Format the code with Prettier                                      |
| `npm run android:apk` | Build a debug APK                                                  |
| `npm run release`     | Build a signed release APK (needs [your own key](docs/ANDROID.md)) |

`lint`, `format:check`, `android:sync` and `android:open` are also available. The project has no automated tests yet. CI runs the checks and the build.

## Tech stack

| Part          | Built with                                                  |
| ------------- | ----------------------------------------------------------- |
| Interface     | React 18, strict TypeScript, Tailwind CSS 4, React Router 7 |
| Local storage | Dexie 4 (IndexedDB)                                         |
| Anime data    | [AniList GraphQL API](https://docs.anilist.co)              |
| Android       | Capacitor 8                                                 |
| Tooling       | Vite 5, ESLint 9, Prettier 3                                |

```
src/
├─ api/         AniList client and queries
├─ db/          Local database and every write to it
├─ lib/         Franchises, recommendations, stats, seals, imports
├─ context/     Library, preferences and toasts
├─ hooks/       Shared React hooks
├─ components/  UI pieces, including the shrine characters
├─ pages/       One file per route
└─ styles/      Theme palettes and character animations
```

The [architecture notes](docs/ARCHITECTURE.md) cover the data flow, database, franchise grouping, design system and common edits.

## Deploy

Kiroku is a static site. On Vercel, Netlify or Cloudflare Pages, set the build command to `npm run build` and the output folder to `dist`. `vercel.json` (Vercel) and `public/_redirects` (Netlify and Cloudflare Pages) handle page refreshes.

To build the Android app, follow the [Android guide](docs/ANDROID.md).

## Privacy

Kiroku has no account, analytics or backend. Your shelf, notes and history are stored on your device. The app contacts:

- **AniList** for anime data and images. Some requests include the IDs of saved shows, for example to check airing dates, or your AniList username if you import from there.
- **YouTube** for trailers.
- **Google Fonts** for fonts.

## Contributing

Issues and pull requests are welcome. Please run `npm run check` and `npm run build` before opening a pull request. Never commit signing keys or `android/keystore.properties`.

## Credits and license

- Anime data and images come from [AniList](https://anilist.co). Kiroku isn't affiliated with AniList, MyAnimeList or any studio.
- Anime titles, artwork and trailers belong to their owners and aren't covered by this project's license. See [NOTICE](NOTICE.md).
- The fonts are Shippori Mincho and Zen Kaku Gothic New (SIL Open Font License).
- The code is released under the [MIT License](LICENSE).
