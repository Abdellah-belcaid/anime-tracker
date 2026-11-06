import { useState, type FormEvent } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../db/db";
import { createCollection, toggleInCollection } from "../db/library";
import { useToast } from "../context/toast";
import type { Anime } from "../types/anime";
import { IconCheck, IconPlus } from "./Icons";

/** Kanji the user can pick for a new collection's seal. */
export const COLLECTION_KANJI = ["集", "愛", "癒", "燃", "泣", "笑", "夢", "友", "夜", "旅"];

/** 集 Toggle this anime in your collections, or start a new one. */
export default function CollectionPicker({ anime }: { anime: Anime }) {
  const collections = useLiveQuery(() => db.collections.orderBy("updatedAt").reverse().toArray(), []);
  const toast = useToast();
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [kanji, setKanji] = useState(COLLECTION_KANJI[0]);

  async function create(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    const id = await createCollection(name, kanji);
    await toggleInCollection(id, anime);
    toast(`Added to ${name.trim()}`);
    setName("");
    setCreating(false);
  }

  if (!collections) return null;
  return (
    <div>
      <p className="mb-2 text-xs text-mute">Collections</p>
      <div className="flex flex-wrap gap-1.5">
        {collections.map((c) => {
          const on = c.animeIds.includes(anime.id);
          return (
            <button
              key={c.id}
              onClick={() => toggleInCollection(c.id!, anime)}
              aria-pressed={on}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs transition active:scale-95 ${
                on ? "border-transparent bg-sumi text-washi" : "border-line text-sumi-2 hover:border-sumi-2/30"
              }`}
            >
              <span className="font-serif">{on ? <IconCheck size={12} /> : c.kanji}</span>
              {c.name}
            </button>
          );
        })}
        {!creating && (
          <button
            onClick={() => setCreating(true)}
            className="inline-flex items-center gap-1 rounded-full border border-dashed border-line px-3 py-1.5 text-xs text-mute transition hover:border-sumi-2/30 hover:text-sumi"
          >
            <IconPlus size={12} /> New collection
          </button>
        )}
      </div>
      {creating && (
        <form onSubmit={create} className="mt-3 space-y-2 rounded-xl bg-paper/60 p-3">
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Comfort shows"
            aria-label="Collection name"
            maxLength={40}
            className="field h-9 py-0 text-sm"
          />
          <div className="flex flex-wrap gap-1" role="radiogroup" aria-label="Seal">
            {COLLECTION_KANJI.map((k) => (
              <button
                type="button"
                key={k}
                role="radio"
                aria-checked={kanji === k}
                onClick={() => setKanji(k)}
                className={`grid h-8 w-8 place-items-center rounded-lg font-serif transition ${
                  kanji === k ? "bg-shu text-snow" : "text-sumi-2 hover:bg-kinu"
                }`}
              >
                {k}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button className="btn btn-ink h-8 py-0 text-xs" disabled={!name.trim()}>
              Create and add
            </button>
            <button type="button" onClick={() => setCreating(false)} className="btn btn-ghost h-8 py-0 text-xs">
              Cancel
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
