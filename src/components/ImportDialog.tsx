import { useState, type FormEvent } from "react";
import { addEntries, setMeta } from "../db/library";
import { importAniListUser, importMalXml, type ImportResult } from "../lib/importers";
import { useToast } from "../context/toast";
import { Enso } from "./Brand";
import Modal from "./Modal";

type Source = "anilist" | "mal";

/** Bring an existing list in from AniList (public username) or a MyAnimeList XML export. */
export default function ImportDialog({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [source, setSource] = useState<Source>("anilist");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ added: number; skipped: number; missed: number } | null>(null);

  async function run(load: () => Promise<ImportResult>) {
    setBusy(true);
    setError(null);
    try {
      const { entries, missed } = await load();
      const added = await addEntries(entries);
      if (added) await setMeta("imported", true);
      setDone({ added, skipped: entries.length - added, missed });
      toast(`Imported ${added} ${added === 1 ? "title" : "titles"}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed. Try again.");
    } finally {
      setBusy(false);
    }
  }

  function submitName(e: FormEvent) {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your AniList username first.");
    void run(() => importAniListUser(name));
  }

  return (
    <Modal onClose={onClose} label="Import your list" className="max-w-lg">
      <p className="eyebrow">移 · Import</p>
      <h2 className="mt-2 font-serif text-3xl">Bring your list home</h2>
      <p className="mt-1 text-sm text-mute">
        Shows already on your shelf are kept as they are. Nothing is sent anywhere except AniList lookups.
      </p>

      {busy ? (
        <div className="flex flex-col items-center gap-3 py-12 text-sumi/80">
          <Enso />
          <span className="eyebrow">Matching titles…</span>
        </div>
      ) : done ? (
        <div className="mt-8 text-center">
          <p className="font-serif text-6xl text-shu">{done.added}</p>
          <p className="mt-1 text-sm">titles added to your shelf</p>
          <p className="mt-3 text-xs text-mute">
            {done.skipped > 0 && `${done.skipped} already on your shelf. `}
            {done.missed > 0 && `${done.missed} couldn't be matched.`}
          </p>
          <button onClick={onClose} className="btn btn-ink mt-6">
            Done
          </button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-paper p-1 text-sm">
            {(
              [
                ["anilist", "AniList username"],
                ["mal", "MyAnimeList file"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                onClick={() => {
                  setSource(key);
                  setError(null);
                }}
                aria-pressed={source === key}
                className={`rounded-lg py-2 transition ${source === key ? "bg-kinu text-sumi shadow-sm" : "text-mute hover:text-sumi"}`}
              >
                {label}
              </button>
            ))}
          </div>

          {source === "anilist" ? (
            <form onSubmit={submitName} className="mt-5">
              <label htmlFor="al-name" className="mb-2 block text-xs text-mute">
                Your profile must be public. We read your anime list only.
              </label>
              <div className="flex gap-2">
                <input
                  id="al-name"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    setError(null);
                  }}
                  placeholder="username"
                  autoCapitalize="none"
                  className="field"
                />
                <button className="btn btn-ink">Import</button>
              </div>
            </form>
          ) : (
            <div className="mt-5">
              <p className="mb-3 text-xs leading-relaxed text-mute">
                On MyAnimeList go to Profile → Settings → Export, download the anime list, unzip the .gz and choose the
                .xml file here.
              </p>
              <label className="btn btn-line w-full cursor-pointer">
                Choose .xml file
                <input
                  type="file"
                  accept=".xml,text/xml,application/xml"
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) void run(async () => importMalXml(await file.text()));
                  }}
                />
              </label>
            </div>
          )}
          {error && <p className="mt-3 text-sm text-shu">{error}</p>}
        </>
      )}
    </Modal>
  );
}
