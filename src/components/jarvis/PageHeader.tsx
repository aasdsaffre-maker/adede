import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

interface PageHeaderProps {
  title: string;
  description: string;
  icon: LucideIcon;
  code: string;
  badge?: ReactNode;
}

export function PageHeader({ title, description, icon: Icon, code, badge }: PageHeaderProps) {
  return (
    <header className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-4">
      <div className="shadow-glow flex size-12 shrink-0 items-center justify-center rounded-xl border border-primary/40 bg-primary/10 text-primary sm:size-14">
        <Icon className="size-6 sm:size-7" aria-hidden />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span dir="ltr" className="font-mono text-xs text-primary">
            MOD-{code}
          </span>
          {badge}
        </div>
        <h1 className="mt-1 text-2xl font-semibold text-foreground sm:text-3xl">{title}</h1>
        <p className="mt-1 text-sm leading-relaxed text-muted-foreground sm:text-base">{description}</p>
      </div>
    </header>
  );
}
