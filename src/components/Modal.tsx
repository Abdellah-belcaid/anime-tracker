import { useEffect, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { IconX } from "./Icons";

/** Centered dialog on a blurred backdrop. Closes on Escape or a backdrop click; locks page scroll while open. */
export default function Modal({
  onClose,
  children,
  label,
  className = "",
  bare = false,
  sheet = false,
}: {
  onClose: () => void;
  children: ReactNode;
  label: string;
  className?: string;
  /** Skip the paper card (for full-bleed content like the omikuji box). */
  bare?: boolean;
  /** On phones, slide up from the bottom like a native sheet (centered dialog from `sm` up). */
  sheet?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panel.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className={`fixed inset-0 z-[65] grid animate-fade-in overflow-y-auto bg-washi/60 backdrop-blur-md ${
        sheet ? "items-end justify-items-center sm:place-items-center sm:p-4" : "place-items-center p-4"
      }`}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        style={sheet ? { paddingBottom: "calc(var(--sab) + 1.5rem)" } : undefined}
        className={`relative w-full outline-none ${
          sheet
            ? "animate-[sheet-up_0.4s_cubic-bezier(0.22,1,0.36,1)_both] rounded-t-3xl sm:animate-pop sm:rounded-3xl"
            : "animate-pop"
        } ${bare ? "" : `${sheet ? "" : "rounded-3xl"} border border-line bg-kinu p-6 shadow-[0_40px_90px_-30px_rgb(34_32_28/0.45)] sm:p-8`} ${className}`}
      >
        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-3 right-3 z-10 grid h-9 w-9 place-items-center rounded-full text-mute transition hover:bg-paper hover:text-sumi"
        >
          <IconX size={18} />
        </button>
        {children}
      </div>
    </div>,
    document.body,
  );
}
