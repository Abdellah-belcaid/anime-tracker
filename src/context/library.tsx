import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type LibraryEntry } from "../db/db";

interface LibraryCtx {
  ready: boolean;
  list: LibraryEntry[];
  map: Map<number, LibraryEntry>;
}

const Ctx = createContext<LibraryCtx>({ ready: false, list: [], map: new Map() });

export function LibraryProvider({ children }: { children: ReactNode }) {
  const entries = useLiveQuery(() => db.library.toArray(), []);
  const value = useMemo<LibraryCtx>(() => {
    const list = entries ?? [];
    return { ready: entries !== undefined, list, map: new Map(list.map((e) => [e.id, e])) };
  }, [entries]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useLibrary = () => useContext(Ctx);
export const useEntry = (id: number | undefined) => {
  const { map } = useLibrary();
  return id == null ? undefined : map.get(id);
};
