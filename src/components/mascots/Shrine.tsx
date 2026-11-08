import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "../../db/db";
import { useLibrary } from "../../context/library";
import { usePrefs } from "../../context/prefs";
import { dayKey, episodesByDay, streaks, unwatchedCount } from "../../lib/stats";
import { displayTitle, kanjiNumber } from "../../lib/format";
import { tap } from "../../lib/haptics";
import { Kitsu, Mamori, Pon } from "./Characters";

/** Episodes per full turn of Mamori's seal wheel. */
export const WHEEL_SIZE = 8;

type Speaker = "mamori" | "kitsu" | "pon";
type Moment = "cheer" | "turn" | "fortune" | null;

const IDLE: Record<Speaker, string[]> = {
  mamori: [
    "Eight episodes, one full turn of the wheel.",
    "Every seal on the wheel is a virtue. Every episode, a step.",
    "I keep the shrine. You keep the stories.",
  ],
  kitsu: [
    "I keep the lantern lit while you watch.",
    "Tap me again and I'll pretend I didn't notice.",
    "Your shelf looks tidy today. 綺麗.",
  ],
  pon: [
    "Pon is guarding the sake. Definitely not drinking it.",
    "Draw an omikuji. Pon promises a good one. Probably.",
    "One more episode? Pon approves.",
  ],
};

const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

/**
 * 社 The shrine: Mamori's seal wheel turns with every episode you log, Kitsu and Pon react to your day.
 * `compact` shows Mamori alone (Journal header).
 */
export default function Shrine({ compact = false }: { compact?: boolean }) {
  const { list, ready } = useLibrary();
  const { activePalette } = usePrefs();
  const watches = useLiveQuery(() => db.watches.toArray(), []);

  // ── What's going on ──
  const logged = watches?.length ?? 0;
  const turns = Math.floor(logged / WHEEL_SIZE);
  const notch = logged % WHEEL_SIZE;
  const days = useMemo(() => episodesByDay(watches ?? []), [watches]);
  const streak = useMemo(() => streaks(days), [days]);
  const watchedToday = days.has(dayKey(Date.now()));
  const completed = list.filter((e) => e.status === "completed").length;
  const fresh = list.find((e) => unwatchedCount(e) > 0);
  const hour = new Date().getHours();
  const sleeping = hour < 6;

  // ── One-shot reactions: finishing a show, completing a wheel turn, drawing a fortune ──
  const [moment, setMoment] = useState<Moment>(null);
  const prev = useRef<{ completed: number; turns: number } | null>(null);
  useEffect(() => {
    if (!ready || watches === undefined) return;
    const before = prev.current;
    prev.current = { completed, turns };
    if (!before) return; // first render: no celebration for history
    if (turns > before.turns) setMoment("turn");
    else if (completed > before.completed) setMoment("cheer");
  }, [ready, watches, completed, turns]);
  useEffect(() => {
    const onFortune = () => setMoment("fortune");
    window.addEventListener("kiroku:omikuji", onFortune);
    return () => window.removeEventListener("kiroku:omikuji", onFortune);
  }, []);
  useEffect(() => {
    if (!moment) return;
    const t = setTimeout(() => setMoment(null), 3200);
    return () => clearTimeout(t);
  }, [moment]);

  // ── Speech ──
  const situation = useMemo((): { who: Speaker; text: string } => {
    if (moment === "turn")
      return {
        who: "mamori",
        text:
          turns === 1
            ? "The wheel made its first full turn! 輪"
            : `The wheel turned again: ${kanjiNumber(turns)} full turns. 輪`,
      };
    if (moment === "cheer") return { who: "kitsu", text: "完! Another story finished. 見事!" };
    if (moment === "fortune") return { who: "pon", text: "Pon dropped your fortune… 吉, probably." };
    if (!list.length) return { who: "mamori", text: "Welcome to the shrine. Add a show and the wheel will turn." };
    if (sleeping) return { who: "kitsu", text: "It's late… the episodes will wait. おやすみ." };
    if (fresh) return { who: "kitsu", text: `新! A new episode of ${displayTitle(fresh)} is out.` };
    if (streak.current && !watchedToday)
      return { who: "mamori", text: `The flame dims. One episode keeps your ${streak.current}-day streak.` };
    if (streak.current >= 2) return { who: "mamori", text: `${streak.current} days in a row. 炎 burns bright.` };
    return { who: "pon", text: pick(IDLE.pon) };
  }, [moment, turns, list.length, sleeping, fresh, streak, watchedToday]);

  const [override, setOverride] = useState<{ who: Speaker; text: string } | null>(null);
  const [poked, setPoked] = useState<Speaker | null>(null);
  useEffect(() => setOverride(null), [situation.text]);
  const say = override ?? situation;

  function poke(who: Speaker) {
    tap(10);
    setPoked(who);
    setTimeout(() => setPoked(null), 380);
    setOverride({ who, text: pick(IDLE[who]) });
  }

  // ── Mamori's look ──
  const glow = sleeping ? 0.25 : watchedToday ? 1 : streak.current ? 0.5 : 0.3;
  const mamoriClass = [
    sleeping && "is-sleeping",
    moment === "turn" && "is-turned",
    (moment === "cheer" || moment === "turn") && "is-saluting",
    poked === "mamori" && "is-poked",
  ]
    .filter(Boolean)
    .join(" ");

  const status = (
    <p className="text-xs text-mute">
      <span className="font-serif text-shu">輪</span> {notch}/{WHEEL_SIZE} to the next turn
      {turns > 0 && ` · ${turns} full ${turns === 1 ? "turn" : "turns"}`}
      {streak.current > 0 && (
        <>
          {" · "}
          <span className={watchedToday ? "text-shu" : ""}>炎 {streak.current}-day streak</span>
        </>
      )}
    </p>
  );

  if (compact) {
    return (
      <div className="flex items-center gap-3">
        <button onClick={() => poke("mamori")} aria-label="Poke Mamori" className="w-24 shrink-0 sm:w-28">
          <Mamori lit={notch} angle={-logged * 45} glow={glow} palette={activePalette} className={mamoriClass} />
        </button>
        <div className="min-w-0">
          <p className="font-serif text-sm">守 Mamori's wheel</p>
          {status}
        </div>
      </div>
    );
  }

  // Line the bubble up with whoever is talking, but never past the stage edges.
  const bubbleSide =
    say.who === "kitsu"
      ? "left-3 sm:left-8 [&>p]:ml-0"
      : say.who === "pon"
        ? "right-3 sm:right-8 [&>p]:mr-0"
        : "left-1/2 -translate-x-1/2";

  return (
    <section className="reveal" aria-label="The shrine">
      <div className="relative overflow-hidden rounded-3xl border border-line bg-kinu/60">
        {/* Stage: wave pattern, a faint torii, the ground line */}
        <div className="seigaiha pointer-events-none absolute inset-x-0 bottom-0 h-24 [mask-image:linear-gradient(to_top,black,transparent)] opacity-50" />
        <svg
          aria-hidden
          viewBox="0 0 400 200"
          className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.07]"
          preserveAspectRatio="xMidYMax meet"
        >
          <path
            d="M60 52 H340 M80 70 H320 M110 52 V200 M290 52 V200 M50 44 Q200 30 350 44"
            fill="none"
            stroke="var(--color-shu)"
            strokeWidth="12"
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-x-6 bottom-6 h-px bg-line" />

        {/* Speech bubble */}
        <div className={`pointer-events-none absolute top-3 z-10 w-[min(88%,22rem)] ${bubbleSide}`}>
          <p
            key={say.text}
            className="mascot-say mx-auto w-fit max-w-full rounded-2xl border border-line bg-kinu px-3 py-2 text-center text-xs leading-snug text-sumi-2 shadow-[0_10px_30px_-14px_rgb(34_32_28/0.4)]"
          >
            {say.text}
          </p>
        </div>

        <div className="relative grid grid-cols-[1fr_1.35fr_1fr] items-end gap-1 px-3 pt-16 pb-5 sm:px-10 sm:pt-20">
          <button
            onClick={() => poke("kitsu")}
            aria-label="Poke Kitsu the fox"
            className="mx-auto w-full max-w-[150px]"
          >
            <Kitsu
              palette={activePalette}
              sleeping={sleeping}
              className={[
                sleeping && "is-sleeping",
                moment === "cheer" && "is-cheering",
                !sleeping && fresh && !moment && "is-peeking",
                poked === "kitsu" && "is-poked",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          </button>
          <button
            onClick={() => poke("mamori")}
            aria-label="Poke Mamori the guardian"
            className="mx-auto -mb-1 w-full max-w-[230px]"
          >
            <Mamori lit={notch} angle={-logged * 45} glow={glow} palette={activePalette} className={mamoriClass} />
          </button>
          <button onClick={() => poke("pon")} aria-label="Poke Pon the tanuki" className="mx-auto w-full max-w-[160px]">
            <Pon
              palette={activePalette}
              sleeping={sleeping || (!moment && hour >= 13 && hour < 15)}
              className={[
                sleeping && "is-sleeping",
                moment === "cheer" && "is-cheering",
                moment === "fortune" && "is-fortune",
                poked === "pon" && "is-poked",
              ]
                .filter(Boolean)
                .join(" ")}
            />
          </button>
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-line/70 bg-kinu/70 px-4 py-3 sm:px-6">
          {status}
          <Link to="/journal" viewTransition className="text-xs text-mute hover:text-shu">
            Your journal →
          </Link>
        </div>
      </div>
    </section>
  );
}
