import { Link, useRouterState } from "@tanstack/react-router";
import { LayoutGrid } from "lucide-react";

import { useI18n } from "@/i18n/I18nProvider";
import { cn } from "@/lib/utils";
import { MODULES, findModuleByPath, type ModuleId } from "@/modules/registry";

const PRIMARY: readonly ModuleId[] = ["command", "mission", "focus", "intelligence"];

const itemClass =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 text-[0.6875rem] font-medium transition-colors";

/** Bottom tab bar for phones and tablets: four core modules plus "More" for the full list. */
export function MobileNav({ onMore }: { onMore: () => void }) {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const activeId = findModuleByPath(pathname)?.id;
  const moreActive = activeId !== undefined && !PRIMARY.includes(activeId);

  return (
    <nav
      aria-label={t.nav.label}
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto grid max-w-2xl grid-cols-5 gap-1 px-2 py-1">
        {MODULES.filter((module) => PRIMARY.includes(module.id)).map((module) => {
          const active = module.id === activeId;
          const Icon = module.icon;
          return (
            <Link
              key={module.id}
              to={module.path}
              aria-current={active ? "page" : undefined}
              className={cn(itemClass, active ? "bg-primary/10 text-primary" : "text-muted-foreground")}
            >
              <Icon className="size-5 shrink-0" aria-hidden />
              <span className="w-full truncate text-center">{t.modules[module.id].name}</span>
            </Link>
          );
        })}
        <button
          type="button"
          onClick={onMore}
          className={cn(itemClass, moreActive ? "bg-primary/10 text-primary" : "text-muted-foreground")}
        >
          <LayoutGrid className="size-5 shrink-0" aria-hidden />
          <span className="w-full truncate text-center">{t.nav.more}</span>
        </button>
      </div>
    </nav>
  );
}
