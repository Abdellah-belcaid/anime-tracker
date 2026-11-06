import type { ReactNode } from "react";

/** Accessible on/off switch built on a hidden checkbox. */
export default function Switch({
  checked,
  onChange,
  children,
  className = "",
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2.5 text-sm text-sumi-2 select-none ${className}`}>
      <input type="checkbox" className="peer sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span
        aria-hidden
        className={`relative order-last h-5 w-9 shrink-0 rounded-full transition peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ai ${checked ? "bg-shu" : "bg-line"}`}
      >
        <span
          className={`absolute top-0.5 h-4 w-4 rounded-full bg-snow shadow transition-all ${checked ? "left-[1.1rem]" : "left-0.5"}`}
        />
      </span>
      {children}
    </label>
  );
}
