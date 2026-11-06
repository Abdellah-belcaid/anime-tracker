export const STATUSES = ["watching", "planned", "completed", "on_hold", "dropped"] as const;
export type WatchStatus = (typeof STATUSES)[number];

export const STATUS_META: Record<
  WatchStatus,
  { label: string; short: string; jp: string; text: string; bg: string; dot: string; color: string }
> = {
  watching: {
    label: "Watching",
    short: "Watching",
    jp: "視聴中",
    text: "text-ai",
    bg: "bg-ai-soft",
    dot: "bg-ai",
    color: "var(--color-ai)",
  },
  planned: {
    label: "Plan to watch",
    short: "Planned",
    jp: "予定",
    text: "text-kincha",
    bg: "bg-kincha-soft",
    dot: "bg-kincha",
    color: "var(--color-kincha)",
  },
  completed: {
    label: "Completed",
    short: "Completed",
    jp: "完了",
    text: "text-matcha",
    bg: "bg-matcha-soft",
    dot: "bg-matcha",
    color: "var(--color-matcha)",
  },
  on_hold: {
    label: "On hold",
    short: "On hold",
    jp: "保留",
    text: "text-nezumi",
    bg: "bg-nezumi-soft",
    dot: "bg-nezumi",
    color: "var(--color-nezumi)",
  },
  dropped: {
    label: "Dropped",
    short: "Dropped",
    jp: "中断",
    text: "text-shu",
    bg: "bg-shu-soft",
    dot: "bg-shu",
    color: "var(--color-shu)",
  },
};
