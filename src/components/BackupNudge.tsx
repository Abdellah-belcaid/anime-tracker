import { useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/library";
import { lastBackupAt } from "../db/library";
import { BACKUP_REMINDER_DAYS } from "../pages/Backup";
import { IconX } from "./Icons";

const SNOOZE_KEY = "kiroku:backupSnooze";

/** Gentle reminder when the notebook has data but no recent backup. Snoozes for 3 days. */
export default function BackupNudge() {
  const { list } = useLibrary();
  const [snoozed, setSnoozed] = useState(() => {
    try {
      return Date.now() < Number(localStorage.getItem(SNOOZE_KEY) ?? 0);
    } catch {
      return false;
    }
  });
  const last = lastBackupAt();
  const due = list.length >= 3 && (!last || Date.now() - last > BACKUP_REMINDER_DAYS * 86_400_000);
  if (!due || snoozed) return null;

  return (
    <div className="flex animate-fade-up items-center gap-3 rounded-2xl border border-shu/25 bg-shu-soft/50 p-3 text-sm">
      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-shu font-serif text-snow">保</span>
      <p className="min-w-0 flex-1 leading-snug">
        {last
          ? `Your last backup was ${Math.floor((Date.now() - last) / 86_400_000)} days ago.`
          : "You haven't saved a backup yet."}{" "}
        <span className="text-mute">Your {list.length} shows only live on this device.</span>
      </p>
      <Link to="/backup" viewTransition className="btn btn-shu shrink-0 px-3 text-xs">
        Back up
      </Link>
      <button
        onClick={() => {
          try {
            localStorage.setItem(SNOOZE_KEY, String(Date.now() + 3 * 86_400_000));
          } catch {
            /* ignore */
          }
          setSnoozed(true);
        }}
        aria-label="Remind me later"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute hover:bg-kinu"
      >
        <IconX size={14} />
      </button>
    </div>
  );
}
