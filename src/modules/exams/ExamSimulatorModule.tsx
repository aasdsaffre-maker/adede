import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  History,
  Play,
  Plus,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/I18nProvider";
import { generateExamQuestions } from "@/lib/jarvis-ai.functions";
import { buildStudyContextSummary } from "@/lib/notifications";
import {
  createExamTemplate,
  deleteExamTemplate,
  recordExamAttempt,
  useStudyData,
  type ExamTemplateRow,
} from "@/lib/study-store";
import type { ExamAttemptRow, ExamQuestion } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { getModule } from "@/modules/registry";

const QUESTION_TYPES: readonly ExamQuestion["type"][] = [
  "mcq",
  "true_false",
  "short_answer",
  "essay",
  "problem",
];

function isObjective(type: ExamQuestion["type"]): boolean {
  return type === "mcq" || type === "true_false" || type === "short_answer";
}

function checkAnswer(q: ExamQuestion, given: string | undefined): boolean {
  if (!given) return false;
  return given.trim().toLowerCase() === q.answer.trim().toLowerCase();
}

export function ExamSimulatorModule() {
  const { t, locale } = useI18n();
  const module = getModule("exams");
  const data = useStudyData();
  const copy = locale === "ar" ? AR : EN;

  const [tab, setTab] = useState<"exams" | "create" | "mistakes" | "history">("exams");

  // Builder state
  const [title, setTitle] = useState("");
  const [subjectId, setSubjectId] = useState<string>("none");
  const [mode, setMode] = useState<"practice" | "exam">("practice");
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [scheduledDate, setScheduledDate] = useState("");
  const [draftQuestions, setDraftQuestions] = useState<ExamQuestion[]>([]);

  const [qType, setQType] = useState<ExamQuestion["type"]>("mcq");
  const [qPrompt, setQPrompt] = useState("");
  const [qOptions, setQOptions] = useState<string[]>(["", "", "", ""]);
  const [qAnswer, setQAnswer] = useState("");
  const [qExplanation, setQExplanation] = useState("");
  const [aiTopic, setAiTopic] = useState("");
  const [aiBusy, setAiBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  // Active exam runner
  const [activeExam, setActiveExam] = useState<ExamTemplateRow | null>(null);
  const [startedAt, setStartedAt] = useState<string>("");
  const [secondsLeft, setSecondsLeft] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [checkedPracticeIds, setCheckedPracticeIds] = useState<Set<string>>(new Set());
  const [lastAttempt, setLastAttempt] = useState<ExamAttemptRow | null>(null);

  useEffect(() => {
    if (!activeExam) return;
    const interval = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          void finishExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeExam]);

  const subjectById = useMemo(
    () => new Map(data.subjects.map((s) => [s.id, s.name])),
    [data.subjects],
  );

  // Mistake bank derived strictly from real past attempts
  const mistakes = useMemo(() => {
    const out: Array<{ examTitle: string; question: ExamQuestion; given: string }> = [];
    for (const attempt of data.examAttempts) {
      if (!attempt.answers) continue;
      for (const q of attempt.questions) {
        if (!isObjective(q.type)) continue;
        const given = attempt.answers[q.id] ?? "";
        if (!checkAnswer(q, given)) {
          out.push({ examTitle: attempt.title, question: q, given });
        }
      }
    }
    return out;
  }, [data.examAttempts]);

  function addDraftQuestion() {
    if (!qPrompt.trim() || !qAnswer.trim()) return;
    const opts =
      qType === "mcq"
        ? qOptions.map((o) => o.trim()).filter(Boolean)
        : qType === "true_false"
          ? locale === "ar"
            ? ["صح", "خطأ"]
            : ["True", "False"]
          : undefined;
    const q: ExamQuestion = {
      id: `q-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type: qType,
      prompt: qPrompt.trim(),
      answer: qAnswer.trim(),
      ...(opts && opts.length > 0 ? { options: opts } : {}),
      ...(qExplanation.trim() ? { explanation: qExplanation.trim() } : {}),
    };
    setDraftQuestions((prev) => [...prev, q]);
    setQPrompt("");
    setQAnswer("");
    setQExplanation("");
    setQOptions(["", "", "", ""]);
  }

  async function handleAiGenerate() {
    if (!aiTopic.trim()) return;
    setAiBusy(true);
    setNotice(null);
    try {
      const res = await generateExamQuestions({
        data: {
          topic: aiTopic.trim(),
          count: 5,
          locale,
          ...(data.settings.share_data_with_ai
            ? { contextSummary: buildStudyContextSummary(data) }
            : {}),
        },
      });
      if (!res.ok) {
        setNotice(res.error);
        return;
      }
      setDraftQuestions((prev) => [...prev, ...res.questions]);
      setAiTopic("");
      setNotice(copy.aiAdded.replace("{n}", String(res.questions.length)));
    } finally {
      setAiBusy(false);
    }
  }

  function handleSaveExam() {
    if (!title.trim() || draftQuestions.length === 0) return;
    createExamTemplate({
      title: title.trim(),
      subject_id: subjectId === "none" ? null : subjectId,
      mode,
      duration_minutes: durationMinutes,
      scheduled_date: scheduledDate || null,
      questions: draftQuestions,
    });
    setTitle("");
    setScheduledDate("");
    setDraftQuestions([]);
    setNotice(copy.examSaved);
    setTab("exams");
  }

  function startExam(tpl: ExamTemplateRow) {
    setActiveExam(tpl);
    setStartedAt(new Date().toISOString());
    setSecondsLeft(tpl.duration_minutes * 60);
    setAnswers({});
    setCheckedPracticeIds(new Set());
    setLastAttempt(null);
  }

  async function finishExam() {
    if (!activeExam) return;
    const objectiveQs = activeExam.questions.filter((q) => isObjective(q.type));
    const correctCount = objectiveQs.filter((q) => checkAnswer(q, answers[q.id])).length;
    const scorePercent =
      objectiveQs.length > 0 ? Math.round((correctCount / objectiveQs.length) * 100) : null;
    const spent = Math.max(0, activeExam.duration_minutes * 60 - secondsLeft);

    const saved = await recordExamAttempt({
      title: activeExam.title,
      subject_id: activeExam.subject_id,
      mode: activeExam.mode,
      duration_seconds: spent,
      total_questions: activeExam.questions.length,
      correct_count: correctCount,
      score_percent: scorePercent,
      questions: activeExam.questions,
      answers,
      started_at: startedAt,
    });

    setLastAttempt(saved);
    setActiveExam(null);
  }

  const fmtTime = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;

  // Active exam view
  if (activeExam) {
    const isOfficial = activeExam.mode === "exam";
    return (
      <div className="flex flex-col gap-5">
        <PageHeader
          title={activeExam.title}
          description={isOfficial ? copy.officialRule : copy.practiceRule}
          icon={module.icon}
          code={module.code}
          badge={
            <Badge
              variant="outline"
              className={cn(
                "font-mono",
                isOfficial ? "border-destructive/40 text-destructive" : "border-primary/40 text-primary",
              )}
            >
              <Clock className="me-1.5 size-3.5" aria-hidden />
              {fmtTime(secondsLeft)}
            </Badge>
          }
        />

        <div className="flex flex-col gap-4">
          {activeExam.questions.map((q, idx) => {
            const checked = !isOfficial && checkedPracticeIds.has(q.id);
            const right = checked ? checkAnswer(q, answers[q.id]) : null;
            return (
              <HoloPanel key={q.id} title={`${copy.question} ${idx + 1} · ${copy.types[q.type]}`}>
                <p className="mb-3 text-base text-foreground">{q.prompt}</p>
                {q.type === "mcq" || q.type === "true_false" ? (
                  <div className="grid gap-2 sm:grid-cols-2">
                    {(q.options ?? []).map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                        className={cn(
                          "rounded-lg border p-3 text-start text-sm transition-colors",
                          answers[q.id] === opt
                            ? "border-primary bg-primary/15 text-foreground"
                            : "border-border bg-surface/50 text-foreground hover:border-primary/40",
                        )}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                ) : (
                  <Textarea
                    rows={q.type === "short_answer" ? 2 : 4}
                    value={answers[q.id] ?? ""}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                    placeholder={copy.answerPlaceholder}
                    className="border-border bg-surface/60 text-foreground"
                  />
                )}

                {!isOfficial ? (
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        setCheckedPracticeIds((prev) => new Set([...prev, q.id]))
                      }
                      className="h-8 border-primary/40 bg-transparent text-primary"
                    >
                      {copy.checkAnswer}
                    </Button>
                    {checked ? (
                      <span
                        className={cn(
                          "inline-flex items-center gap-1.5 text-xs",
                          right ? "text-success" : "text-destructive",
                        )}
                      >
                        {right ? (
                          <CheckCircle2 className="size-4" aria-hidden />
                        ) : (
                          <XCircle className="size-4" aria-hidden />
                        )}
                        {right ? copy.correct : `${copy.correctAnswerIs}: ${q.answer}`}
                      </span>
                    ) : null}
                  </div>
                ) : null}

                {checked && q.explanation ? (
                  <p className="mt-2 rounded-lg border border-border bg-surface/40 p-2.5 text-xs text-muted-foreground">
                    {q.explanation}
                  </p>
                ) : null}
              </HoloPanel>
            );
          })}
        </div>

        <div className="flex flex-wrap justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => setActiveExam(null)}
            className="border-border bg-transparent text-foreground"
          >
            {copy.cancel}
          </Button>
          <Button
            type="button"
            onClick={() => void finishExam()}
            className="shadow-glow bg-primary text-primary-foreground hover:bg-primary-glow"
          >
            {copy.submitExam}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.exams.name}
        description={t.modules.exams.description}
        icon={module.icon}
        code={module.code}
      />

      {lastAttempt ? (
        <HoloPanel title={copy.resultTitle} icon={ClipboardCheck}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-lg font-semibold text-foreground">{lastAttempt.title}</p>
              <p className="text-sm text-muted-foreground">
                {lastAttempt.correct_count}/{lastAttempt.total_questions} ·{" "}
                {lastAttempt.mode === "exam" ? copy.officialMode : copy.practiceMode}
              </p>
            </div>
            <p className="text-glow font-mono text-4xl font-semibold text-primary">
              {lastAttempt.score_percent !== null ? `${lastAttempt.score_percent}%` : "—"}
            </p>
          </div>
        </HoloPanel>
      ) : null}

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)} className="flex flex-col gap-4">
        <TabsList className="w-fit flex-wrap border border-border bg-surface/60">
          <TabsTrigger value="exams">{copy.tabExams}</TabsTrigger>
          <TabsTrigger value="create">{copy.tabCreate}</TabsTrigger>
          <TabsTrigger value="mistakes">
            {copy.tabMistakes} ({mistakes.length})
          </TabsTrigger>
          <TabsTrigger value="history">
            {copy.tabHistory} ({data.examAttempts.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="exams" className="mt-0">
          {data.examTemplates.length === 0 ? (
            <HoloPanel>
              <EmptyState icon={ClipboardCheck} title={copy.noExams} hint={copy.noExamsHint} />
            </HoloPanel>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {data.examTemplates.map((tpl) => (
                <HoloPanel
                  key={tpl.id}
                  title={tpl.title}
                  action={
                    <Badge
                      variant="outline"
                      className={cn(
                        tpl.mode === "exam"
                          ? "border-destructive/40 text-destructive"
                          : "border-primary/40 text-primary",
                      )}
                    >
                      {tpl.mode === "exam" ? copy.officialMode : copy.practiceMode}
                    </Badge>
                  }
                >
                  <p className="text-xs text-muted-foreground">
                    {tpl.subject_id ? subjectById.get(tpl.subject_id) : copy.noSubject} ·{" "}
                    {tpl.duration_minutes} {copy.min} · {tpl.questions.length} {copy.questions}
                    {tpl.scheduled_date ? ` · ${tpl.scheduled_date}` : ""}
                  </p>
                  <div className="mt-4 flex items-center gap-2">
                    <Button
                      type="button"
                      onClick={() => startExam(tpl)}
                      className="shadow-glow flex-1 gap-2 bg-primary text-primary-foreground hover:bg-primary-glow"
                    >
                      <Play className="size-4" aria-hidden />
                      {copy.startExam}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={copy.delete}
                      onClick={() => deleteExamTemplate(tpl.id)}
                      className="border-border bg-transparent text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                </HoloPanel>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="create" className="mt-0 flex flex-col gap-4">
          <HoloPanel title={copy.tabCreate} icon={Plus}>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <Label>{copy.examTitle}</Label>
                <Input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="border-border bg-surface/60 text-foreground"
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label>{copy.subject}</Label>
                <Select value={subjectId} onValueChange={setSubjectId}>
                  <SelectTrigger className="border-border bg-surface/60 text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{copy.noSubject}</SelectItem>
                    {data.subjects.map((s) => (
                      <SelectItem key={s.id} value={s.id}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-2">
                <Label>{copy.mode}</Label>
                <Select value={mode} onValueChange={(v) => setMode(v as "practice" | "exam")}>
                  <SelectTrigger className="border-border bg-surface/60 text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="practice">{copy.practiceMode}</SelectItem>
                    <SelectItem value="exam">{copy.officialMode}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-2">
                  <Label>{copy.duration}</Label>
                  <Input
                    type="number"
                    min={1}
                    max={240}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 20)}
                    className="border-border bg-surface/60 font-mono text-foreground"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <Label>{copy.scheduledDate}</Label>
                  <Input
                    type="date"
                    value={scheduledDate}
                    onChange={(e) => setScheduledDate(e.target.value)}
                    className="border-border bg-surface/60 text-foreground"
                  />
                </div>
              </div>
            </div>

            {/* Optional AI generator */}
            <div className="mt-5 flex flex-col gap-2 rounded-lg border border-border bg-surface/40 p-3 sm:flex-row sm:items-end">
              <div className="flex flex-1 flex-col gap-1.5">
                <Label>{copy.aiTopic}</Label>
                <Input
                  value={aiTopic}
                  onChange={(e) => setAiTopic(e.target.value)}
                  placeholder={copy.aiTopicPlaceholder}
                  className="border-border bg-background/60 text-foreground"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                disabled={aiBusy || !aiTopic.trim()}
                onClick={() => void handleAiGenerate()}
                className="gap-2 border-primary/40 bg-primary/10 text-primary"
              >
                <Sparkles className="size-4" aria-hidden />
                {aiBusy ? copy.generating : copy.generateAi}
              </Button>
            </div>
            {notice ? <p className="mt-2 text-xs text-primary">{notice}</p> : null}

            {/* Manual question builder */}
            <div className="mt-5 flex flex-col gap-3 border-t border-border pt-4">
              <h3 className="hud-label">{copy.addQuestion}</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <Select value={qType} onValueChange={(v) => setQType(v as ExamQuestion["type"])}>
                  <SelectTrigger className="border-border bg-surface/60 text-foreground">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {QUESTION_TYPES.map((qt) => (
                      <SelectItem key={qt} value={qt}>
                        {copy.types[qt]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  value={qAnswer}
                  onChange={(e) => setQAnswer(e.target.value)}
                  placeholder={copy.correctAnswer}
                  className="border-border bg-surface/60 text-foreground"
                />
              </div>
              <Textarea
                rows={2}
                value={qPrompt}
                onChange={(e) => setQPrompt(e.target.value)}
                placeholder={copy.questionPrompt}
                className="border-border bg-surface/60 text-foreground"
              />
              {qType === "mcq" ? (
                <div className="grid gap-2 sm:grid-cols-2">
                  {qOptions.map((opt, i) => (
                    <Input
                      key={i}
                      value={opt}
                      onChange={(e) =>
                        setQOptions((prev) =>
                          prev.map((item, idx) => (idx === i ? e.target.value : item)),
                        )
                      }
                      placeholder={`${copy.option} ${i + 1}`}
                      className="border-border bg-surface/60 text-foreground"
                    />
                  ))}
                </div>
              ) : null}
              <Input
                value={qExplanation}
                onChange={(e) => setQExplanation(e.target.value)}
                placeholder={copy.explanationOptional}
                className="border-border bg-surface/60 text-foreground"
              />
              <Button
                type="button"
                variant="outline"
                onClick={addDraftQuestion}
                disabled={!qPrompt.trim() || !qAnswer.trim()}
                className="w-fit gap-2 border-border bg-transparent text-foreground"
              >
                <Plus className="size-4" aria-hidden />
                {copy.addQuestion}
              </Button>
            </div>

            {draftQuestions.length > 0 ? (
              <div className="mt-4 flex flex-col gap-2 border-t border-border pt-4">
                <p className="hud-label">
                  {draftQuestions.length} {copy.questions}
                </p>
                {draftQuestions.map((dq, i) => (
                  <div
                    key={dq.id}
                    className="flex items-center justify-between gap-2 rounded-lg border border-border bg-surface/50 px-3 py-2 text-sm"
                  >
                    <span className="truncate text-foreground">
                      {i + 1}. {dq.prompt}
                    </span>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() =>
                        setDraftQuestions((prev) => prev.filter((item) => item.id !== dq.id))
                      }
                      className="size-7 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-3.5" aria-hidden />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}

            <div className="mt-5 flex justify-end">
              <Button
                type="button"
                disabled={!title.trim() || draftQuestions.length === 0}
                onClick={handleSaveExam}
                className="shadow-glow bg-primary text-primary-foreground hover:bg-primary-glow"
              >
                {copy.saveExam}
              </Button>
            </div>
          </HoloPanel>
        </TabsContent>

        <TabsContent value="mistakes" className="mt-0">
          <HoloPanel title={copy.tabMistakes} icon={AlertTriangle}>
            {mistakes.length === 0 ? (
              <EmptyState icon={CheckCircle2} title={copy.noMistakes} hint={copy.noMistakesHint} />
            ) : (
              <ul className="flex flex-col gap-3">
                {mistakes.map((m, idx) => (
                  <li
                    key={`${m.question.id}-${idx}`}
                    className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
                  >
                    <p className="text-xs text-muted-foreground">{m.examTitle}</p>
                    <p className="mt-1 font-medium text-foreground">{m.question.prompt}</p>
                    <p className="mt-1 text-xs text-destructive">
                      {copy.yourAnswer}: {m.given || "—"}
                    </p>
                    <p className="mt-0.5 text-xs text-success">
                      {copy.correctAnswerIs}: {m.question.answer}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </HoloPanel>
        </TabsContent>

        <TabsContent value="history" className="mt-0">
          <HoloPanel title={copy.tabHistory} icon={History}>
            {data.examAttempts.length === 0 ? (
              <EmptyState icon={History} title={copy.noHistory} hint={copy.noExamsHint} />
            ) : (
              <ul className="flex flex-col gap-2">
                {data.examAttempts.map((a) => (
                  <li
                    key={a.id}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border bg-surface/50 p-3 text-sm"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-foreground">{a.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {a.mode === "exam" ? copy.officialMode : copy.practiceMode} ·{" "}
                        {a.correct_count}/{a.total_questions} ·{" "}
                        {(a.completed_at ?? a.started_at).slice(0, 10)}
                      </p>
                    </div>
                    <span className="font-mono text-lg font-semibold text-primary">
                      {a.score_percent !== null ? `${a.score_percent}%` : "—"}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </HoloPanel>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const EN = {
  tabExams: "My exams",
  tabCreate: "Create exam",
  tabMistakes: "Mistake bank",
  tabHistory: "History",
  noExams: "No exams created yet",
  noExamsHint: "Create a practice or official timed exam to start testing yourself.",
  noSubject: "General",
  min: "min",
  questions: "questions",
  question: "Question",
  startExam: "Start",
  delete: "Delete",
  examTitle: "Exam title",
  subject: "Subject",
  mode: "Mode",
  practiceMode: "Practice (instant feedback)",
  officialMode: "Official simulation (no answers)",
  practiceRule: "Instant feedback is available after each answer.",
  officialRule: "Official mode: no answers or hints are shown until you submit.",
  duration: "Minutes",
  scheduledDate: "Scheduled date",
  aiTopic: "Generate with AI (optional)",
  aiTopicPlaceholder: "Topic or chapter name…",
  generateAi: "Generate 5",
  generating: "Generating…",
  aiAdded: "Added {n} generated questions.",
  examSaved: "Exam saved.",
  addQuestion: "Add question",
  questionPrompt: "Question text",
  correctAnswer: "Correct answer",
  option: "Option",
  explanationOptional: "Explanation (optional, shown in practice mode)",
  saveExam: "Save exam",
  answerPlaceholder: "Write your answer…",
  checkAnswer: "Check answer",
  correct: "Correct!",
  correctAnswerIs: "Correct answer",
  yourAnswer: "Your answer",
  cancel: "Cancel",
  submitExam: "Submit exam",
  resultTitle: "Exam result",
  noMistakes: "No recorded mistakes",
  noMistakesHint: "Wrong answers from completed exams will collect here for focused revision.",
  noHistory: "No exam attempts yet",
  types: {
    mcq: "Multiple choice",
    true_false: "True / False",
    short_answer: "Short answer",
    essay: "Essay",
    problem: "Problem solving",
  } as Record<ExamQuestion["type"], string>,
};

const AR = {
  tabExams: "اختباراتي",
  tabCreate: "إنشاء اختبار",
  tabMistakes: "بنك الأخطاء",
  tabHistory: "السجل",
  noExams: "لا توجد اختبارات بعد",
  noExamsHint: "أنشئ اختبارًا تدريبيًا أو محاكاة رسمية موقوتة للبدء.",
  noSubject: "عام",
  min: "دقيقة",
  questions: "سؤال",
  question: "السؤال",
  startExam: "ابدأ",
  delete: "حذف",
  examTitle: "عنوان الاختبار",
  subject: "المادة",
  mode: "الوضع",
  practiceMode: "تدريبي (تصحيح فوري)",
  officialMode: "محاكاة رسمية (بلا إجابات)",
  practiceRule: "يتوفر التصحيح الفوري والتفسير أثناء التدريب.",
  officialRule: "الوضع الرسمي: لا تُعرض أي إجابات أو تلميحات حتى تسليم الاختبار.",
  duration: "المدة (دقائق)",
  scheduledDate: "تاريخ الاختبار",
  aiTopic: "توليد أسئلة بالذكاء الاصطناعي (اختياري)",
  aiTopicPlaceholder: "الموضوع أو اسم الدرس…",
  generateAi: "توليد 5 أسئلة",
  generating: "جارٍ التوليد…",
  aiAdded: "تمت إضافة {n} أسئلة مولّدة.",
  examSaved: "تم حفظ الاختبار.",
  addQuestion: "إضافة سؤال",
  questionPrompt: "نص السؤال",
  correctAnswer: "الإجابة الصحيحة",
  option: "خيار",
  explanationOptional: "شرح الإجابة (اختياري، يظهر في التدريب)",
  saveExam: "حفظ الاختبار",
  answerPlaceholder: "اكتب إجابتك…",
  checkAnswer: "تحقق من الإجابة",
  correct: "إجابة صحيحة!",
  correctAnswerIs: "الإجابة الصحيحة",
  yourAnswer: "إجابتك",
  cancel: "إلغاء",
  submitExam: "تسليم الاختبار",
  resultTitle: "نتيجة الاختبار",
  noMistakes: "لا توجد أخطاء مسجّلة",
  noMistakesHint: "ستُجمع هنا الأخطاء من اختباراتك السابقة للمراجعة المركّزة.",
  noHistory: "لا توجد محاولات اختبار بعد",
  types: {
    mcq: "اختيار من متعدد",
    true_false: "صح / خطأ",
    short_answer: "إجابة قصيرة",
    essay: "سؤال مقالي",
    problem: "حل مسألة",
  } as Record<ExamQuestion["type"], string>,
};
