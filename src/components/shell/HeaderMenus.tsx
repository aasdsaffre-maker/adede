import { Link, useNavigate } from "@tanstack/react-router";
import { Bell, LogOut, Settings, UserRound } from "lucide-react";
import { useState } from "react";

import { AuthForm } from "@/components/auth/AuthForm";
import { ConfirmDialog } from "@/components/jarvis/ConfirmDialog";
import { EmptyState } from "@/components/jarvis/EmptyState";
import { StatusDot } from "@/components/jarvis/StatusDot";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useI18n } from "@/i18n/I18nProvider";
import { useAuth } from "@/lib/auth-context";

import { useSystemStatus } from "@/hooks/use-system-status";
import { buildRealNotifications } from "@/lib/notifications";
import { useStudyData } from "@/lib/study-store";
import { SystemStatusList } from "./SystemStatusList";

const iconButton =
  "size-10 shrink-0 border-border bg-transparent text-foreground hover:bg-accent";

export function NotificationCenter() {
  const { t, locale } = useI18n();
  const data = useStudyData();
  const items = buildRealNotifications(data, locale);
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label={t.header.notifications}
          className={`${iconButton} relative`}
        >
          <Bell className="size-4" aria-hidden />
          {items.length > 0 ? (
            <span className="absolute -end-1 -top-1 flex size-4 items-center justify-center rounded-full bg-primary font-mono text-[0.625rem] font-semibold text-primary-foreground">
              {items.length > 9 ? "9+" : items.length}
            </span>
          ) : null}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] border-primary/30">
        <p className="hud-label mb-3">{t.header.notifications}</p>
        {items.length > 0 ? (
          <ul className="flex max-h-72 flex-col divide-y divide-border overflow-y-auto">
            {items.map((item) => (
              <li key={item.id}>
                <Link
                  to={item.to}
                  className="block rounded-md py-2 text-sm transition-colors hover:bg-accent/50"
                >
                  <p className="truncate font-medium text-foreground">{item.title}</p>
                  <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={Bell}
            title={t.header.notificationsEmpty}
            hint={t.header.notificationsEmptyHint}
          />
        )}
      </PopoverContent>
    </Popover>
  );
}

export function SystemStatusButton() {
  const { t } = useI18n();
  const { network } = useSystemStatus();
  const tone = network === "online" ? "ok" : network === "offline" ? "down" : "pending";
  const text =
    network === "online" ? t.status.summaryOnline : network === "offline" ? t.status.summaryOffline : t.status.checking;
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          aria-label={t.status.title}
          className="h-10 gap-2 border-border bg-transparent px-3 text-sm text-foreground hover:bg-accent"
        >
          <StatusDot tone={tone} />
          <span>{text}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 max-w-[calc(100vw-2rem)] border-primary/30">
        <p className="hud-label mb-1">{t.status.title}</p>
        <SystemStatusList />
      </PopoverContent>
    </Popover>
  );
}

export function UserMenu() {
  const { t } = useI18n();
  const { user, profile, signOut } = useAuth();
  const studyData = useStudyData();
  const navigate = useNavigate();
  const [authOpen, setAuthOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const name =
    studyData.profile.display_name?.trim() ||
    profile?.display_name?.trim() ||
    user?.email?.split("@")[0] ||
    t.header.guest;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="outline" size="icon" aria-label={t.header.profile} className={iconButton}>
            <UserRound className="size-4" aria-hidden />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64 border-primary/30">
          {user ? (
            <>
              <DropdownMenuLabel className="flex flex-col gap-0.5">
                <span className="text-sm text-foreground">{name}</span>
                <span dir="ltr" className="truncate text-xs font-normal text-muted-foreground">{user.email}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild className="min-h-10 gap-2">
                <Link to="/settings">
                  <Settings className="size-4 text-primary" aria-hidden />
                  {t.header.openSettings}
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="min-h-10 gap-2 text-destructive focus:text-destructive"
                onSelect={(event) => {
                  event.preventDefault();
                  setConfirmOpen(true);
                }}
              >
                <LogOut className="size-4" aria-hidden />
                {t.auth.signOut}
              </DropdownMenuItem>
            </>
          ) : (
            <>
              <DropdownMenuLabel className="flex flex-col gap-0.5">
                <span className="text-sm text-foreground">{t.header.guest}</span>
                <span className="text-xs font-normal text-muted-foreground">{t.header.guestHint}</span>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="min-h-10 gap-2 bg-primary/10 text-primary focus:text-primary"
                onSelect={(event) => {
                  event.preventDefault();
                  setAuthOpen(true);
                }}
              >
                <UserRound className="size-4" aria-hidden />
                {t.auth.signIn}
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="min-h-10 gap-2">
                <Link to="/settings">
                  <Settings className="size-4 text-primary" aria-hidden />
                  {t.header.openSettings}
                </Link>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <Dialog open={authOpen} onOpenChange={setAuthOpen}>
        <DialogContent className="max-w-sm border-primary/30 bg-background">
          <DialogHeader>
            <DialogTitle>{t.auth.title}</DialogTitle>
            <DialogDescription>{t.auth.body}</DialogDescription>
          </DialogHeader>
          <AuthForm onSuccess={() => setAuthOpen(false)} />
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={t.auth.signOutConfirmTitle}
        description={t.auth.signOutConfirmBody}
        confirmLabel={t.auth.signOut}
        onConfirm={() => {
          setConfirmOpen(false);
          void signOut().then(() => navigate({ to: "/" }));
        }}
      />
    </>
  );
}
