import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Capacitor } from "@capacitor/core";
import { db } from "../db/db";
import {
  backupFileName,
  clearAll,
  exportBackup,
  importBackup,
  inspectBackup,
  lastBackupAt,
  markBackedUp,
  type BackupSummary,
} from "../db/library";
import { saveTextFile } from "../lib/saveFile";
import { timeAgo } from "../lib/format";
import { useToast } from "../context/toast";
import Modal from "../components/Modal";
import { IconCheck, IconDownload, IconTrash, IconUpload } from "../components/Icons";

/** Days without a backup before the app starts nudging. */
export const BACKUP_REMINDER_DAYS = 14;

function Count({ n, label }: { n: number | undefined; label: string }) {
  return (
    <div className="rounded-2xl bg-paper/60 px-4 py-3">
      <p className="font-serif text-2xl tabular-nums">{n ?? "—"}</p>
      <p className="text-xs text-mute">{label}</p>
    </div>
  );
}

/** 保存 Backup and restore: one tap to save everything, a preview before restoring, and a careful reset. */
export default function Backup() {
  const toast = useToast();
  const fileInput = useRef<HTMLInputElement>(null);
  const counts = useLiveQuery(async () => ({
    shows: await db.library.count(),
    episodes: await db.watches.count(),
    seals: await db.stamps.count(),
    franchises: await db.franchises.count(),
    collections: await db.collections.count(),
  }));
  const [last, setLast] = useState(lastBackupAt);
  const [saving, setSaving] = useState(false);
  const [pending, setPending] = useState<{ json: string; summary: BackupSummary; name: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [typed, setTyped] = useState("");
  const native = Capacitor.isNativePlatform();

  async function save() {
    setSaving(true);
    try {
      const how = await saveTextFile(backupFileName(), await exportBackup());
      markBackedUp();
      setLast(Date.now());
      toast(how === "shared" ? "Backup ready to save" : "Backup downloaded");
    } catch {
      toast("Backup cancelled");
    } finally {
      setSaving(false);
    }
  }

  async function pick(file: File) {
    setError(null);
    try {
      const json = await file.text();
      setPending({ json, summary: await inspectBackup(json), name: file.name });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read that file.");
    } finally {
      if (fileInput.current) fileInput.current.value = "";
    }
  }

  async function restore() {
    if (!pending) return;
    setRestoring(true);
    try {
      const n = await importBackup(pending.json);
      toast(`Restored ${n} ${n === 1 ? "show" : "shows"}`);
      setPending(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Restore failed.");
    } finally {
      setRestoring(false);
    }
  }

  const stale = !last || Date.now() - last > BACKUP_REMINDER_DAYS * 86_400_000;

  return (
    <div className="shell max-w-3xl py-12">
      <header className="animate-fade-up">
        <p className="eyebrow">保存 · Backup</p>
        <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Keep your notebook safe</h1>
        <p className="mt-3 text-sm leading-relaxed text-mute">
          Kiroku saves everything on this device only. A backup is one small file with your whole notebook: shows,
          progress, scores, notes, episode history, seals, franchises and collections. Use it to move to a new phone or
          browser, or just to sleep well.
        </p>
      </header>

      {/* Status */}
      <section className="card mt-10 animate-fade-up p-6" style={{ animationDelay: "80ms" }}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span
              className={`grid h-11 w-11 place-items-center rounded-full font-serif text-lg ${
                stale ? "bg-shu-soft text-shu" : "bg-matcha-soft text-matcha"
              }`}
            >
              {stale ? "!" : <IconCheck size={20} />}
            </span>
            <div>
              <p className="font-medium">{last ? `Last backup ${timeAgo(last)}` : "No backup yet"}</p>
              <p className="text-xs text-mute">
                {stale
                  ? counts?.shows
                    ? "Save one now. If this device is lost or the app is uninstalled, your data goes with it."
                    : "Nothing to back up yet."
                  : "You're covered."}
              </p>
            </div>
          </div>
          <button onClick={save} disabled={saving || !counts?.shows} className="btn btn-shu px-5">
            <IconDownload size={16} /> {saving ? "Preparing…" : "Save a backup"}
          </button>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
          <Count n={counts?.shows} label="shows" />
          <Count n={counts?.episodes} label="episodes logged" />
          <Count n={counts?.seals} label="seals" />
          <Count n={counts?.franchises} label="franchises" />
          <Count n={counts?.collections} label="collections" />
        </div>
        <p className="mt-5 text-xs leading-relaxed text-mute">
          {native
            ? "On your phone, Save opens the share menu: choose Google Drive (Personal/Kiroku/Backups) or Files to keep it."
            : "In the browser, the file goes to your Downloads folder. Copy it to Google Drive (Personal/Kiroku/Backups) to keep it safe."}
        </p>
      </section>

      {/* Restore */}
      <section className="mt-10 animate-fade-up" style={{ animationDelay: "140ms" }}>
        <h2 className="mb-1 flex items-baseline gap-3 font-serif text-2xl">
          <span className="text-sm text-shu">復元</span> Restore a backup
        </h2>
        <p className="mb-4 text-sm text-mute">
          Restoring <strong className="font-medium text-sumi-2">adds and updates</strong>: shows in the file replace the
          same shows here, and nothing else on this device is deleted.
        </p>
        <button
          onClick={() => fileInput.current?.click()}
          className="btn btn-line w-full justify-center py-3 sm:w-auto"
        >
          <IconUpload size={16} /> Choose a backup file
        </button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => e.target.files?.[0] && pick(e.target.files[0])}
        />
        {error && <p className="mt-3 text-sm text-shu">{error}</p>}
        <p className="mt-4 text-xs text-mute">
          Coming from MyAnimeList or AniList?{" "}
          <Link to="/library" className="text-shu hover:underline">
            Use Import on your Library
          </Link>
          .
        </p>
      </section>

      {/* Danger zone */}
      <section className="mt-14 rounded-2xl border border-dashed border-shu/30 p-5">
        <h2 className="font-serif text-lg">Start over</h2>
        <p className="mt-1 text-sm text-mute">
          Erases every show, note, seal and collection from this device. Save a backup first.
        </p>
        <button
          onClick={() => setConfirmClear(true)}
          disabled={!counts?.shows}
          className="btn btn-ghost mt-3 text-shu hover:bg-shu-soft hover:text-shu"
        >
          <IconTrash size={15} /> Erase this notebook
        </button>
      </section>

      {pending && (
        <Modal onClose={() => setPending(null)} label="Restore backup" sheet className="max-w-md">
          <p className="eyebrow">復元 · Restore</p>
          <h2 className="mt-2 font-serif text-2xl">Restore this backup?</h2>
          <p className="mt-1 truncate text-xs text-mute">
            {pending.name}
            {pending.summary.exportedAt && ` · saved ${new Date(pending.summary.exportedAt).toLocaleString()}`}
          </p>
          <div className="mt-5 grid grid-cols-2 gap-2">
            <Count n={pending.summary.shows} label={`shows (${pending.summary.newShows} new here)`} />
            <Count n={pending.summary.episodes} label="episodes logged" />
            <Count n={pending.summary.seals} label="seals" />
            <Count n={pending.summary.collections} label="collections" />
          </div>
          <p className="mt-4 text-xs text-mute">Nothing on this device will be deleted.</p>
          <div className="mt-6 flex gap-2">
            <button onClick={restore} disabled={restoring} className="btn btn-ink flex-1">
              {restoring ? "Restoring…" : "Restore"}
            </button>
            <button onClick={() => setPending(null)} className="btn btn-line">
              Cancel
            </button>
          </div>
        </Modal>
      )}

      {confirmClear && (
        <Modal onClose={() => setConfirmClear(false)} label="Erase notebook" sheet className="max-w-md">
          <h2 className="font-serif text-2xl">Erase everything?</h2>
          <p className="mt-2 text-sm text-mute">
            {counts?.shows} shows and all your history will be deleted from this device. This can't be undone without a
            backup. Type <strong className="text-sumi">erase</strong> to confirm.
          </p>
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            autoFocus
            autoCapitalize="none"
            className="field mt-4"
            aria-label="Type erase to confirm"
          />
          <div className="mt-5 flex gap-2">
            <button
              disabled={typed.trim().toLowerCase() !== "erase"}
              onClick={async () => {
                await clearAll();
                setConfirmClear(false);
                setTyped("");
                toast("Notebook erased");
              }}
              className="btn flex-1 bg-shu text-snow hover:brightness-110"
            >
              Erase
            </button>
            <button onClick={() => setConfirmClear(false)} className="btn btn-line">
              Cancel
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
