import type { LucideIcon } from "lucide-react";

import { HoloPanel } from "./HoloPanel";

interface MetricWidgetProps {
  title: string;
  icon: LucideIcon;
  /** Formatted value from saved data, or null when nothing is saved. */
  value: string | null;
  /** Caption under a real value. */
  note?: string;
  /** Caption shown instead when there is no value. */
  emptyNote: string;
}

export function MetricWidget({ title, icon, value, note, emptyNote }: MetricWidgetProps) {
  return (
    <HoloPanel title={title} icon={icon}>
      <p
        dir="ltr"
        className={
          value === null
            ? "text-start font-mono text-4xl font-medium text-muted-foreground"
            : "text-glow text-start font-mono text-4xl font-semibold text-primary"
        }
      >
        {value ?? "—"}
      </p>
      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {value === null ? emptyNote : note}
      </p>
    </HoloPanel>
  );
}
