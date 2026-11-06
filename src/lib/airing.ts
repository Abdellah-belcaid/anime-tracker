import { Capacitor } from "@capacitor/core";
import { gql } from "../api/anilist";
import { AIRING_QUERY, STATUS, type AiringData } from "../api/queries";
import { db, type LibraryEntry } from "../db/db";
import { displayTitle } from "./format";

const SYNC_KEY = "kiroku:airingSyncedAt";
const SYNC_EVERY_MS = 30 * 60_000;

/** Shows worth tracking for new episodes: anything on the shelf that is (or may be) still airing. */
const tracked = (e: LibraryEntry) =>
  (e.status === "watching" || e.status === "planned") &&
  e.airingStatus !== "Finished" &&
  e.airingStatus !== "Cancelled";

/**
 * Refreshes `nextAiring` / `episodes` / `airingStatus` for tracked shows from AniList.
 * Throttled to once every 30 minutes unless `force` is set. Returns the fresh library.
 */
export async function syncAiring(force = false): Promise<LibraryEntry[]> {
  const last = Number(localStorage.getItem(SYNC_KEY) ?? 0);
  const list = await db.library.toArray();
  if (!force && Date.now() - last < SYNC_EVERY_MS) return list;

  const ids = list.filter(tracked).map((e) => e.id);
  for (let i = 0; i < ids.length; i += 50) {
    const data = await gql<AiringData>(AIRING_QUERY, { ids: ids.slice(i, i + 50) }, { fresh: true });
    await db.transaction("rw", db.library, async () => {
      for (const m of data.Page.media) {
        await db.library.update(m.id, {
          nextAiring: m.nextAiringEpisode,
          airingStatus: m.status ? (STATUS[m.status] ?? m.status) : null,
          ...(m.episodes ? { episodes: m.episodes } : {}),
        });
      }
    });
  }
  try {
    localStorage.setItem(SYNC_KEY, String(Date.now()));
  } catch {
    /* fine: we'll just sync again next time */
  }
  return db.library.toArray();
}

// ── Phone notifications (Android app only) ───────────────────────────

export const alertsSupported = () => Capacitor.isNativePlatform();

async function plugin() {
  return (await import("@capacitor/local-notifications")).LocalNotifications;
}

/** Asks Android for permission. Returns true if alerts can be shown. */
export async function enableAlerts(): Promise<boolean> {
  if (!alertsSupported()) return false;
  const ln = await plugin();
  const { display } = await ln.requestPermissions();
  return display === "granted";
}

/** Replaces all scheduled alerts with one per upcoming episode of the shows you're watching. */
export async function scheduleAlerts(list: LibraryEntry[]) {
  if (!alertsSupported()) return;
  const ln = await plugin();
  const pending = await ln.getPending();
  if (pending.notifications.length)
    await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });

  const soon = Date.now() + 7 * 86_400_000;
  const notifications = list
    .filter((e) => e.status === "watching" && e.nextAiring && e.nextAiring.airingAt * 1000 > Date.now())
    .filter((e) => e.nextAiring!.airingAt * 1000 < soon)
    .map((e) => ({
      // Stable 32-bit id per show + episode so rescheduling never duplicates.
      id: (e.id * 1000 + e.nextAiring!.episode) % 2_147_483_647,
      title: `${displayTitle(e)} · Episode ${e.nextAiring!.episode}`,
      body: "A new episode just aired. 新しい話が放送されました。",
      schedule: { at: new Date(e.nextAiring!.airingAt * 1000), allowWhileIdle: true },
      smallIcon: "ic_stat_kiroku",
      extra: { path: `/anime/${e.id}` },
    }));
  if (notifications.length) await ln.schedule({ notifications });
}

export async function disableAlerts() {
  if (!alertsSupported()) return;
  const ln = await plugin();
  const pending = await ln.getPending();
  if (pending.notifications.length)
    await ln.cancel({ notifications: pending.notifications.map((n) => ({ id: n.id })) });
}

/** Opens the anime page when a notification is tapped. */
export async function onAlertTap(go: (path: string) => void) {
  if (!alertsSupported()) return () => undefined;
  const ln = await plugin();
  const handle = await ln.addListener("localNotificationActionPerformed", (a) => {
    const path = (a.notification.extra as { path?: string } | undefined)?.path;
    if (path) go(path);
  });
  return () => void handle.remove();
}
