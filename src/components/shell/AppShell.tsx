import { useRouterState } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { useI18n } from "@/i18n/I18nProvider";

import { BrandMark } from "./BrandMark";
import { Header } from "./Header";
import { UserMenu } from "./HeaderMenus";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { MobileNav } from "./MobileNav";
import { SidebarNav } from "./SidebarNav";
import { SystemStatusList } from "./SystemStatusList";

/** Shared application frame: sidebar on desktop, header everywhere, tab bar + drawer on small screens. */
export function AppShell({ children }: { children: ReactNode }) {
  const { t, dir } = useI18n();
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  return (
    <div className="flex min-h-dvh">
      <a
        href="#main-content"
        className="sr-only z-50 rounded-md bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        {t.common.skipToContent}
      </a>

      <aside className="sticky top-0 hidden h-dvh w-68 shrink-0 flex-col gap-6 overflow-y-auto border-e border-sidebar-border bg-sidebar/80 p-4 backdrop-blur-xl lg:flex">
        <div className="px-1 pt-1">
          <BrandMark />
        </div>
        <SidebarNav />
        <div className="mt-auto rounded-xl border border-border bg-surface/60 p-3">
          <p className="hud-label mb-1">{t.status.title}</p>
          <SystemStatusList showNote={false} />
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMenu={() => setMenuOpen(true)} />
        <main id="main-content" className="flex-1 px-4 pb-28 pt-5 sm:px-6 lg:px-8 lg:pb-10 lg:pt-8">
          <div key={pathname} className="page-enter mx-auto w-full max-w-7xl">
            {children}
          </div>
        </main>
      </div>

      <MobileNav onMore={() => setMenuOpen(true)} />

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent
          side={dir === "rtl" ? "right" : "left"}
          className="flex w-[86vw] max-w-sm flex-col gap-5 overflow-y-auto border-sidebar-border bg-sidebar p-4"
        >
          <SheetTitle className="sr-only">{t.nav.menu}</SheetTitle>
          <SheetDescription className="sr-only">{t.nav.allModules}</SheetDescription>
          <div className="pe-10">
            <BrandMark />
          </div>
          <SidebarNav onNavigate={() => setMenuOpen(false)} />
          <div className="flex items-center gap-2">
            <LanguageSwitcher />
            <UserMenu />
          </div>
          <div className="rounded-xl border border-border bg-surface/60 p-3">
            <p className="hud-label mb-1">{t.status.title}</p>
            <SystemStatusList />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
