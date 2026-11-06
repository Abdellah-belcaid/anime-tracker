import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";

interface Toast {
  id: number;
  message: string;
  action?: { label: string; run: () => void };
}

type Push = (message: string, action?: Toast["action"]) => void;

const Ctx = createContext<Push>(() => undefined);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback<Push>(
    (message, action) => {
      const id = ++seq.current;
      setToasts((t) => [...t.slice(-2), { id, message, action }]);
      setTimeout(() => dismiss(id), action ? 5000 : 2800);
    },
    [dismiss],
  );

  return (
    <Ctx.Provider value={push}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--sab)+6rem)] z-[60] flex flex-col items-center gap-2 px-4 md:bottom-8"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex animate-toast items-center gap-4 rounded-full bg-sumi py-2.5 pr-2.5 pl-5 text-sm text-washi shadow-[0_12px_40px_-12px_rgb(34_32_28/0.5)]"
          >
            <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-shu" />
            <span>{t.message}</span>
            {t.action ? (
              <button
                onClick={() => {
                  t.action!.run();
                  dismiss(t.id);
                }}
                className="rounded-full bg-washi/10 px-3 py-1 text-xs font-medium text-washi transition hover:bg-washi/20"
              >
                {t.action.label}
              </button>
            ) : (
              <span className="w-1" />
            )}
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}

export const useToast = () => useContext(Ctx);
