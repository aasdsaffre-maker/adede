import { cn } from "@/lib/utils";

export type StatusTone = "ok" | "down" | "pending" | "off";

const toneClass: Record<StatusTone, string> = {
  ok: "bg-success shadow-[0_0_8px_var(--success)]",
  down: "bg-destructive shadow-[0_0_8px_var(--destructive)]",
  pending: "bg-warning",
  off: "bg-muted-foreground/50",
};

export function StatusDot({ tone, className }: { tone: StatusTone; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", toneClass[tone], className)} />;
}
