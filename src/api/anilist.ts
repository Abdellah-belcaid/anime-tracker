/**
 * Tiny client for the free AniList GraphQL API — no key needed.
 * https://docs.anilist.co/
 *
 * Requests are queued and spaced out, retried on 429 (honouring Retry-After),
 * deduped while in flight, and cached in memory + sessionStorage.
 */

const ENDPOINT = "https://graphql.anilist.co";
const GAP_MS = 350;
const TTL_MS = 1000 * 60 * 15;
const STORE_PREFIX = "al:";

export type Vars = Record<string, unknown>;

const memory = new Map<string, { t: number; data: unknown }>();
const inflight = new Map<string, Promise<unknown>>();

let chain: Promise<void> = Promise.resolve();
let lastStart = 0;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function slot(): Promise<void> {
  const next = chain.then(async () => {
    const wait = lastStart + GAP_MS - Date.now();
    if (wait > 0) await sleep(wait);
    lastStart = Date.now();
  });
  chain = next.catch(() => undefined);
  return next;
}

export function cacheKey(query: string, vars?: Vars): string {
  // Compact the query so whitespace changes don't bust the cache.
  return query.replace(/\s+/g, " ").trim() + "|" + JSON.stringify(vars ?? {});
}

export function peek<T>(key: string): T | undefined {
  const hit = memory.get(key);
  if (hit && Date.now() - hit.t < TTL_MS) return hit.data as T;
  try {
    const raw = sessionStorage.getItem(STORE_PREFIX + key);
    if (raw) {
      const parsed = JSON.parse(raw) as { t: number; data: T };
      if (Date.now() - parsed.t < TTL_MS) {
        memory.set(key, parsed);
        return parsed.data;
      }
    }
  } catch {
    /* storage unavailable */
  }
  return undefined;
}

function remember(key: string, data: unknown) {
  const entry = { t: Date.now(), data };
  memory.set(key, entry);
  try {
    sessionStorage.setItem(STORE_PREFIX + key, JSON.stringify(entry));
  } catch {
    /* quota exceeded — memory cache is enough */
  }
}

async function request<T>(query: string, vars: Vars | undefined, attempt = 0): Promise<T> {
  await slot();
  let res: Response;
  try {
    res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      // AniList 500s on explicit nulls, so drop empty variables entirely.
      body: JSON.stringify({
        query,
        variables: Object.fromEntries(Object.entries(vars ?? {}).filter(([, v]) => v != null)),
      }),
    });
  } catch {
    if (attempt < 2) {
      await sleep(900 * (attempt + 1));
      return request<T>(query, vars, attempt + 1);
    }
    throw new Error("Network error — check your connection.");
  }

  if ((res.status === 429 || res.status >= 500) && attempt < 3) {
    const retryAfter = Number(res.headers.get("Retry-After"));
    await sleep(retryAfter > 0 ? retryAfter * 1000 : 1500 * (attempt + 1));
    return request<T>(query, vars, attempt + 1);
  }

  const body = (await res.json().catch(() => null)) as {
    data?: T;
    errors?: { message: string; status?: number }[];
  } | null;
  if (!res.ok || !body?.data) {
    const msg = body?.errors?.[0]?.message;
    if (res.status === 404 || body?.errors?.[0]?.status === 404) throw new Error("Not found.");
    throw new Error(msg ? `AniList: ${msg}` : `The anime service is busy (${res.status}). Try again in a moment.`);
  }
  return body.data;
}

export function gql<T>(query: string, vars?: Vars, opts: { fresh?: boolean } = {}): Promise<T> {
  const key = cacheKey(query, vars);
  if (!opts.fresh) {
    const cached = peek<T>(key);
    if (cached !== undefined) return Promise.resolve(cached);
    const pending = inflight.get(key);
    if (pending) return pending as Promise<T>;
  }
  const p = request<T>(query, vars)
    .then((data) => {
      remember(key, data);
      return data;
    })
    .finally(() => inflight.delete(key));
  inflight.set(key, p);
  return p;
}
