import {
  Activity,
  Award,
  BookOpen,
  Clock,
  Printer,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { useMemo } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { MetricWidget } from "@/components/jarvis/MetricWidget";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/i18n/I18nProvider";
import { useStudyData } from "@/lib/study-store";
import { cn } from "@/lib/utils";
import { getModule } from "@/modules/registry";

export function PerformanceLabModule() {
  const { t, locale } = useI18n();
  const module = getModule("performance");
  const { subjects, lessons, studySessions, examAttempts, tasks, profile } = useStudyData();
  const copy = locale === "ar" ? AR : EN;

  const targetGrade = profile.target_grade_percent ?? 93;
  const completedSessions = useMemo(
    () => studySessions.filter((s) => s.status === "completed"),
    [studySessions],
  );
  const totalMinutes = useMemo(
    () => Math.round(completedSessions.reduce((sum, s) => sum + s.actual_seconds, 0) / 60),
    [completedSessions],
  );
  const completedLessons = useMemo(
    () => lessons.filter((l) => l.completed).length,
    [lessons],
  );
  const scoredExams = useMemo(
    () => examAttempts.filter((a) => a.score_percent !== null),
    [examAttempts],
  );
  const examAvg = useMemo(() => {
    if (scoredExams.length === 0) return null;
    return Math.round(
      scoredExams.reduce((sum, e) => sum + (e.score_percent ?? 0), 0) / scoredExams.length,
    );
  }, [scoredExams]);

  // Last 14 days study minutes chart
  const dailyData = useMemo(() => {
    const map = new Map<string, number>();
    const out: Array<{ date: string; label: string; minutes: number }> = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      map.set(iso, 0);
      out.push({ date: iso, label: iso.slice(5), minutes: 0 });
    }
    for (const s of completedSessions) {
      const key = (s.ended_at ?? s.started_at).slice(0, 10);
      if (map.has(key)) {
        map.set(key, (map.get(key) ?? 0) + Math.round(s.actual_seconds / 60));
      }
    }
    return out.map((entry) => ({ ...entry, minutes: map.get(entry.date) ?? 0 }));
  }, [completedSessions]);

  // Study time & progress by subject
  const subjectStats = useMemo(() => {
    return subjects.map((subject) => {
      const subLessons = lessons.filter((l) => l.subject_id === subject.id);
      const subDone = subLessons.filter((l) => l.completed).length;
      const pct = subLessons.length > 0 ? Math.round((subDone / subLessons.length) * 100) : 0;
      const mins = Math.round(
        completedSessions
          .filter((s) => s.subject_id === subject.id)
          .reduce((sum, s) => sum + s.actual_seconds, 0) / 60,
      );
      const subExams = scoredExams.filter((e) => e.subject_id === subject.id);
      const avgScore =
        subExams.length > 0
          ? Math.round(
              subExams.reduce((sum, e) => sum + (e.score_percent ?? 0), 0) / subExams.length,
            )
          : null;
      return { id: subject.id, name: subject.name, minutes: mins, progress: pct, avgScore };
    });
  }, [subjects, lessons, completedSessions, scoredExams]);

  // 70-day activity heatmap strictly from recorded activity
  const heatmap = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of completedSessions) {
      const k = (s.ended_at ?? s.started_at).slice(0, 10);
      counts.set(k, (counts.get(k) ?? 0) + Math.max(1, Math.round(s.actual_seconds / 900)));
    }
    for (const task of tasks) {
      if (task.completed_at) {
        const k = task.completed_at.slice(0, 10);
        counts.set(k, (counts.get(k) ?? 0) + 1);
      }
    }
    for (const ex of examAttempts) {
      if (ex.completed_at) {
        const k = ex.completed_at.slice(0, 10);
        counts.set(k, (counts.get(k) ?? 0) + 2);
      }
    }
    const days: Array<{ date: string; level: number }> = [];
    for (let i = 69; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const count = counts.get(iso) ?? 0;
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : 3;
      days.push({ date: iso, level });
    }
    return days;
  }, [completedSessions, tasks, examAttempts]);

  const strengths = subjectStats.filter(
    (s) => (s.avgScore !== null && s.avgScore >= targetGrade) || s.progress >= 75,
  );
  const weaknesses = subjectStats.filter(
    (s) => (s.avgScore !== null && s.avgScore < targetGrade) || (s.progress < 40 && s.minutes > 0),
  );

  const hasAnyData =
    completedSessions.length > 0 || scoredExams.length > 0 || completedLessons > 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeader
          title={t.modules.performance.name}
          description={t.modules.performance.description}
          icon={module.icon}
          code={module.code}
          badge={
            <Badge variant="outline" className="border-primary/40 text-primary">
              {copy.target}: {targetGrade}%
            </Badge>
          }
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => window.print()}
          className="h-10 gap-2 border-border bg-transparent text-foreground print:hidden"
        >
          <Printer className="size-4 text-primary" aria-hidden />
          {copy.exportPdf}
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricWidget
          title={copy.totalTime}
          icon={Clock}
          value={totalMinutes > 0 ? `${totalMinutes} ${copy.min}` : null}
          emptyNote={copy.noSessions}
        />
        <MetricWidget
          title={copy.sessionsCount}
          icon={Activity}
          value={completedSessions.length > 0 ? String(completedSessions.length) : null}
          emptyNote={copy.noSessions}
        />
        <MetricWidget
          title={copy.completedLessons}
          icon={BookOpen}
          value={lessons.length > 0 ? `${completedLessons}/${lessons.length}` : null}
          emptyNote={copy.noLessons}
        />
        <MetricWidget
          title={copy.examAverage}
          icon={Award}
          value={examAvg !== null ? `${examAvg}%` : null}
          {...(examAvg !== null ? { note: `${copy.target}: ${targetGrade}%` } : {})}
          emptyNote={copy.noExams}
        />
      </div>

      {!hasAnyData ? (
        <HoloPanel>
          <EmptyState icon={Activity} title={copy.emptyTitle} hint={copy.emptyHint} />
        </HoloPanel>
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-2">
            <HoloPanel title={copy.dailyChart} icon={Clock}>
              <div className="h-64 w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={dailyData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                    <XAxis dataKey="label" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "rgba(56,189,248,0.4)",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="minutes"
                      stroke="#38bdf8"
                      fill="rgba(56,189,248,0.2)"
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </HoloPanel>

            <HoloPanel title={copy.subjectChart} icon={Target}>
              {subjectStats.length === 0 ? (
                <EmptyState icon={BookOpen} title={copy.noSubjects} hint={copy.emptyHint} />
              ) : (
                <div className="h-64 w-full" dir="ltr">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={subjectStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                      <XAxis dataKey="name" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <YAxis tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "rgba(56,189,248,0.4)",
                        }}
                      />
                      <Bar dataKey="minutes" fill="#38bdf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </HoloPanel>
          </div>

          <HoloPanel title={copy.heatmapTitle} icon={Activity}>
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-14" dir="ltr">
              {heatmap.map((cell) => (
                <div
                  key={cell.date}
                  title={cell.date}
                  className={cn(
                    "aspect-square rounded-sm border border-border/50",
                    cell.level === 0 && "bg-surface/40",
                    cell.level === 1 && "bg-primary/25",
                    cell.level === 2 && "bg-primary/55",
                    cell.level === 3 && "bg-primary",
                  )}
                />
              ))}
            </div>
            <p className="mt-3 text-xs text-muted-foreground">{copy.heatmapHint}</p>
          </HoloPanel>

          <div className="grid gap-4 md:grid-cols-2">
            <HoloPanel title={copy.strengthsTitle} icon={TrendingUp}>
              {strengths.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.notEnoughData}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {strengths.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-success/30 bg-success/10 px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">{item.name}</span>
                      <span className="font-mono text-xs text-success">
                        {item.avgScore !== null ? `${item.avgScore}%` : `${item.progress}%`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </HoloPanel>

            <HoloPanel title={copy.weaknessesTitle} icon={TrendingDown}>
              {weaknesses.length === 0 ? (
                <p className="text-sm text-muted-foreground">{copy.notEnoughData}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {weaknesses.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-sm"
                    >
                      <span className="text-foreground">{item.name}</span>
                      <span className="font-mono text-xs text-warning">
                        {item.avgScore !== null ? `${item.avgScore}%` : `${item.progress}%`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </HoloPanel>
          </div>
        </>
      )}
    </div>
  );
}

const EN = {
  target: "Target",
  exportPdf: "Export PDF",
  totalTime: "Total study time",
  sessionsCount: "Completed sessions",
  completedLessons: "Completed lessons",
  examAverage: "Exam average",
  min: "min",
  noSessions: "No completed sessions yet",
  noLessons: "No lessons added yet",
  noExams: "No scored exams yet",
  noSubjects: "No subjects yet",
  emptyTitle: "No analytics data yet",
  emptyHint: "Complete study sessions, lessons, or exams to generate real charts.",
  dailyChart: "Study minutes (last 14 days)",
  subjectChart: "Study minutes by subject",
  heatmapTitle: "Activity heatmap (last 70 days)",
  heatmapHint: "Darker squares indicate more recorded study sessions, tasks, or exams on that day.",
  strengthsTitle: "Strengths",
  weaknessesTitle: "Needs attention",
  notEnoughData: "Not enough recorded data yet.",
};

const AR = {
  target: "الهدف",
  exportPdf: "تصدير PDF",
  totalTime: "إجمالي وقت الدراسة",
  sessionsCount: "الجلسات المكتملة",
  completedLessons: "الدروس المنجزة",
  examAverage: "متوسط الاختبارات",
  min: "دقيقة",
  noSessions: "لا توجد جلسات مكتملة بعد",
  noLessons: "لم تُضف دروس بعد",
  noExams: "لا توجد نتائج اختبارات بعد",
  noSubjects: "لا توجد مواد بعد",
  emptyTitle: "لا توجد بيانات تحليلية بعد",
  emptyHint: "أكمل جلسات دراسة أو دروس أو اختبارات لتظهر الرسوم البيانية الحقيقية.",
  dailyChart: "دقائق الدراسة (آخر 14 يومًا)",
  subjectChart: "دقائق الدراسة حسب المادة",
  heatmapTitle: "خريطة النشاط (آخر 70 يومًا)",
  heatmapHint: "المربعات الأغمق تعكس نشاطًا دراسيًا أكبر مسجلًا في ذلك اليوم.",
  strengthsTitle: "نقاط القوة",
  weaknessesTitle: "تحتاج إلى تركيز",
  notEnoughData: "لا توجد بيانات مسجلة كافية بعد.",
};
