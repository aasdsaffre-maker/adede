import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  CheckCircle2,
  Circle,
  Download,
  FileText,
  NotebookPen,
  Paperclip,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { ConfirmDialog } from "@/components/jarvis/ConfirmDialog";
import { EmptyState } from "@/components/jarvis/EmptyState";
import { HoloPanel } from "@/components/jarvis/HoloPanel";
import { PageHeader } from "@/components/jarvis/PageHeader";
import { PromptDialog } from "@/components/jarvis/PromptDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useI18n } from "@/i18n/I18nProvider";
import {
  addAttachment,
  createLesson,
  createSubject,
  deleteAttachment,
  deleteLesson,
  deleteNote,
  deleteSubject,
  updateLesson,
  upsertNote,
  useStudyData,
} from "@/lib/study-store";
import type { StudyStage } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { STAGES } from "@/modules/mission/task-service";
import { getModule } from "@/modules/registry";

import { SUBJECT_COLORS } from "./subject-hooks";

const MAX_INLINE_FILE_BYTES = 350 * 1024;

export function SubjectsModule() {
  const { t, locale } = useI18n();
  const module = getModule("subjects");
  const { subjects, lessons, notes, attachments } = useStudyData();
  const copy = locale === "ar" ? AR : EN;

  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [subjectDialogOpen, setSubjectDialogOpen] = useState(false);
  const [newSubjectName, setNewSubjectName] = useState("");
  const [newSubjectColor, setNewSubjectColor] = useState<string>(SUBJECT_COLORS[0]);
  const [lessonDialogOpen, setLessonDialogOpen] = useState(false);
  const [newLessonTitle, setNewLessonTitle] = useState("");
  const [deleteSubjectId, setDeleteSubjectId] = useState<string | null>(null);

  const [noteTitle, setNoteTitle] = useState("");
  const [noteContent, setNoteContent] = useState("");
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteSavedMsg, setNoteSavedMsg] = useState<string | null>(null);
  const [fileNotice, setFileNotice] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const activeSubjectId =
    selectedSubjectId && subjects.some((s) => s.id === selectedSubjectId)
      ? selectedSubjectId
      : (subjects[0]?.id ?? null);

  const activeSubject = subjects.find((s) => s.id === activeSubjectId) ?? null;

  const normalizedQuery = search.trim().toLowerCase();

  const subjectLessons = useMemo(
    () =>
      lessons
        .filter((l) => l.subject_id === activeSubjectId)
        .filter((l) => !normalizedQuery || l.title.toLowerCase().includes(normalizedQuery))
        .sort((a, b) => a.position - b.position),
    [lessons, activeSubjectId, normalizedQuery],
  );

  const subjectNotes = useMemo(
    () =>
      notes
        .filter((n) => n.subject_id === activeSubjectId)
        .filter(
          (n) =>
            !normalizedQuery ||
            n.title.toLowerCase().includes(normalizedQuery) ||
            n.content.toLowerCase().includes(normalizedQuery),
        ),
    [notes, activeSubjectId, normalizedQuery],
  );

  const subjectFiles = useMemo(
    () =>
      attachments
        .filter((a) => a.subject_id === activeSubjectId)
        .filter((a) => !normalizedQuery || a.name.toLowerCase().includes(normalizedQuery)),
    [attachments, activeSubjectId, normalizedQuery],
  );

  const totalForSubject = lessons.filter((l) => l.subject_id === activeSubjectId).length;
  const doneForSubject = lessons.filter(
    (l) => l.subject_id === activeSubjectId && l.completed,
  ).length;
  const subjectProgress =
    totalForSubject > 0 ? Math.round((doneForSubject / totalForSubject) * 100) : 0;

  async function handleAddSubject() {
    if (!newSubjectName.trim()) return;
    const created = await createSubject({ name: newSubjectName, color: newSubjectColor });
    setSelectedSubjectId(created.id);
    setNewSubjectName("");
    setSubjectDialogOpen(false);
  }

  async function handleAddLesson() {
    if (!activeSubjectId || !newLessonTitle.trim()) return;
    await createLesson({ subject_id: activeSubjectId, title: newLessonTitle });
    setNewLessonTitle("");
    setLessonDialogOpen(false);
  }

  async function handleMoveLesson(lessonId: string, dir: -1 | 1) {
    const ordered = lessons
      .filter((l) => l.subject_id === activeSubjectId)
      .sort((a, b) => a.position - b.position);
    const idx = ordered.findIndex((l) => l.id === lessonId);
    const targetIdx = idx + dir;
    const a = ordered[idx];
    const b = ordered[targetIdx];
    if (!a || !b) return;
    await Promise.all([
      updateLesson(a.id, { position: b.position }),
      updateLesson(b.id, { position: a.position }),
    ]);
  }

  async function handleSaveNote() {
    if (!activeSubjectId || (!noteTitle.trim() && !noteContent.trim())) return;
    await upsertNote({
      ...(editingNoteId ? { id: editingNoteId } : {}),
      subject_id: activeSubjectId,
      lesson_id: null,
      title: noteTitle || copy.untitledNote,
      content: noteContent,
    });
    setEditingNoteId(null);
    setNoteTitle("");
    setNoteContent("");
    setNoteSavedMsg(copy.noteSaved);
    window.setTimeout(() => setNoteSavedMsg(null), 2500);
  }

  function handleFilePick(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file || !activeSubjectId) return;
    event.target.value = "";

    if (file.size <= MAX_INLINE_FILE_BYTES) {
      const reader = new FileReader();
      reader.onload = () => {
        void addAttachment({
          subject_id: activeSubjectId,
          lesson_id: null,
          name: file.name,
          mime_type: file.type,
          size_bytes: file.size,
          data_url: typeof reader.result === "string" ? reader.result : null,
        });
        setFileNotice(copy.fileSaved);
        window.setTimeout(() => setFileNotice(null), 3000);
      };
      reader.readAsDataURL(file);
    } else {
      void addAttachment({
        subject_id: activeSubjectId,
        lesson_id: null,
        name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
        data_url: null,
      });
      setFileNotice(copy.fileTooLarge);
      window.setTimeout(() => setFileNotice(null), 5000);
    }
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t.modules.subjects.name}
        description={t.modules.subjects.description}
        icon={module.icon}
        code={module.code}
        badge={
          <Badge variant="outline" className="border-primary/40 text-primary">
            {subjects.length} {copy.subjectsCount} · {lessons.length} {copy.lessonsCount}
          </Badge>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[18rem_minmax(0,1fr)]">
        {/* Subjects list */}
        <HoloPanel
          title={copy.subjectsTitle}
          icon={BookOpen}
          action={
            <Button
              type="button"
              size="icon"
              aria-label={copy.addSubject}
              onClick={() => setSubjectDialogOpen(true)}
              className="size-8 bg-primary text-primary-foreground hover:bg-primary-glow"
            >
              <Plus className="size-4" aria-hidden />
            </Button>
          }
        >
          {subjects.length === 0 ? (
            <EmptyState icon={BookOpen} title={copy.noSubjects} hint={copy.noSubjectsHint} />
          ) : (
            <ul className="flex flex-col gap-2">
              {subjects.map((subject) => {
                const subLessons = lessons.filter((l) => l.subject_id === subject.id);
                const subDone = subLessons.filter((l) => l.completed).length;
                const pct =
                  subLessons.length > 0 ? Math.round((subDone / subLessons.length) * 100) : 0;
                const active = subject.id === activeSubjectId;
                return (
                  <li key={subject.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedSubjectId(subject.id)}
                      className={cn(
                        "flex w-full flex-col gap-1.5 rounded-lg border p-3 text-start transition-colors",
                        active
                          ? "shadow-glow border-primary/50 bg-primary/10"
                          : "border-border bg-surface/50 hover:border-primary/40",
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-foreground">
                          <span
                            className="size-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: subject.color }}
                            aria-hidden
                          />
                          <span className="truncate">{subject.name}</span>
                        </span>
                        <span className="font-mono text-xs text-primary">{pct}%</span>
                      </div>
                      <Progress value={pct} className="h-1.5" />
                      <span className="text-xs text-muted-foreground">
                        {subDone}/{subLessons.length} {copy.lessonsDone}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </HoloPanel>

        {/* Subject detail workspace */}
        <div className="flex min-w-0 flex-col gap-4">
          {!activeSubject ? (
            <HoloPanel>
              <EmptyState icon={BookOpen} title={copy.selectSubject} hint={copy.noSubjectsHint} />
            </HoloPanel>
          ) : (
            <>
              <HoloPanel
                title={activeSubject.name}
                icon={BookOpen}
                action={
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => setLessonDialogOpen(true)}
                      className="h-8 gap-1.5 bg-primary text-primary-foreground hover:bg-primary-glow"
                    >
                      <Plus className="size-4" aria-hidden />
                      {copy.addLesson}
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="outline"
                      aria-label={copy.deleteSubject}
                      onClick={() => setDeleteSubjectId(activeSubject.id)}
                      className="size-8 border-border bg-transparent text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </div>
                }
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Progress value={subjectProgress} className="h-2 max-w-xs flex-1" />
                    <span className="font-mono text-sm text-primary">{subjectProgress}%</span>
                  </div>
                  <div className="relative w-full sm:w-64">
                    <Search
                      className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                      aria-hidden
                    />
                    <Input
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={copy.searchPlaceholder}
                      className="h-9 border-border bg-surface/60 ps-9 text-sm text-foreground"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  {subjectLessons.length === 0 ? (
                    <EmptyState icon={FileText} title={copy.noLessons} hint={copy.noLessonsHint} />
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {subjectLessons.map((lesson, idx) => (
                        <li
                          key={lesson.id}
                          className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-lg border border-border bg-surface/50 p-3"
                        >
                          <button
                            type="button"
                            aria-label={lesson.completed ? copy.markIncomplete : copy.markComplete}
                            onClick={() =>
                              void updateLesson(lesson.id, { completed: !lesson.completed })
                            }
                            className="text-primary hover:scale-110"
                          >
                            {lesson.completed ? (
                              <CheckCircle2 className="size-5 text-success" aria-hidden />
                            ) : (
                              <Circle className="size-5 text-muted-foreground" aria-hidden />
                            )}
                          </button>

                          <div className="min-w-0">
                            <p
                              className={cn(
                                "truncate text-sm font-medium text-foreground",
                                lesson.completed && "text-muted-foreground line-through",
                              )}
                            >
                              {lesson.title}
                            </p>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            <Select
                              value={lesson.stage}
                              onValueChange={(value) =>
                                void updateLesson(lesson.id, { stage: value as StudyStage })
                              }
                            >
                              <SelectTrigger className="h-8 w-32 border-border bg-background/50 text-xs text-foreground">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {STAGES.map((stage) => (
                                  <SelectItem key={stage} value={stage}>
                                    {copy.stages[stage]}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              disabled={idx === 0}
                              aria-label={copy.moveUp}
                              onClick={() => void handleMoveLesson(lesson.id, -1)}
                              className="size-7 text-muted-foreground"
                            >
                              <ArrowUp className="size-3.5" aria-hidden />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              disabled={idx === subjectLessons.length - 1}
                              aria-label={copy.moveDown}
                              onClick={() => void handleMoveLesson(lesson.id, 1)}
                              className="size-7 text-muted-foreground"
                            >
                              <ArrowDown className="size-3.5" aria-hidden />
                            </Button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={copy.deleteLesson}
                              onClick={() => void deleteLesson(lesson.id)}
                              className="size-7 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </HoloPanel>

              <div className="grid gap-4 xl:grid-cols-2">
                {/* Notes */}
                <HoloPanel title={copy.notesTitle} icon={NotebookPen}>
                  <div className="flex flex-col gap-2">
                    <Input
                      value={noteTitle}
                      onChange={(e) => setNoteTitle(e.target.value)}
                      placeholder={copy.noteTitlePlaceholder}
                      className="h-9 border-border bg-surface/60 text-foreground"
                    />
                    <Textarea
                      value={noteContent}
                      onChange={(e) => setNoteContent(e.target.value)}
                      rows={3}
                      placeholder={copy.noteContentPlaceholder}
                      className="border-border bg-surface/60 text-foreground"
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-success">{noteSavedMsg}</span>
                      <div className="flex gap-2">
                        {editingNoteId ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setEditingNoteId(null);
                              setNoteTitle("");
                              setNoteContent("");
                            }}
                            className="h-8 border-border bg-transparent text-foreground"
                          >
                            {t.common.close}
                          </Button>
                        ) : null}
                        <Button
                          type="button"
                          size="sm"
                          onClick={() => void handleSaveNote()}
                          disabled={!noteTitle.trim() && !noteContent.trim()}
                          className="h-8 bg-primary text-primary-foreground hover:bg-primary-glow"
                        >
                          {editingNoteId ? copy.updateNote : copy.saveNote}
                        </Button>
                      </div>
                    </div>
                  </div>
                  {subjectNotes.length > 0 ? (
                    <ul className="mt-4 flex flex-col gap-2 border-t border-border pt-3">
                      {subjectNotes.map((note) => (
                        <li
                          key={note.id}
                          className="rounded-lg border border-border bg-surface/50 p-3 text-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(note.id);
                                setNoteTitle(note.title);
                                setNoteContent(note.content);
                              }}
                              className="min-w-0 flex-1 text-start"
                            >
                              <p className="truncate font-medium text-foreground">{note.title}</p>
                              <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                                {note.content}
                              </p>
                            </button>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={copy.deleteNote}
                              onClick={() => void deleteNote(note.id)}
                              className="size-7 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </HoloPanel>

                {/* Attachments */}
                <HoloPanel
                  title={copy.filesTitle}
                  icon={Paperclip}
                  action={
                    <>
                      <input
                        ref={fileInputRef}
                        type="file"
                        onChange={handleFilePick}
                        className="sr-only"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => fileInputRef.current?.click()}
                        className="h-8 gap-1.5 border-border bg-transparent text-foreground"
                      >
                        <Plus className="size-4" aria-hidden />
                        {copy.attachFile}
                      </Button>
                    </>
                  }
                >
                  {fileNotice ? (
                    <p className="mb-3 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-foreground">
                      {fileNotice}
                    </p>
                  ) : null}
                  {subjectFiles.length === 0 ? (
                    <EmptyState icon={Paperclip} title={copy.noFiles} hint={copy.noFilesHint} />
                  ) : (
                    <ul className="flex flex-col gap-2">
                      {subjectFiles.map((file) => (
                        <li
                          key={file.id}
                          className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg border border-border bg-surface/50 p-3 text-sm"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-medium text-foreground">{file.name}</p>
                            <p className="text-xs text-muted-foreground">
                              {Math.max(1, Math.round(file.size_bytes / 1024))} KB
                              {file.data_url ? "" : ` · ${copy.metadataOnly}`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            {file.data_url ? (
                              <a
                                href={file.data_url}
                                download={file.name}
                                className="inline-flex size-8 items-center justify-center rounded-md text-primary hover:bg-primary/10"
                                aria-label={copy.download}
                              >
                                <Download className="size-4" aria-hidden />
                              </a>
                            ) : null}
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              aria-label={copy.deleteFile}
                              onClick={() => deleteAttachment(file.id)}
                              className="size-8 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2 className="size-3.5" aria-hidden />
                            </Button>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </HoloPanel>
              </div>
            </>
          )}
        </div>
      </div>

      <PromptDialog
        open={subjectDialogOpen}
        onOpenChange={setSubjectDialogOpen}
        title={copy.addSubject}
        label={copy.subjectNameLabel}
        value={newSubjectName}
        onValueChange={setNewSubjectName}
        onSubmit={() => void handleAddSubject()}
        confirmLabel={copy.add}
      >
        <div className="mt-2">
          <Label className="hud-label text-xs text-muted-foreground">{copy.colorLabel}</Label>
          <div className="mt-2 flex flex-wrap gap-2">
            {SUBJECT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                aria-label={color}
                onClick={() => setNewSubjectColor(color)}
                className={cn(
                  "size-7 rounded-full border-2 transition-transform",
                  newSubjectColor === color ? "scale-110 border-foreground" : "border-transparent",
                )}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
        </div>
      </PromptDialog>

      <PromptDialog
        open={lessonDialogOpen}
        onOpenChange={setLessonDialogOpen}
        title={copy.addLesson}
        label={copy.lessonTitleLabel}
        value={newLessonTitle}
        onValueChange={setNewLessonTitle}
        onSubmit={() => void handleAddLesson()}
        confirmLabel={copy.add}
      />

      <ConfirmDialog
        open={Boolean(deleteSubjectId)}
        onOpenChange={(open) => {
          if (!open) setDeleteSubjectId(null);
        }}
        title={copy.deleteSubjectTitle}
        description={copy.deleteSubjectBody}
        confirmLabel={copy.delete}
        onConfirm={() => {
          if (deleteSubjectId) void deleteSubject(deleteSubjectId);
          setDeleteSubjectId(null);
        }}
      />
    </div>
  );
}

const EN = {
  subjectsCount: "subjects",
  lessonsCount: "lessons",
  subjectsTitle: "Subjects",
  addSubject: "Add subject",
  subjectNameLabel: "Subject name",
  colorLabel: "Color",
  noSubjects: "No subjects yet",
  noSubjectsHint: "Add your own subjects and lessons — nothing is pre-filled.",
  selectSubject: "Select a subject",
  lessonsDone: "completed",
  addLesson: "Add lesson",
  lessonTitleLabel: "Lesson title",
  deleteSubject: "Delete subject",
  deleteSubjectTitle: "Delete subject and its lessons?",
  deleteSubjectBody: "All lessons, notes and attachments linked to this subject will be removed.",
  delete: "Delete",
  searchPlaceholder: "Search lessons, notes, files…",
  noLessons: "No lessons yet",
  noLessonsHint: "Add lessons from your curriculum to track each study stage.",
  markComplete: "Mark completed",
  markIncomplete: "Mark incomplete",
  moveUp: "Move up",
  moveDown: "Move down",
  deleteLesson: "Delete lesson",
  notesTitle: "Study notes",
  noteTitlePlaceholder: "Note title",
  noteContentPlaceholder: "Write your summary or key formulas…",
  saveNote: "Save note",
  updateNote: "Update note",
  untitledNote: "Untitled note",
  noteSaved: "Note saved.",
  deleteNote: "Delete note",
  filesTitle: "Attachments",
  attachFile: "Attach file",
  noFiles: "No attachments yet",
  noFilesHint: "Files up to 350 KB are stored locally for download.",
  fileSaved: "File saved locally.",
  fileTooLarge: "File exceeds 350 KB: saved as metadata only to keep local storage safe.",
  metadataOnly: "metadata only",
  download: "Download",
  deleteFile: "Delete file",
  add: "Add",
  stages: {
    understanding: "Understanding",
    memorization: "Memorization",
    practice: "Practice",
    self_test: "Self-test",
    revision: "Revision",
  } as Record<StudyStage, string>,
};

const AR = {
  subjectsCount: "مواد",
  lessonsCount: "دروس",
  subjectsTitle: "المواد الدراسية",
  addSubject: "إضافة مادة",
  subjectNameLabel: "اسم المادة",
  colorLabel: "اللون",
  noSubjects: "لا توجد مواد بعد",
  noSubjectsHint: "أضف موادك ودروسك الحقيقية — لا يوجد محتوى جاهز مختلق.",
  selectSubject: "اختر مادة",
  lessonsDone: "منجز",
  addLesson: "إضافة درس",
  lessonTitleLabel: "عنوان الدرس",
  deleteSubject: "حذف المادة",
  deleteSubjectTitle: "حذف المادة وكل دروسها؟",
  deleteSubjectBody: "سيتم حذف الدروس والملاحظات والمرفقات المرتبطة بهذه المادة.",
  delete: "حذف",
  searchPlaceholder: "ابحث في الدروس والملاحظات والملفات…",
  noLessons: "لا توجد دروس بعد",
  noLessonsHint: "أضف دروس منهجك لتتبّع مراحل الدراسة الخمس.",
  markComplete: "تحديد كمكتمل",
  markIncomplete: "إلغاء الإكمال",
  moveUp: "نقل لأعلى",
  moveDown: "نقل لأسفل",
  deleteLesson: "حذف الدرس",
  notesTitle: "الملاحظات الدراسية",
  noteTitlePlaceholder: "عنوان الملاحظة",
  noteContentPlaceholder: "اكتب ملخصك أو القوانين المهمة…",
  saveNote: "حفظ الملاحظة",
  updateNote: "تحديث الملاحظة",
  untitledNote: "ملاحظة بدون عنوان",
  noteSaved: "تم حفظ الملاحظة.",
  deleteNote: "حذف الملاحظة",
  filesTitle: "المرفقات",
  attachFile: "إرفاق ملف",
  noFiles: "لا توجد مرفقات بعد",
  noFilesHint: "الملفات حتى 350 كيلوبايت تُحفظ محليًا للتنزيل المباشر.",
  fileSaved: "تم حفظ الملف محليًا.",
  fileTooLarge: "حجم الملف أكبر من 350 كيلوبايت: تم حفظ اسمه فقط لحماية مساحة التخزين المحلية.",
  metadataOnly: "الاسم فقط",
  download: "تنزيل",
  deleteFile: "حذف الملف",
  add: "إضافة",
  stages: {
    understanding: "الفهم",
    memorization: "الحفظ",
    practice: "التطبيق",
    self_test: "الاختبار الذاتي",
    revision: "المراجعة",
  } as Record<StudyStage, string>,
};
