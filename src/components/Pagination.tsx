import { IconChevronLeft, IconChevronRight } from "./Icons";

function pages(current: number, last: number): (number | "…")[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1);
  const set = new Set([1, last, current, current - 1, current + 1]);
  const sorted = [...set].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("…");
    out.push(p);
  });
  return out;
}

export default function Pagination({
  page,
  last,
  onChange,
}: {
  page: number;
  last: number;
  onChange: (p: number) => void;
}) {
  if (last <= 1) return null;
  return (
    <nav className="mt-14 flex items-center justify-center gap-1.5" aria-label="Pagination">
      <button
        className="btn btn-ghost h-10 w-10 px-0"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        aria-label="Previous page"
      >
        <IconChevronLeft />
      </button>
      {pages(page, last).map((p, i) =>
        p === "…" ? (
          <span key={`g${i}`} className="w-6 text-center text-mute">
            …
          </span>
        ) : (
          <button
            key={p}
            onClick={() => onChange(p)}
            aria-current={p === page ? "page" : undefined}
            className={`h-10 min-w-10 rounded-full px-3 text-sm tabular-nums transition ${
              p === page ? "bg-sumi text-washi" : "text-sumi-2 hover:bg-paper"
            }`}
          >
            {p}
          </button>
        ),
      )}
      <button
        className="btn btn-ghost h-10 w-10 px-0"
        disabled={page >= last}
        onClick={() => onChange(page + 1)}
        aria-label="Next page"
      >
        <IconChevronRight />
      </button>
    </nav>
  );
}
