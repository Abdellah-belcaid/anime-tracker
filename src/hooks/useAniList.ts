import { useCallback, useEffect, useState } from "react";
import { cacheKey, gql, peek, type Vars } from "../api/anilist";

interface State<T> {
  key: string | null;
  data?: T;
  error?: string;
  loading: boolean;
}

/**
 * Run an AniList query. Pass `null` as query to skip.
 * The previous result is exposed as `stale` while the next one loads,
 * which keeps pagination and filters from flashing.
 */
export function useAniList<T>(query: string | null, vars?: Vars) {
  const key = query ? cacheKey(query, vars) : null;
  const [tick, setTick] = useState(0);
  const [state, setState] = useState<State<T>>(() => {
    const cached = key ? peek<T>(key) : undefined;
    return { key, data: cached, loading: !!key && cached === undefined };
  });

  useEffect(() => {
    if (!key || !query) return;
    let alive = true;
    const cached = tick === 0 ? peek<T>(key) : undefined;
    if (cached !== undefined) {
      setState({ key, data: cached, loading: false });
      return;
    }
    setState((s) => ({ ...s, loading: true, error: undefined }));
    gql<T>(query, vars, { fresh: tick > 0 })
      .then((data) => alive && setState({ key, data, loading: false }))
      .catch(
        (e: unknown) =>
          alive &&
          setState((s) => ({
            ...s,
            key,
            data: undefined,
            loading: false,
            error: e instanceof Error ? e.message : "Something went wrong.",
          })),
      );
    return () => {
      alive = false;
    };
    // `key` already encodes query + vars
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, tick]);

  const retry = useCallback(() => setTick((t) => t + 1), []);
  const current = state.key === key;

  return {
    data: current ? state.data : undefined,
    stale: current ? undefined : state.data,
    loading: !!key && (state.loading || !current),
    error: current ? state.error : undefined,
    retry,
  };
}
