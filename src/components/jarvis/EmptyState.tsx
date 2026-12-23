import { CircleDashed, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface EmptyStateProps {
  title: string;
  hint?: string;
  icon?: LucideIcon;
  className?: string;
}

/** Shown whenever there is no saved data. Never replace this with sample figures. */
export function EmptyState({ title, hint, icon: Icon = CircleDashed, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-4 py-6 text-center",
        className,
      )}
    >
      <Icon className="size-6 text-muted-foreground" aria-hidden />
      <p className="text-sm font-medium text-foreground">{title}</p>
      {hint ? <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">{hint}</p> : null}
    </div>
  );
}
