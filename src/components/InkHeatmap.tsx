import { useMemo } from "react";
import { dayKey } from "../lib/stats";

const WEEKS = 26;
const LEVELS = [0, 1, 3, 6, 10]; // episodes per day for each ink level

function level(n: number) {
  let l = 0;
  LEVELS.forEach((min, i) => n >= min && min > 0 && (l = i));
  return l;
}

/** 墨 Six months of watching, one square per day; more episodes, darker ink. */
export default function InkHeatmap({ days }: { days: Map<string, number> }) {
  const columns = useMemo(() => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - (WEEKS * 7 - 1) - ((end.getDay() + 6) % 7)); // align to Monday
    const cols: { key: string; n: number; date: Date; future: boolean }[][] = [];
    for (let d = new Date(start); d <= end || cols[cols.length - 1]?.length !== 7; d.setDate(d.getDate() + 1)) {
      if (!cols.length || cols[cols.length - 1].length === 7) cols.push([]);
      const key = dayKey(d);
      cols[cols.length - 1].push({ key, n: days.get(key) ?? 0, date: new Date(d), future: d > end });
    }
    return cols;
  }, [days]);

  const months = columns.map((c, i) => {
    const m = c[0].date.getMonth();
    return i === 0 || columns[i - 1][0].date.getMonth() !== m
      ? c[0].date.toLocaleDateString(undefined, { month: "short" })
      : "";
  });

  return (
    <div className="no-scrollbar overflow-x-auto">
      <div className="inline-flex flex-col gap-1.5">
        <div className="flex gap-[3px] pl-6 text-[0.62rem] text-mute">
          {months.map((m, i) => (
            <span key={i} className="w-3 overflow-visible whitespace-nowrap">
              {m}
            </span>
          ))}
        </div>
        <div className="flex gap-[3px]">
          <div className="mr-1 flex w-5 flex-col gap-[3px] font-serif text-[0.6rem] text-mute">
            {["月", "", "水", "", "金", "", "日"].map((d, i) => (
              <span key={i} className="h-3 leading-3">
                {d}
              </span>
            ))}
          </div>
          {columns.map((col, ci) => (
            <div key={ci} className="flex flex-col gap-[3px]">
              {col.map((cell) => (
                <span
                  key={cell.key}
                  title={
                    cell.future
                      ? undefined
                      : `${cell.date.toLocaleDateString()} · ${cell.n} episode${cell.n === 1 ? "" : "s"}`
                  }
                  className={`h-3 w-3 animate-pop rounded-[3px] ${cell.future ? "opacity-0" : ""}`}
                  style={{
                    animationDelay: `${ci * 18}ms`,
                    background: cell.n
                      ? `color-mix(in srgb, var(--color-sumi) ${20 + level(cell.n) * 20}%, transparent)`
                      : "var(--color-paper)",
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-1 flex items-center justify-end gap-1.5 text-[0.62rem] text-mute">
          less
          {[0, 1, 2, 3, 4].map((l) => (
            <span
              key={l}
              className="h-3 w-3 rounded-[3px]"
              style={{
                background: l
                  ? `color-mix(in srgb, var(--color-sumi) ${20 + l * 20}%, transparent)`
                  : "var(--color-paper)",
              }}
            />
          ))}
          more
        </div>
      </div>
    </div>
  );
}
