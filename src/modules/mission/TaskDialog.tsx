import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/I18nProvider";
import { PRIORITIES, type TaskPriority } from "@/modules/mission/task-service";
import { useSubjectsForPicker } from "@/modules/subjects/subject-hooks";

interface TaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (input: {
    title: string;
    detail: string;
    priority: TaskPriority;
    due_date: string | null;
    subject_id: string | null;
  }) => Promise<void>;
  initial?: {
    title: string;
    detail: string;
    priority: TaskPriority;
    due_date: string | null;
    subject_id: string | null;
  };
}

const DEFAULTS = {
  title: "",
  detail: "",
  priority: "medium" as TaskPriority,
  due_date: null as string | null,
  subject_id: null as string | null,
};

export function TaskDialog({ open, onOpenChange, onSubmit, initial }: TaskDialogProps) {
  const { t, locale } = useI18n();
  const subjects = useSubjectsForPicker();
  const [title, setTitle] = useState(initial?.title ?? "");
  const [detail, setDetail] = useState(initial?.detail ?? "");
  const [priority, setPriority] = useState<TaskPriority>(initial?.priority ?? "medium");
  const [dueDate, setDueDate] = useState(initial?.due_date ?? "");
  const [subjectId, setSubjectId] = useState<string>(initial?.subject_id ?? "none");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const copy = locale === "ar" ? AR : EN;

  async function submit() {
    if (!title.trim()) return;
    setBusy(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        detail: detail.trim(),
        priority,
        due_date: dueDate || null,
        subject_id: subjectId === "none" ? null : subjectId,
      });
      onOpenChange(false);
      setTitle("");
      setDetail("");
      setPriority("medium");
      setDueDate("");
      setSubjectId("none");
    } catch {
      setError(copy.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <DialogShell open={open} onOpenChange={onOpenChange} title={initial ? copy.editTitle : copy.newTitle}>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-title">{copy.titleLabel}</Label>
          <Input
            id="task-title"
            autoFocus
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={200}
            className="h-11 border-border bg-surface/60 text-foreground"
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="task-detail">{copy.detailLabel}</Label>
          <Textarea
            id="task-detail"
            value={detail}
            onChange={(event) => setDetail(event.target.value)}
            rows={3}
            maxLength={2000}
            className="border-border bg-surface/60 text-foreground"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-2">
            <Label>{copy.priorityLabel}</Label>
            <Select value={priority} onValueChange={(value) => setPriority(value as TaskPriority)}>
              <SelectTrigger className="h-11 border-border bg-surface/60 text-foreground">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {PRIORITIES.map((level) => (
                  <SelectItem key={level} value={level}>
                    {copy.priority[level]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="task-due">{copy.dueLabel}</Label>
            <Input
              id="task-due"
              type="date"
              value={dueDate}
              onChange={(event) => setDueDate(event.target.value)}
              className="h-11 border-border bg-surface/60 text-foreground"
            />
          </div>
        </div>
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
        {error ? <p className="text-sm text-destructive">{error}</p> : null}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={() => onOpenChange(false)} className="border-border bg-transparent text-foreground">
            {t.common.close}
          </Button>
          <Button onClick={submit} disabled={busy || !title.trim()} className="bg-primary text-primary-foreground hover:bg-primary-glow">
            {busy ? copy.saving : t.settingsPage.save}
          </Button>
        </div>
      </div>
    </DialogShell>
  );
}

function DialogShell({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto border-primary/30 bg-background">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        {children}
      </DialogContent>
    </Dialog>
  );
}

const EN = {
  newTitle: "New task",
  editTitle: "Edit task",
  titleLabel: "Task",
  detailLabel: "Details (optional)",
  priorityLabel: "Priority",
  dueLabel: "Due date",
  subjectLabel: "Subject",
  noSubject: "No subject",
  saving: "Saving…",
  error: "Could not save the task. Try again.",
  priority: { low: "Low", medium: "Medium", high: "High" } as Record<TaskPriority, string>,
};

const AR = {
  newTitle: "مهمة جديدة",
  editTitle: "تعديل المهمة",
  titleLabel: "المهمة",
  detailLabel: "التفاصيل (اختياري)",
  priorityLabel: "الأولوية",
  dueLabel: "تاريخ الاستحقاق",
  subjectLabel: "المادة",
  noSubject: "بدون مادة",
  saving: "جارٍ الحفظ…",
  error: "تعذّر حفظ المهمة. حاول مجددًا.",
  priority: { low: "منخفضة", medium: "متوسطة", high: "عالية" } as Record<TaskPriority, string>,
};
