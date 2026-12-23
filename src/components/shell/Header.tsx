import { Link, useRouterState } from "@tanstack/react-router";
import { ChevronRight, Menu, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { findModuleByPath } from "@/modules/registry";

import { BrandMark } from "./BrandMark";
import { CommandSearch } from "./CommandSearch";
import { NotificationCenter, SystemStatusButton, UserMenu } from "./HeaderMenus";
import { LanguageSwitcher } from "./LanguageSwitcher";

function Breadcrumbs() {
  const { t } = useI18n();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const current = findModuleByPath(pathname);

  return (
    <nav aria-label={t.header.breadcrumb} className="min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-sm">
        <li className="shrink-0">
          <Link to="/" className="text-muted-foreground transition-colors hover:text-primary">
            {t.brand.short}
          </Link>
        </li>
        {current ? (
          <>
            <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" aria-hidden />
            <li aria-current="page" className="truncate font-medium text-foreground">
              {t.modules[current.id].name}
            </li>
          </>
        ) : null}
      </ol>
    </nav>
  );
}

export function Header({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { t } = useI18n();

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/80 backdrop-blur-xl">
      <div className="grid h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-4 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={t.nav.openMenu}
            onClick={onOpenMenu}
            className="size-10 shrink-0 border-border bg-transparent text-foreground hover:bg-accent lg:hidden"
          >
            <Menu className="size-5" aria-hidden />
          </Button>
          <div className="min-w-0 lg:hidden">
            <BrandMark compact />
          </div>
          <div className="hidden min-w-0 lg:block">
            <Breadcrumbs />
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <CommandSearch />
          <div className="hidden xl:block">
            <SystemStatusButton />
          </div>
          <div className="hidden sm:block">
            <LanguageSwitcher />
          </div>
          <NotificationCenter />
          <Button
            asChild
            className="shadow-glow hidden h-10 gap-2 bg-primary px-3 text-primary-foreground hover:bg-primary-glow md:inline-flex"
          >
            <Link to="/intelligence">
              <Sparkles className="size-4" aria-hidden />
              {t.header.assistant}
            </Link>
          </Button>
          <div className="hidden sm:block">
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
