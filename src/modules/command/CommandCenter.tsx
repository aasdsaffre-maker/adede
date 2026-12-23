import { Link } from "@tanstack/react-router";
import {
  Activity,
  AlarmClock,
  Bell,
  BrainCircuit,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Clock,
  Database,
  Flag,
  History,
  Info,
  ListChecks,
  Play,
  Radar,
  Sparkles,
  Target,
  UserRound,
  Zap,
  type LucideIcon,
} from "lucide-react";

import { AiEye } from "@/components/jarvis/AiEye";
import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { MetricWidget } from "@/components/jarvis/MetricWidget";
import { StatusDot } from "@/components/jarvis/StatusDot";
import { SystemStatusList } from "@/components/shell/SystemStatusList";
import { Button } from "@/components/ui/button";
import { TARGET_GRADE_PERCENT } from "@/config/study";
import { useI18n } from "@/i18n/I18nProvider";
import { useAssistant } from "@/lib/assistant-context";
import { useAuth } from "@/lib/auth-context";
import type { ModulePath } from "@/modules/registry";

import { useDashboardData, type DashboardItem } from "./dashboard-data";
import { LiveClock } from "./LiveClock";

function ItemList({ items }: { items: DashboardItem[] }) {
  return (
    <ul className="flex flex-col divide-y divide-border">
      {items.map((item) => (
        <li key={item.id} className="py-2 text-sm">
          <p className="truncate text-foreground">{item.title}</p>
          <p className="truncate text-xs text-muted-foreground">{item.detail}</p>
        </li>
      ))}
    </ul>
  );
}

function ListWidget({
  title,
  icon,
  items,
  emptyTitle,
  emptyHint,
}: {
  title: string;
  icon: LucideIcon;
  items: DashboardItem[];
  emptyTitle: string;
  emptyHint: string;
}) {
  return (
    <HoloPanel title={title} icon={icon}>
      {items.length > 0 ? <ItemList items={items} /> : <EmptyState icon={icon} title={emptyTitle} hint={emptyHint} />}
    </HoloPanel>
  );
}

export function CommandCenter() {
  const { t, locale } = useI18n();
  const data = useDashboardData(locale);
  const { eyeState, aiConfigured } = useAssistant();
  const { user, profile } = useAuth();
  const profileName =
    data.displayName.trim() ||
    profile?.display_name?.trim() ||
    user?.email?.split("@")[0] ||
    t.header.guest;
  const targetGrade = data.targetGradePercent || TARGET_GRADE_PERCENT;

  const quickActions: { label: string; to: ModulePath; icon: LucideIcon }[] = [
    { label: t.dashboard.actionStudy, to: "/focus", icon: Play },
    { label: t.dashboard.actionMission, to: "/mission-control", icon: Target },
    { label: t.dashboard.actionSubjects, to: "/subjects", icon: Database },
    { label: t.dashboard.actionExam, to: "/exams", icon: ClipboardCheck },
    { label: t.dashboard.actionAsk, to: "/intelligence", icon: BrainCircuit },
    { label: t.dashboard.actionPerformance, to: "/performance", icon: Activity },
  ];

  return (
    <div className="flex flex-col gap-4 lg:gap-5">
      {/* Welcome + AI eye */}
      <section className="holo-panel grid gap-6 overflow-hidden p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="min-w-0">
          <p className="hud-label text-primary">{t.modules.command.name}</p>
          <h1 className="mt-2 text-2xl font-semibold leading-snug text-foreground sm:text-4xl">
            {t.dashboard.welcome}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            {t.dashboard.welcomeBody}
          </p>

          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <div className="min-w-0 sm:col-span-1">
              <p className="hud-label mb-2 flex items-center gap-2">
                <Clock className="size-4 text-primary" aria-hidden />
                {t.dashboard.dateTime}
              </p>
              <LiveClock />
            </div>
            <div className="min-w-0">
              <p className="hud-label mb-2 flex items-center gap-2">
                <Radar className="size-4 text-primary" aria-hidden />
                {t.dashboard.studyStatus}
              </p>
              <p className="flex items-center gap-2 text-sm text-foreground">
                <StatusDot tone={data.activeSession ? "ok" : "off"} />
                {data.activeSession ? data.activeSession.title : t.dashboard.studyStatusIdle}
              </p>
            </div>
            <div className="min-w-0">
              <p className="hud-label mb-2 flex items-center gap-2">
                <UserRound className="size-4 text-primary" aria-hidden />
                {t.dashboard.profile}
              </p>
              <p className="text-sm text-foreground">{profileName}</p>
              <p className="text-xs text-muted-foreground">
                {user
                  ? user.email
                  : locale === "ar"
                    ? "الحفظ المحلي نشط"
                    : "Local device saving active"}
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col items-center gap-3">
          <AiEye state={eyeState} label={t.eye.label} className="size-44 sm:size-56" />
          <p role="status" className="flex items-center gap-2 text-sm text-foreground">
            <span className="hud-label">{t.dashboard.aiState}</span>
            <StatusDot
              tone={
                eyeState === "error"
                  ? "down"
                  : eyeState !== "idle" || aiConfigured
                    ? "ok"
                    : "off"
              }
            />
            {t.eye[eyeState]}
          </p>
          <p className="max-w-56 text-center text-xs leading-relaxed text-muted-foreground">
            {aiConfigured
              ? locale === "ar"
                ? "المساعد الذكي جاهز للاستجابة."
                : "AI assistant is connected and ready."
              : t.eye.standbyNote}
          </p>
          <Button asChild className="shadow-glow h-11 gap-2 bg-primary px-5 text-primary-foreground hover:bg-primary-glow">
            <Link to="/intelligence">
              <Sparkles className="size-4" aria-hidden />
              {t.dashboard.actionAsk}
            </Link>
          </Button>
        </div>
      </section>

      <p className="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-xl border border-border bg-surface/60 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
        <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
        <span>{t.dashboard.dataNotice}</span>
      </p>

      {/* Key metrics */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricWidget
          title={t.dashboard.targetGrade}
          icon={Flag}
          value={`${targetGrade}%`}
          note={t.dashboard.targetGradeNote}
          emptyNote={t.dashboard.targetGradeNote}
        />
        <MetricWidget
          title={t.dashboard.daysToExam}
          icon={CalendarClock}
          value={data.daysToNextExam === null ? null : String(data.daysToNextExam)}
          emptyNote={t.dashboard.daysToExamEmpty}
        />
        <MetricWidget
          title={t.dashboard.missionCompletion}
          icon={Target}
          value={data.missionCompletionPercent === null ? null : `${data.missionCompletionPercent}%`}
          emptyNote={t.dashboard.missionCompletionEmpty}
        />
        <HoloPanel title={t.dashboard.tasks} icon={ListChecks}>
          <dl className="grid grid-cols-3 gap-2">
            {(
              [
                [t.dashboard.tasksToday, data.tasks?.today],
                [t.dashboard.tasksCompleted, data.tasks?.completed],
                [t.dashboard.tasksPending, data.tasks?.pending],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="min-w-0 rounded-lg border border-border bg-surface/50 p-2 text-center">
                <dd
                  className={
                    value === undefined
                      ? "font-mono text-2xl text-muted-foreground"
                      : "font-mono text-2xl font-semibold text-primary"
                  }
                >
                  {value ?? "—"}
                </dd>
                <dt className="mt-1 truncate text-xs text-muted-foreground">{label}</dt>
              </div>
            ))}
          </dl>
          {data.tasks === null ? (
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t.dashboard.tasksEmpty}</p>
          ) : null}
        </HoloPanel>
      </div>

      {/* Quick actions */}
      <HoloPanel title={t.dashboard.quickActions} icon={Zap}>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
          {quickActions.map((action) => (
            <Link
              key={action.to}
              to={action.to}
              className="group flex min-h-20 min-w-0 flex-col items-start justify-between gap-2 rounded-lg border border-border bg-surface/50 p-3 text-sm font-medium text-foreground transition-colors hover:border-primary/50 hover:bg-primary/10"
            >
              <action.icon className="size-5 shrink-0 text-primary transition-transform group-hover:scale-110" aria-hidden />
              <span className="leading-snug">{action.label}</span>
            </Link>
          ))}
        </div>
      </HoloPanel>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <HoloPanel title={t.dashboard.nextSession} icon={AlarmClock}>
          {data.nextSession ? (
            <ItemList items={[data.nextSession]} />
          ) : (
            <EmptyState icon={AlarmClock} title={t.dashboard.nextSessionEmpty} hint={t.dashboard.nextSessionHint} />
          )}
        </HoloPanel>
        <ListWidget
          title={t.dashboard.recentActivity}
          icon={History}
          items={data.recentActivity}
          emptyTitle={t.dashboard.recentActivityEmpty}
          emptyHint={t.dashboard.recentActivityHint}
        />
        <ListWidget
          title={t.dashboard.revisionAlerts}
          icon={Radar}
          items={data.revisionAlerts}
          emptyTitle={t.dashboard.revisionAlertsEmpty}
          emptyHint={t.dashboard.revisionAlertsHint}
        />
        <ListWidget
          title={t.dashboard.upcomingExams}
          icon={CalendarDays}
          items={data.upcomingExams}
          emptyTitle={t.dashboard.upcomingExamsEmpty}
          emptyHint={t.dashboard.upcomingExamsHint}
        />
        <ListWidget
          title={t.dashboard.notifications}
          icon={Bell}
          items={data.notifications}
          emptyTitle={t.dashboard.notificationsEmpty}
          emptyHint={t.dashboard.notificationsHint}
        />
        <HoloPanel title={t.status.title} icon={Activity}>
          <SystemStatusList />
        </HoloPanel>
      </div>
    </div>
  );
}
