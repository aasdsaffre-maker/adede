import {
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Columns3,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  Trash2,
  Undo2,
} from "lucide-react";
import { useMemo, useState } from "react";

import { ConfirmDialog } from "@/components/jarvis/ConfirmDialog";
import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { useI18n } from "@/i18n/I18nProvider";
import { useStudyData } from "@/lib/study-store";
import type { TaskRow } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { getModule } from "@/modules/registry";

import { TaskDialog } from "./TaskDialog";
import {
  STATUS_ORDER,
  createTask,
  deleteTask,
  restoreTask,
  updateTask,
  type TaskPriority,
  type TaskStatus,
} from "./task-service";

type UndoState =
  | { kind: "delete"; task: TaskRow }
  | { kind: "reschedule"; previous: Array<{ id: string; due_date: string | null }> }
  | null;

export function MissionControlModule() {
  const { t, locale } = useI18n();
  const module = getModule("mission");
  const { tasks, subjects } = useStudyData();
  const copy = locale === "ar" ? AR : EN;

  const [view, setView] = useState<"kanban" | "timeline">("kanban");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<TaskRow | null>(null);
  const [deleting, setDeleting] = useState<TaskRow | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [undo, setUndo] = useState<UndoState>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const subjectById = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const todayStr = new Date().toISOString().slice(0, 10);

  const completedCount = tasks.filter((item) => item.status === "completed").length;
  const progress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  const overdueTasks = useMemo(
    () => tasks.filter((item) => item.status !== "completed" && item.due_date && item.due_date < todayStr),
    [tasks, todayStr],
  );

  const timelineTasks = useMemo(
    () =>
      [...tasks].sort((a, b) =>
        (a.due_date ?? "9999-99-99").localeCompare(b.due_date ?? "9999-99-99"),
      ),
    [tasks],
  );

  function showNotice(text: string) {
    setFeedback(text);
    window.setTimeout(() => {
      setFeedback((curr) => (curr === text ? null : curr));
    }, 4500);
  }

  async function handleSave(input: {
    title: string;
    detail: string;
    priority: TaskPriority;
    due_date: string | null;
    subject_id: string | null;
  }) {
    if (editing) {
      await updateTask(editing.id, input);
      setEditing(null);
      showNotice(copy.saved);
    } else {
      await createTask(input);
      showNotice(copy.created);
    }
  }

  async function handleMove(id: string, status: TaskStatus) {
    await updateTask(id, { status });
  }

  async function handleDeleteConfirmed() {
    if (!deleting) return;
    const removed = await deleteTask(deleting.id);
    setDeleting(null);
    if (removed) {
      setUndo({ kind: "delete", task: removed });
      showNotice(copy.deleted);
    }
  }

  async function handleSmartReschedule() {
    if (overdueTasks.length === 0) return;
    const previous = overdueTasks.map((task) => ({ id: task.id, due_date: task.due_date }));
    const high = overdueTasks.filter((task) => task.priority === "high");
    const others = overdueTasks.filter((task) => task.priority !== "high");

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const tomorrowStr = tomorrow.toISOString().slice(0, 10);

    await Promise.all([
      ...high.map((task) => updateTask(task.id, { due_date: todayStr })),
      ...others.map((task) => updateTask(task.id, { due_date: tomorrowStr })),
    ]);

    setUndo({ kind: "reschedule", previous });
    setRescheduleOpen(false);
    showNotice(copy.rescheduled);
  }

  async function handleUndo() {
    if (!undo) return;
    if (undo.kind === "delete") {
      await restoreTask(undo.task);
    } else {
      await Promise.all(
        undo.previous.map((item) => updateTask(item.id, { due_date: item.due_date })),
      );
    }
    setUndo(null);
    showNotice(copy.undone);
  }

  const priorityStyle: Record<TaskPriority, string> = {
    high: "border-destructive/40 bg-destructive/10 text-destructive",
    medium: "border-warning/40 bg-warning/10 text-warning",
    low: "border-success/40 bg-success/10 text-success",
  };

  function renderTaskCard(task: TaskRow) {
    const subject = task.subject_id ? subjectById.get(task.subject_id) : undefined;
    const idx = STATUS_ORDER.indexOf(task.status);
    const overdue = Boolean(task.due_date && task.due_date < todayStr && task.status !== "completed");

    return (
      <article
        key={task.id}
        draggable
        onDragStart={() => setDraggingId(task.id)}
        onDragEnd={() => setDraggingId(null)}
        className={cn(
          "group flex flex-col gap-2.5 rounded-lg border border-border bg-surface/60 p-3 transition-colors hover:border-primary/40",
          draggingId === task.id && "opacity-60",
        )}
      >
        <div className="flex items-start justify-between gap-2">
          <p
            className={cn(
              "min-w-0 flex-1 text-sm font-medium text-foreground",
              task.status === "completed" && "text-muted-foreground line-through",
            )}
          >
            {task.title}
          </p>
          <Badge variant="outline" className={cn("shrink-0 text-[0.6875rem]", priorityStyle[task.priority])}>
            {copy.priority[task.priority]}
          </Badge>
        </div>

        {task.detail ? (
          <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{task.detail}</p>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {subject ? (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-background/40 px-2 py-0.5 text-foreground">
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: subject.color }}
                aria-hidden
              />
              {subject.name}
            </span>
          ) : null}
          {task.due_date ? (
            <span
              className={cn(
                "inline-flex items-center gap-1",
                overdue ? "text-destructive" : "text-muted-foreground",
              )}
            >
              <CalendarClock className="size-3.5" aria-hidden />
              {task.due_date}
              {overdue ? ` · ${copy.overdue}` : ""}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-1 border-t border-border/60 pt-2">
          <div className="flex items-center gap-1">
            {idx > 0 ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={copy.moveBack}
                onClick={() => void handleMove(task.id, STATUS_ORDER[idx - 1] ?? "not_started")}
                className="size-7 text-muted-foreground hover:text-primary"
              >
                <ArrowLeft className="size-3.5 rtl:rotate-180" aria-hidden />
              </Button>
            ) : null}
            {idx < STATUS_ORDER.length - 1 ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={copy.moveNext}
                onClick={() => void handleMove(task.id, STATUS_ORDER[idx + 1] ?? "completed")}
                className="size-7 text-muted-foreground hover:text-primary"
              >
                <ArrowRight className="size-3.5 rtl:rotate-180" aria-hidden />
              </Button>
            ) : null}
            {task.status !== "completed" ? (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={copy.complete}
                onClick={() => void handleMove(task.id, "completed")}
                className="size-7 text-success hover:bg-success/10"
              >
                <CheckCircle2 className="size-3.5" aria-hidden />
              </Button>
            ) : (
              <Button
                type="button"
                size="icon"
                variant="ghost"
                aria-label={copy.reopen}
                onClick={() => void handleMove(task.id, "in_progress")}
                className="size-7 text-warning hover:bg-warning/10"
              >
                <RotateCcw className="size-3.5" aria-hidden />
              </Button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={copy.edit}
              onClick={() => {
                setEditing(task);
                setDialogOpen(true);
              }}
              className="size-7 text-muted-foreground hover:text-foreground"
            >
              <Pencil className="size-3.5" aria-hidden />
            </Button>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              aria-label={copy.delete}
              onClick={() => setDeleting(task)}
              className="size-7 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" aria-hidden />
            </Button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.mission.name}
        description={t.modules.mission.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge variant="outline" className="border-primary/40 text-primary">
            {completedCount}/{tasks.length} · {progress}%
          </Badge>
        }
      />

      <HoloPanel
        title={copy.controlsTitle}
        icon={Target}
        action={
          <div className="flex flex-wrap items-center gap-2">
            {overdueTasks.length > 0 ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => setRescheduleOpen(true)}
                className="h-9 gap-2 border-warning/40 bg-warning/10 text-warning hover:bg-warning/20"
              >
                <Sparkles className="size-4" aria-hidden />
                {copy.smartReschedule} ({overdueTasks.length})
              </Button>
            ) : null}
            <Button
              type="button"
              onClick={() => {
                setEditing(null);
                setDialogOpen(true);
              }}
              className="shadow-glow h-9 gap-2 bg-primary text-primary-foreground hover:bg-primary-glow"
            >
              <Plus className="size-4" aria-hidden />
              {copy.newTask}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Progress value={progress} className="h-2 max-w-sm flex-1" />
            <span className="font-mono text-sm text-primary">{progress}%</span>
          </div>
          <div className="flex items-center gap-1 rounded-lg border border-border bg-surface/50 p-1">
            <Button
              type="button"
              size="sm"
              variant={view === "kanban" ? "default" : "ghost"}
              onClick={() => setView("kanban")}
              className="h-8 gap-1.5"
            >
              <Columns3 className="size-4" aria-hidden />
              {copy.kanban}
            </Button>
            <Button
              type="button"
              size="sm"
              variant={view === "timeline" ? "default" : "ghost"}
              onClick={() => setView("timeline")}
              className="h-8 gap-1.5"
            >
              <List className="size-4" aria-hidden />
              {copy.timeline}
            </Button>
          </div>
        </div>

        {feedback || undo ? (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm text-foreground">
            <span>{feedback ?? copy.undoAvailable}</span>
            {undo ? (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void handleUndo()}
                className="h-8 gap-1.5 border-primary/40 bg-transparent text-primary"
              >
                <Undo2 className="size-3.5" aria-hidden />
                {copy.undo}
              </Button>
            ) : null}
          </div>
        ) : null}
      </HoloPanel>

      {tasks.length === 0 ? (
        <HoloPanel>
          <EmptyState icon={Target} title={copy.emptyTitle} hint={copy.emptyHint} />
        </HoloPanel>
      ) : view === "kanban" ? (
        <div className="grid gap-4 lg:grid-cols-3">
          {STATUS_ORDER.map((col) => {
            const colTasks = tasks.filter((item) => item.status === col);
            return (
              <div
                key={col}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  if (draggingId) void handleMove(draggingId, col);
                  setDraggingId(null);
                }}
                className="holo-panel flex min-h-60 flex-col gap-3 p-4"
              >
                <header className="flex items-center justify-between gap-2 border-b border-border pb-2">
                  <h3 className="hud-label">{copy.status[col]}</h3>
                  <span className="font-mono text-xs text-primary">{colTasks.length}</span>
                </header>
                {colTasks.length > 0 ? (
                  <div className="flex flex-col gap-2.5">{colTasks.map(renderTaskCard)}</div>
                ) : (
                  <p className="py-8 text-center text-xs text-muted-foreground">{copy.dropHere}</p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <HoloPanel title={copy.timeline} icon={CalendarClock}>
          <div className="grid gap-2.5">{timelineTasks.map(renderTaskCard)}</div>
        </HoloPanel>
      )}

      <TaskDialog
        key={editing?.id ?? (dialogOpen ? "new-open" : "closed")}
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditing(null);
        }}
        onSubmit={handleSave}
        {...(editing
          ? {
              initial: {
                title: editing.title,
                detail: editing.detail,
                priority: editing.priority,
                due_date: editing.due_date,
                subject_id: editing.subject_id,
              },
            }
          : {})}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title={copy.deleteTitle}
        description={copy.deleteBody}
        confirmLabel={copy.delete}
        onConfirm={() => void handleDeleteConfirmed()}
      />

      <ConfirmDialog
        open={rescheduleOpen}
        onOpenChange={setRescheduleOpen}
        title={copy.rescheduleTitle}
        description={copy.rescheduleBody.replace("{n}", String(overdueTasks.length))}
        confirmLabel={copy.applyReschedule}
        destructive={false}
        onConfirm={() => void handleSmartReschedule()}
      />
    </div>
  );
}

const EN = {
  controlsTitle: "Mission overview",
  newTask: "New task",
  kanban: "Kanban",
  timeline: "Timeline",
  smartReschedule: "Smart reschedule",
  dropHere: "Drop a task here",
  emptyTitle: "No missions yet",
  emptyHint: "Create your first study task to start tracking progress.",
  overdue: "Overdue",
  moveBack: "Move back",
  moveNext: "Move forward",
  complete: "Mark completed",
  reopen: "Reopen task",
  edit: "Edit task",
  delete: "Delete task",
  deleteTitle: "Delete this task?",
  deleteBody: "You can undo immediately after deleting.",
  rescheduleTitle: "Reschedule overdue tasks?",
  rescheduleBody:
    "{n} overdue task(s) will be moved: high-priority to today, others to tomorrow. You can undo right after.",
  applyReschedule: "Confirm reschedule",
  saved: "Task updated.",
  created: "Task created.",
  deleted: "Task deleted.",
  rescheduled: "Overdue tasks rescheduled.",
  undone: "Last change undone.",
  undoAvailable: "Change applied.",
  undo: "Undo",
  status: {
    not_started: "Not started",
    in_progress: "In progress",
    completed: "Completed",
  } as Record<TaskStatus, string>,
  priority: { low: "Low", medium: "Medium", high: "High" } as Record<TaskPriority, string>,
};

const AR = {
  controlsTitle: "نظرة عامة على المهام",
  newTask: "مهمة جديدة",
  kanban: "لوحة كانبان",
  timeline: "الجدول الزمني",
  smartReschedule: "إعادة جدولة ذكية",
  dropHere: "اسحب مهمة وأفلتها هنا",
  emptyTitle: "لا توجد مهام بعد",
  emptyHint: "أنشئ أول مهمة دراسية لبدء متابعة إنجازك.",
  overdue: "متأخرة",
  moveBack: "نقل للخلف",
  moveNext: "نقل للأمام",
  complete: "إنجاز المهمة",
  reopen: "إعادة فتح",
  edit: "تعديل المهمة",
  delete: "حذف المهمة",
  deleteTitle: "حذف هذه المهمة؟",
  deleteBody: "يمكنك التراجع مباشرةً بعد الحذف.",
  rescheduleTitle: "إعادة جدولة المهام المتأخرة؟",
  rescheduleBody:
    "سيتم نقل {n} مهمة متأخرة: عالية الأولوية إلى اليوم، والبقية إلى الغد. يمكنك التراجع فورًا بعدها.",
  applyReschedule: "تأكيد إعادة الجدولة",
  saved: "تم تحديث المهمة.",
  created: "تم إنشاء المهمة.",
  deleted: "تم حذف المهمة.",
  rescheduled: "تمت إعادة جدولة المهام المتأخرة.",
  undone: "تم التراجع عن آخر تعديل.",
  undoAvailable: "تم تطبيق التعديل.",
  undo: "تراجع",
  status: {
    not_started: "لم تبدأ",
    in_progress: "قيد التنفيذ",
    completed: "مكتملة",
  } as Record<TaskStatus, string>,
  priority: { low: "منخفضة", medium: "متوسطة", high: "عالية" } as Record<TaskPriority, string>,
};
