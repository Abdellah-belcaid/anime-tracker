import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, type Collection } from "../db/db";
import { deleteCollection, restoreCollection, updateCollection } from "../db/library";
import { useToast } from "../context/toast";
import { IconPen, IconTrash, IconX } from "./Icons";

/** 集 Your collections as chips; the active one shows rename / delete. */
export default function CollectionsBar({
  active,
  onSelect,
}: {
  active: number | null;
  onSelect: (id: number | null) => void;
}) {
  const collections = useLiveQuery(() => db.collections.orderBy("updatedAt").reverse().toArray(), []);
  const toast = useToast();
  const [renaming, setRenaming] = useState(false);
  if (!collections?.length) return null;
  const current = collections.find((c) => c.id === active);

  async function remove(c: Collection) {
    const removed = await deleteCollection(c.id!);
    onSelect(null);
    if (removed) toast(`Deleted ${c.name}`, { label: "Undo", run: () => restoreCollection(removed) });
  }

  return (
    <div className="mt-6">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:flex-wrap sm:px-0">
        {collections.map((c) => {
          const on = c.id === active;
          return (
            <button
              key={c.id}
              onClick={() => onSelect(on ? null : c.id!)}
              aria-pressed={on}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border py-1.5 pr-3.5 pl-1.5 text-sm transition active:scale-95 ${
                on ? "border-transparent bg-sumi text-washi" : "border-line bg-kinu text-sumi-2 hover:border-sumi-2/30"
              }`}
            >
              <span
                className={`grid h-6 w-6 place-items-center rounded-full font-serif text-xs ${on ? "bg-shu text-snow" : "bg-paper text-shu"}`}
              >
                {c.kanji}
              </span>
              {c.name}
              <span className={`text-xs tabular-nums ${on ? "text-washi/60" : "text-mute"}`}>{c.animeIds.length}</span>
            </button>
          );
        })}
      </div>

      {current && (
        <div className="mt-3 flex animate-fade-in flex-wrap items-center gap-2 text-sm">
          {renaming ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const name = String(new FormData(e.currentTarget).get("name") ?? "").trim();
                if (name) void updateCollection(current.id!, { name });
                setRenaming(false);
              }}
              className="flex gap-2"
            >
              <input
                name="name"
                defaultValue={current.name}
                autoFocus
                maxLength={40}
                className="field h-9 py-0 text-sm"
              />
              <button className="btn btn-ink h-9 py-0 text-xs">Save</button>
            </form>
          ) : (
            <>
              <span className="text-mute">Showing</span>
              <span className="font-medium">{current.name}</span>
              <button onClick={() => setRenaming(true)} className="btn btn-ghost h-8 px-2.5 py-0 text-xs">
                <IconPen size={13} /> Rename
              </button>
              <button onClick={() => remove(current)} className="btn btn-ghost h-8 px-2.5 py-0 text-xs hover:text-shu">
                <IconTrash size={13} /> Delete
              </button>
              <button onClick={() => onSelect(null)} className="btn btn-ghost h-8 px-2.5 py-0 text-xs">
                <IconX size={13} /> Clear
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
