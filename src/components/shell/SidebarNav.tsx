import { Link, useRouterState } from "@tanstack/react-router";

import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { MODULES, findModuleByPath } from "@/modules/registry";

export function SidebarNav({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const activeId = findModuleByPath(pathname)?.id;

  return (
    <nav aria-label={t.nav.label} className="flex flex-col gap-1">
      <p className="hud-label px-3 pb-2">{t.nav.modules}</p>
      {MODULES.map((module) => {
        const active = module.id === activeId;
        const Icon = module.icon;
        return (
          <Link
            key={module.id}
            to={module.path}
            {...(onNavigate ? { onClick: onNavigate } : {})}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group relative grid min-h-11 grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border px-3 py-2 text-sm transition-colors",
              active
                ? "shadow-glow border-primary/40 bg-primary/10 text-foreground"
                : "border-transparent text-muted-foreground hover:border-border hover:bg-accent/50 hover:text-foreground",
            )}
          >
            {active ? (
              <span aria-hidden className="absolute inset-y-2 start-0 w-0.5 rounded-full bg-primary" />
            ) : null}
            <Icon className={cn("size-5 shrink-0", active ? "text-primary" : "group-hover:text-primary")} aria-hidden />
            <span className="truncate font-medium">{t.modules[module.id].name}</span>
            <span dir="ltr" className={cn("font-mono text-[0.6875rem]", active ? "text-primary" : "text-muted-foreground/70")}>
              {module.code}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
