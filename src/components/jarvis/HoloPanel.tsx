import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface HoloPanelProps {
  title?: string;
  icon?: LucideIcon;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}

/** Glass HUD container shared by every widget and page section. */
export function HoloPanel({ title, icon: Icon, action, className, children }: HoloPanelProps) {
  return (
    <section className={cn("holo-panel flex min-w-0 flex-col p-4 sm:p-5", className)}>
      {title ? (
        <header className="mb-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 className="hud-label flex min-w-0 items-center gap-2">
            {Icon ? <Icon className="size-4 shrink-0 text-primary" aria-hidden /> : null}
            <span className="truncate">{title}</span>
          </h2>
          {action ? <div className="shrink-0">{action}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
