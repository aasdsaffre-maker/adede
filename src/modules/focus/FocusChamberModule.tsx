import { Coffee, History, NotebookPen, Pause, Play, Square, Timer } from "lucide-react";
import { useMemo, useState } from "react";

import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/I18nProvider";
import { useStudyData } from "@/lib/study-store";
import type { StudySessionRow, StudyStage } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { STAGES } from "@/modules/mission/task-service";
import { getModule } from "@/modules/registry";

import { useFocusTimer } from "./useFocusTimer";

const PRESETS = [15, 25, 45, 60] as const;

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hrs > 0 ? `${pad(hrs)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
}

export function FocusChamberModule() {
  const { t, locale } = useI18n();
  const module = getModule("focus");
  const { subjects, studySessions } = useStudyData();
  const { timer, elapsed, breakElapsed, start, pause, resume, startBreak, end, updateNotes } =
    useFocusTimer();
  const copy = locale === "ar" ? AR : EN;

  const [subjectId, setSubjectId] = useState<string>("none");
  const [stage, setStage] = useState<StudyStage>("understanding");
  const [minutes, setMinutes] = useState<number>(25);
  const [notesDraft, setNotesDraft] = useState<string>("");
  const [summary, setSummary] = useState<StudySessionRow | null>(null);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const completedSessions = useMemo(
    () =>
      studySessions
        .filter((s) => s.status === "completed")
        .sort((a, b) => (b.ended_at ?? b.started_at).localeCompare(a.ended_at ?? a.started_at)),
    [studySessions],
  );

  const totalPlanned = timer ? timer.planned_seconds : minutes * 60;
  const remaining = Math.max(0, totalPlanned - elapsed);
  const pct = totalPlanned > 0 ? Math.min(100, Math.round((elapsed / totalPlanned) * 100)) : 0;

  async function handleStart() {
    const safeMinutes = Math.max(1, Math.min(240, minutes));
    setNotesDraft("");
    await start(subjectId === "none" ? null : subjectId, stage, safeMinutes * 60);
  }

  async function handleEnd() {
    if (notesDraft !== (timer?.notes ?? "")) {
      await updateNotes(notesDraft);
    }
    const result = await end();
    if (result) setSummary(result);
    setNotesDraft("");
  }

  const radius = 84;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - pct / 100);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.focus.name}
        description={t.modules.focus.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge variant="outline" className="border-primary/40 text-primary">
            {timer ? copy.modeLabels[timer.mode] : copy.ready}
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <HoloPanel title={copy.timerTitle} icon={Timer}>
          <div className="flex flex-col items-center gap-6 py-4">
            {/* Holographic progress ring */}
            <div className="relative flex size-56 items-center justify-center sm:size-64">
              <svg className="size-full -rotate-90" viewBox="0 0 200 200" aria-hidden>
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className="text-border"
                  strokeWidth="8"
                />
                <circle
                  cx="100"
                  cy="100"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  className={cn(
                    "transition-all duration-500",
                    timer?.mode === "break"
                      ? "text-warning"
                      : timer?.mode === "paused"
                        ? "text-muted-foreground"
                        : "text-primary",
                  )}
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span dir="ltr" className="text-glow font-mono text-4xl font-semibold text-foreground sm:text-5xl">
                  {timer?.mode === "break" ? formatClock(breakElapsed) : formatClock(remaining)}
                </span>
                <span className="hud-label mt-2 text-xs text-primary">
                  {timer ? copy.modeLabels[timer.mode] : copy.ready}
                </span>
                {timer ? (
                  <span className="mt-1 font-mono text-xs text-muted-foreground">
                    {copy.activeStudy}: {formatClock(elapsed)}
                  </span>
                ) : null}
              </div>
            </div>

            {!timer ? (
              <div className="grid w-full max-w-xl gap-4 sm:grid-cols-2">
                <div className="flex flex-col gap-2">
                  <Label>{copy.subjectLabel}</Label>
                  <Select value={subjectId} onValueChange={setSubjectId}>
                    <SelectTrigger className="h-11 border-border bg-surface/60 text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{copy.noSubject}</SelectItem>
                      {subjects.map((subject) => (
                        <SelectItem key={subject.id} value={subject.id}>
                          {subject.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2">
                  <Label>{copy.stageLabel}</Label>
                  <Select value={stage} onValueChange={(v) => setStage(v as StudyStage)}>
                    <SelectTrigger className="h-11 border-border bg-surface/60 text-foreground">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {STAGES.map((st) => (
                        <SelectItem key={st} value={st}>
                          {copy.stages[st]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex flex-col gap-2 sm:col-span-2">
                  <Label htmlFor="focus-minutes">{copy.durationLabel}</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {PRESETS.map((preset) => (
                      <Button
                        key={preset}
                        type="button"
                        variant={minutes === preset ? "default" : "outline"}
                        onClick={() => setMinutes(preset)}
                        className={cn(
                          "h-10 font-mono",
                          minutes !== preset && "border-border bg-transparent text-foreground",
                        )}
                      >
                        {preset} {copy.min}
                      </Button>
                    ))}
                    <Input
                      id="focus-minutes"
                      type="number"
                      min={1}
                      max={240}
                      value={minutes}
                      onChange={(e) => setMinutes(Number(e.target.value) || 25)}
                      className="h-10 w-24 border-border bg-surface/60 font-mono text-foreground"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <Button
                    type="button"
                    onClick={() => void handleStart()}
                    className="shadow-glow h-12 w-full gap-2 bg-primary text-base text-primary-foreground hover:bg-primary-glow"
                  >
                    <Play className="size-5" aria-hidden />
                    {copy.start}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex w-full max-w-xl flex-col gap-4">
                <div className="flex flex-wrap justify-center gap-2">
                  {timer.mode === "focus" ? (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => void pause()}
                      className="h-11 gap-2 border-border bg-transparent text-foreground"
                    >
                      <Pause className="size-4" aria-hidden />
                      {copy.pause}
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      onClick={resume}
                      className="shadow-glow h-11 gap-2 bg-primary text-primary-foreground hover:bg-primary-glow"
                    >
                      <Play className="size-4" aria-hidden />
                      {copy.resume}
                    </Button>
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    disabled={timer.mode === "break"}
                    onClick={() => void startBreak()}
                    className="h-11 gap-2 border-warning/40 bg-warning/10 text-warning hover:bg-warning/20"
                  >
                    <Coffee className="size-4" aria-hidden />
                    {copy.breakBtn}
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => void handleEnd()}
                    className="h-11 gap-2"
                  >
                    <Square className="size-4" aria-hidden />
                    {copy.end}
                  </Button>
                </div>

                <div className="flex flex-col gap-2">
                  <Label htmlFor="session-notes" className="flex items-center gap-2">
                    <NotebookPen className="size-4 text-primary" aria-hidden />
                    {copy.notesLabel}
                  </Label>
                  <Textarea
                    id="session-notes"
                    rows={3}
                    value={notesDraft || timer.notes}
                    onChange={(e) => setNotesDraft(e.target.value)}
                    onBlur={() => void updateNotes(notesDraft || timer.notes)}
                    placeholder={copy.notesPlaceholder}
                    className="border-border bg-surface/60 text-foreground"
                  />
                  <p className="text-xs text-muted-foreground">{copy.inactiveRule}</p>
                </div>
              </div>
            )}
          </div>
        </HoloPanel>

        <HoloPanel title={copy.historyTitle} icon={History}>
          {completedSessions.length === 0 ? (
            <EmptyState icon={History} title={copy.historyEmpty} hint={copy.historyHint} />
          ) : (
            <ul className="flex max-h-[30rem] flex-col gap-2 overflow-y-auto">
              {completedSessions.map((session) => {
                const subj = session.subject_id ? subjectById.get(session.subject_id) : undefined;
                return (
                  <li
                    key={session.id}
                    className="flex flex-col gap-1 rounded-lg border border-border bg-surface/50 p-3 text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate font-medium text-foreground">
                        {subj?.name ?? copy.noSubject}
                      </span>
                      <span dir="ltr" className="shrink-0 font-mono text-xs text-primary">
                        {formatClock(session.actual_seconds)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-muted-foreground">
                      <span>{copy.stages[session.stage]}</span>
                      <span>{(session.ended_at ?? session.started_at).slice(0, 10)}</span>
                    </div>
                    {session.notes ? (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {session.notes}
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </HoloPanel>
      </div>

      <Dialog open={Boolean(summary)} onOpenChange={(open) => !open && setSummary(null)}>
        <DialogContent className="border-primary/30 bg-background sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{copy.summaryTitle}</DialogTitle>
            <DialogDescription>{copy.summaryBody}</DialogDescription>
          </DialogHeader>
          {summary ? (
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-border bg-surface/60 p-3">
                <dt className="text-xs text-muted-foreground">{copy.activeStudy}</dt>
                <dd dir="ltr" className="mt-1 font-mono text-lg font-semibold text-primary">
                  {formatClock(summary.actual_seconds)}
                </dd>
              </div>
              <div className="rounded-lg border border-border bg-surface/60 p-3">
                <dt className="text-xs text-muted-foreground">{copy.breakTime}</dt>
                <dd dir="ltr" className="mt-1 font-mono text-lg font-semibold text-warning">
                  {formatClock(summary.break_seconds)}
                </dd>
              </div>
            </dl>
          ) : null}
          <Button
            type="button"
            onClick={() => setSummary(null)}
            className="bg-primary text-primary-foreground hover:bg-primary-glow"
          >
            {t.common.close}
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const EN = {
  timerTitle: "Study timer",
  ready: "Ready",
  modeLabels: { focus: "Focusing", paused: "Paused", break: "Break" },
  activeStudy: "Active study time",
  breakTime: "Break time",
  subjectLabel: "Subject",
  stageLabel: "Study stage",
  durationLabel: "Planned duration",
  noSubject: "General study",
  min: "min",
  start: "Start session",
  pause: "Pause",
  resume: "Resume",
  breakBtn: "Take break",
  end: "End & save session",
  notesLabel: "Session notes",
  notesPlaceholder: "Key ideas, questions, or where you stopped…",
  inactiveRule: "Paused and break time are never counted as active study time.",
  historyTitle: "Session history",
  historyEmpty: "No completed sessions",
  historyHint: "Finish a focus session to save it here and in Performance Lab.",
  summaryTitle: "Session saved",
  summaryBody: "Here is your recorded breakdown for this session.",
  stages: {
    understanding: "Understanding",
    memorization: "Memorization",
    practice: "Practice",
    self_test: "Self-test",
    revision: "Revision",
  } as Record<StudyStage, string>,
};

const AR = {
  timerTitle: "مؤقّت الدراسة",
  ready: "جاهز",
  modeLabels: { focus: "تركيز نشط", paused: "متوقف مؤقتًا", break: "استراحة" },
  activeStudy: "وقت الدراسة الفعلي",
  breakTime: "وقت الاستراحة",
  subjectLabel: "المادة",
  stageLabel: "مرحلة الدراسة",
  durationLabel: "المدة المخططة",
  noSubject: "دراسة عامة",
  min: "دقيقة",
  start: "ابدأ الجلسة",
  pause: "إيقاف مؤقت",
  resume: "استئناف",
  breakBtn: "استراحة",
  end: "إنهاء وحفظ الجلسة",
  notesLabel: "ملاحظات الجلسة",
  notesPlaceholder: "أهم الأفكار أو أين توقفت…",
  inactiveRule: "وقت التوقف أو الاستراحة لا يُحسب أبدًا ضمن وقت الدراسة الفعلي.",
  historyTitle: "سجل الجلسات",
  historyEmpty: "لا توجد جلسات مكتملة",
  historyHint: "أنهِ جلسة تركيز ليتم حفظها هنا وفي مختبر الأداء.",
  summaryTitle: "تم حفظ الجلسة",
  summaryBody: "هذا ملخص الوقت المسجّل فعليًا لهذه الجلسة.",
  stages: {
    understanding: "الفهم",
    memorization: "الحفظ",
    practice: "التطبيق",
    self_test: "الاختبار الذاتي",
    revision: "المراجعة",
  } as Record<StudyStage, string>,
};
