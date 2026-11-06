import type { ReactNode } from "react";
import { Enso } from "./Brand";

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="card flex flex-col items-center gap-4 px-6 py-14 text-center">
      <span className="font-serif text-4xl text-shu">間</span>
      <div>
        <p className="font-serif text-lg">A quiet pause</p>
        <p className="mt-1 text-sm text-mute">{message}</p>
      </div>
      {onRetry && (
        <button onClick={onRetry} className="btn btn-line">
          Try again
        </button>
      )}
    </div>
  );
}

export function EmptyState({
  title,
  body,
  action,
  glyph,
}: {
  title: string;
  body?: string;
  action?: ReactNode;
  glyph?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      {glyph ? (
        <span className="font-serif text-5xl text-sumi/20">{glyph}</span>
      ) : (
        <Enso size={64} loop={false} className="text-sumi/25" />
      )}
      <div>
        <p className="font-serif text-xl">{title}</p>
        {body && <p className="mx-auto mt-1.5 max-w-sm text-sm text-mute">{body}</p>}
      </div>
      {action}
    </div>
  );
}

export function SectionHeader({ jp, title, aside }: { jp: string; title: string; aside?: ReactNode }) {
  return (
    <div className="relative mb-6 flex items-end justify-between gap-4 border-b border-line pb-3">
      <span aria-hidden className="reveal-line absolute -bottom-px left-0 h-[2px] w-16 rounded-full bg-shu/70" />
      <div className="flex items-baseline gap-3">
        <span className="font-serif text-sm text-shu">{jp}</span>
        <h2 className="font-serif text-2xl tracking-tight sm:text-[1.7rem]">{title}</h2>
      </div>
      {aside}
    </div>
  );
}
