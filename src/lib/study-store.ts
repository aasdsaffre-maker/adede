import { useSyncExternalStore } from "react";

import type { Locale } from "@/i18n/config";
import type {
  ChatConversationRow,
  ChatMessageRow,
  ExamAttemptRow,
  ExamQuestion,
  LessonRow,
  NoteRow,
  Profile,
  StudySessionRow,
  StudyStage,
  SubjectRow,
  TaskRow,
  UserSettingsRow,
} from "@/lib/supabase";
import { isSupabaseConfigured, supabase } from "@/lib/supabase";

export type StorageMode = "supabase" | "local";

export interface AttachmentRow {
  id: string;
  subject_id: string;
  lesson_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  /** Stored inline as a data URL only for small files (<= 350 KB) in local mode. */
  data_url: string | null;
  created_at: string;
}

export interface ExamTemplateRow {
  id: string;
  title: string;
  subject_id: string | null;
  mode: "practice" | "exam";
  duration_minutes: number;
  scheduled_date: string | null;
  questions: ExamQuestion[];
  created_at: string;
}

export interface StudySnapshot {
  profile: Profile;
  settings: UserSettingsRow;
  subjects: SubjectRow[];
  lessons: LessonRow[];
  notes: NoteRow[];
  attachments: AttachmentRow[];
  tasks: TaskRow[];
  studySessions: StudySessionRow[];
  examTemplates: ExamTemplateRow[];
  examAttempts: ExamAttemptRow[];
  conversations: ChatConversationRow[];
  chatMessages: ChatMessageRow[];
  updatedAt: string;
}

const STORAGE_KEY = "jarvis.studyos.v1";

function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function defaultProfile(locale: Locale = "ar"): Profile {
  return {
    id: "local-profile",
    display_name: "",
    target_grade_percent: 93,
    next_exam_date: null,
    locale,
    created_at: new Date().toISOString(),
  };
}

export const DEFAULT_SETTINGS: UserSettingsRow = {
  notifications_enabled: true,
  sound_enabled: true,
  voice_enabled: true,
  ai_memory_enabled: true,
  share_data_with_ai: true,
};

function createEmptySnapshot(): StudySnapshot {
  return {
    profile: defaultProfile("ar"),
    settings: { ...DEFAULT_SETTINGS },
    subjects: [],
    lessons: [],
    notes: [],
    attachments: [],
    tasks: [],
    studySessions: [],
    examTemplates: [],
    examAttempts: [],
    conversations: [],
    chatMessages: [],
    updatedAt: new Date().toISOString(),
  };
}

let memorySnapshot: StudySnapshot = createEmptySnapshot();
let hydrated = false;
let cloudUserId: string | null = null;
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) {
    listener();
  }
}

function persistLocal(next: StudySnapshot) {
  memorySnapshot = { ...next, updatedAt: new Date().toISOString() };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memorySnapshot));
    } catch {
      // storage quota exceeded or blocked — keep state in memory and notify via caller
    }
  }
  emit();
}

export function hydrateStudyStore() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StudySnapshot>;
      memorySnapshot = {
        profile: { ...defaultProfile("ar"), ...(parsed.profile ?? {}) },
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
        subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
        lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
        notes: Array.isArray(parsed.notes) ? parsed.notes : [],
        attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
        tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
        studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
        examTemplates: Array.isArray(parsed.examTemplates) ? parsed.examTemplates : [],
        examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
        conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
        chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
        updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date().toISOString(),
      };
      emit();
    }
  } catch {
    // ignore corrupt JSON and keep empty state
  }
}

export function setCloudUser(userId: string | null) {
  cloudUserId = userId;
  if (userId && isSupabaseConfigured) {
    void syncFromSupabase(userId);
  }
  emit();
}

export function getStorageMode(): StorageMode {
  return isSupabaseConfigured && cloudUserId ? "supabase" : "local";
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const SERVER_EMPTY = createEmptySnapshot();

function getSnapshot(): StudySnapshot {
  if (typeof window === "undefined") return SERVER_EMPTY;
  if (!hydrated) hydrateStudyStore();
  return memorySnapshot;
}

function getServerSnapshot(): StudySnapshot {
  return SERVER_EMPTY;
}

export function useStudyData(): StudySnapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

export function getStudySnapshot(): StudySnapshot {
  return getSnapshot();
}

/** Pulls user-isolated rows from Supabase when configured and signed in. */
export async function syncFromSupabase(userId: string): Promise<void> {
  if (!isSupabaseConfigured || !userId) return;
  try {
    const [
      profRes,
      settRes,
      subjRes,
      lessRes,
      noteRes,
      taskRes,
      sessRes,
      examRes,
      convRes,
      msgRes,
    ] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("user_settings").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("subjects").select("*").order("created_at", { ascending: true }),
      supabase.from("lessons").select("*").order("position", { ascending: true }),
      supabase.from("notes").select("*").order("updated_at", { ascending: false }),
      supabase.from("tasks").select("*").order("created_at", { ascending: false }),
      supabase.from("study_sessions").select("*").order("started_at", { ascending: false }),
      supabase.from("exam_attempts").select("*").order("started_at", { ascending: false }),
      supabase.from("chat_conversations").select("*").order("updated_at", { ascending: false }),
      supabase.from("chat_messages").select("*").order("created_at", { ascending: true }),
    ]);

    const current = getSnapshot();
    persistLocal({
      ...current,
      profile: (profRes.data as Profile | null) ?? current.profile,
      settings: (settRes.data as UserSettingsRow | null)
        ? { ...DEFAULT_SETTINGS, ...(settRes.data as Partial<UserSettingsRow>) }
        : current.settings,
      subjects: (subjRes.data as SubjectRow[] | null) ?? current.subjects,
      lessons: (lessRes.data as LessonRow[] | null) ?? current.lessons,
      notes: (noteRes.data as NoteRow[] | null) ?? current.notes,
      tasks: (taskRes.data as TaskRow[] | null) ?? current.tasks,
      studySessions: (sessRes.data as StudySessionRow[] | null) ?? current.studySessions,
      examAttempts: (examRes.data as ExamAttemptRow[] | null) ?? current.examAttempts,
      conversations: (convRes.data as ChatConversationRow[] | null) ?? current.conversations,
      chatMessages: (msgRes.data as ChatMessageRow[] | null) ?? current.chatMessages,
    });
  } catch (err) {
    console.warn("Supabase sync failed, keeping local snapshot:", err);
  }
}

/* ---------- Profile & Settings ---------- */

export async function updateProfile(patch: Partial<Profile>): Promise<Profile> {
  const current = getSnapshot();
  const nextProfile: Profile = { ...current.profile, ...patch };
  persistLocal({ ...current, profile: nextProfile });

  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase
      .from("profiles")
      .update({
        display_name: nextProfile.display_name,
        target_grade_percent: nextProfile.target_grade_percent,
        next_exam_date: nextProfile.next_exam_date,
        locale: nextProfile.locale,
        updated_at: new Date().toISOString(),
      })
      .eq("id", cloudUserId);
    if (error) throw error;
  }
  return nextProfile;
}

export async function updateSettings(patch: Partial<UserSettingsRow>): Promise<UserSettingsRow> {
  const current = getSnapshot();
  const nextSettings: UserSettingsRow = { ...current.settings, ...patch };
  persistLocal({ ...current, settings: nextSettings });

  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("user_settings").upsert({
      user_id: cloudUserId,
      ...nextSettings,
      updated_at: new Date().toISOString(),
    });
    if (error) throw error;
  }
  return nextSettings;
}

/* ---------- Subjects, Lessons, Notes, Attachments ---------- */

export async function createSubject(input: { name: string; color: string }): Promise<SubjectRow> {
  const name = input.name.trim().slice(0, 120);
  if (!name) throw new Error("Subject name is required.");
  const localRow: SubjectRow = {
    id: newId(),
    name,
    color: input.color,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("subjects")
      .insert({ name, color: input.color })
      .select()
      .single();
    if (error) throw error;
    const saved = data as SubjectRow;
    const current = getSnapshot();
    persistLocal({ ...current, subjects: [...current.subjects, saved] });
    return saved;
  }

  const current = getSnapshot();
  persistLocal({ ...current, subjects: [...current.subjects, localRow] });
  return localRow;
}

export async function updateSubject(id: string, patch: Partial<Pick<SubjectRow, "name" | "color">>): Promise<void> {
  const current = getSnapshot();
  persistLocal({
    ...current,
    subjects: current.subjects.map((s) => (s.id === id ? { ...s, ...patch } : s)),
  });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("subjects").update(patch).eq("id", id);
    if (error) throw error;
  }
}

export async function deleteSubject(id: string): Promise<void> {
  const current = getSnapshot();
  persistLocal({
    ...current,
    subjects: current.subjects.filter((s) => s.id !== id),
    lessons: current.lessons.filter((l) => l.subject_id !== id),
    notes: current.notes.filter((n) => n.subject_id !== id),
    attachments: current.attachments.filter((a) => a.subject_id !== id),
  });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("subjects").delete().eq("id", id);
    if (error) throw error;
  }
}

export async function createLesson(input: {
  subject_id: string;
  title: string;
  stage?: StudyStage;
}): Promise<LessonRow> {
  const current = getSnapshot();
  const siblings = current.lessons.filter((l) => l.subject_id === input.subject_id);
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("Lesson title is required.");
  const stage: StudyStage = input.stage ?? "understanding";
  const position = siblings.length;

  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("lessons")
      .insert({ subject_id: input.subject_id, title, position, stage, completed: false })
      .select()
      .single();
    if (error) throw error;
    const saved = data as LessonRow;
    persistLocal({ ...getSnapshot(), lessons: [...getSnapshot().lessons, saved] });
    return saved;
  }

  const row: LessonRow = {
    id: newId(),
    subject_id: input.subject_id,
    title,
    position,
    stage,
    completed: false,
  };
  persistLocal({ ...current, lessons: [...current.lessons, row] });
  return row;
}

export async function updateLesson(id: string, patch: Partial<LessonRow>): Promise<void> {
  const current = getSnapshot();
  persistLocal({
    ...current,
    lessons: current.lessons.map((l) => (l.id === id ? { ...l, ...patch } : l)),
  });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("lessons").update(patch).eq("id", id);
    if (error) throw error;
  }
}

export async function deleteLesson(id: string): Promise<void> {
  const current = getSnapshot();
  persistLocal({
    ...current,
    lessons: current.lessons.filter((l) => l.id !== id),
    notes: current.notes.filter((n) => n.lesson_id !== id),
    attachments: current.attachments.filter((a) => a.lesson_id !== id),
  });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("lessons").delete().eq("id", id);
    if (error) throw error;
  }
}

export async function upsertNote(input: {
  id?: string;
  subject_id: string | null;
  lesson_id: string | null;
  title: string;
  content: string;
}): Promise<NoteRow> {
  const now = new Date().toISOString();
  const title = input.title.trim().slice(0, 200);
  const content = input.content.slice(0, 20000);
  const current = getSnapshot();

  if (input.id) {
    const updated: NoteRow = {
      id: input.id,
      subject_id: input.subject_id,
      lesson_id: input.lesson_id,
      title,
      content,
      updated_at: now,
    };
    persistLocal({
      ...current,
      notes: current.notes.map((n) => (n.id === input.id ? updated : n)),
    });
    if (isSupabaseConfigured && cloudUserId) {
      const { error } = await supabase
        .from("notes")
        .update({ title, content, subject_id: input.subject_id, lesson_id: input.lesson_id, updated_at: now })
        .eq("id", input.id);
      if (error) throw error;
    }
    return updated;
  }

  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("notes")
      .insert({ subject_id: input.subject_id, lesson_id: input.lesson_id, title, content })
      .select()
      .single();
    if (error) throw error;
    const saved = data as NoteRow;
    persistLocal({ ...getSnapshot(), notes: [saved, ...getSnapshot().notes] });
    return saved;
  }

  const row: NoteRow = {
    id: newId(),
    subject_id: input.subject_id,
    lesson_id: input.lesson_id,
    title,
    content,
    updated_at: now,
  };
  persistLocal({ ...current, notes: [row, ...current.notes] });
  return row;
}

export async function deleteNote(id: string): Promise<void> {
  const current = getSnapshot();
  persistLocal({ ...current, notes: current.notes.filter((n) => n.id !== id) });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("notes").delete().eq("id", id);
    if (error) throw error;
  }
}

export async function addAttachment(input: {
  subject_id: string;
  lesson_id: string | null;
  name: string;
  mime_type: string;
  size_bytes: number;
  data_url: string | null;
}): Promise<AttachmentRow> {
  const row: AttachmentRow = {
    id: newId(),
    subject_id: input.subject_id,
    lesson_id: input.lesson_id,
    name: input.name.slice(0, 180),
    mime_type: input.mime_type || "application/octet-stream",
    size_bytes: input.size_bytes,
    data_url: input.data_url,
    created_at: new Date().toISOString(),
  };
  const current = getSnapshot();
  persistLocal({ ...current, attachments: [row, ...current.attachments] });
  return row;
}

export function deleteAttachment(id: string): void {
  const current = getSnapshot();
  persistLocal({ ...current, attachments: current.attachments.filter((a) => a.id !== id) });
}

/* ---------- Tasks (Mission Control) ---------- */

export async function createTaskItem(input: {
  title: string;
  detail?: string;
  priority: TaskRow["priority"];
  due_date: string | null;
  subject_id: string | null;
  status?: TaskRow["status"];
}): Promise<TaskRow> {
  const title = input.title.trim().slice(0, 200);
  if (!title) throw new Error("Task title is required.");
  const detail = (input.detail ?? "").trim().slice(0, 2000);
  const status: TaskRow["status"] = input.status ?? "not_started";
  const now = new Date().toISOString();

  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("tasks")
      .insert({
        title,
        detail,
        priority: input.priority,
        due_date: input.due_date,
        subject_id: input.subject_id,
        status,
      })
      .select()
      .single();
    if (error) throw error;
    const saved = data as TaskRow;
    persistLocal({ ...getSnapshot(), tasks: [saved, ...getSnapshot().tasks] });
    return saved;
  }

  const row: TaskRow = {
    id: newId(),
    title,
    detail,
    status,
    priority: input.priority,
    due_date: input.due_date,
    subject_id: input.subject_id,
    created_at: now,
    completed_at: (input.status ?? "not_started") === "completed" ? now : null,
  };
  const current = getSnapshot();
  persistLocal({ ...current, tasks: [row, ...current.tasks] });
  return row;
}

export async function updateTaskItem(id: string, patch: Partial<TaskRow>): Promise<void> {
  const now = new Date().toISOString();
  const extra: Partial<TaskRow> = {};
  if (patch.status === "completed") extra.completed_at = now;
  else if (patch.status) extra.completed_at = null;

  const current = getSnapshot();
  persistLocal({
    ...current,
    tasks: current.tasks.map((task) => (task.id === id ? { ...task, ...patch, ...extra } : task)),
  });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase
      .from("tasks")
      .update({ ...patch, ...extra, updated_at: now })
      .eq("id", id);
    if (error) throw error;
  }
}

export async function deleteTaskItem(id: string): Promise<TaskRow | null> {
  const current = getSnapshot();
  const removed = current.tasks.find((t) => t.id === id) ?? null;
  persistLocal({ ...current, tasks: current.tasks.filter((t) => t.id !== id) });
  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("tasks").delete().eq("id", id);
    if (error) throw error;
  }
  return removed;
}

export async function restoreTaskItem(task: TaskRow): Promise<void> {
  const current = getSnapshot();
  if (current.tasks.some((t) => t.id === task.id)) return;
  persistLocal({ ...current, tasks: [task, ...current.tasks] });
  if (isSupabaseConfigured && cloudUserId) {
    await supabase.from("tasks").insert({
      title: task.title,
      detail: task.detail,
      status: task.status,
      priority: task.priority,
      due_date: task.due_date,
      subject_id: task.subject_id,
    });
  }
}

/* ---------- Study Sessions (Focus Chamber) ---------- */

export async function createStudySession(input: {
  subject_id: string | null;
  stage: StudyStage;
  planned_seconds: number;
}): Promise<StudySessionRow> {
  const now = new Date().toISOString();
  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("study_sessions")
      .insert({
        subject_id: input.subject_id,
        stage: input.stage,
        planned_seconds: Math.max(60, input.planned_seconds),
        status: "active",
      })
      .select()
      .single();
    if (error) throw error;
    const saved = data as StudySessionRow;
    persistLocal({ ...getSnapshot(), studySessions: [saved, ...getSnapshot().studySessions] });
    return saved;
  }

  const row: StudySessionRow = {
    id: newId(),
    started_at: now,
    ended_at: null,
    planned_seconds: Math.max(60, input.planned_seconds),
    actual_seconds: 0,
    break_seconds: 0,
    subject_id: input.subject_id,
    stage: input.stage,
    notes: "",
    status: "active",
  };
  const current = getSnapshot();
  persistLocal({ ...current, studySessions: [row, ...current.studySessions] });
  return row;
}

export async function updateStudySession(
  id: string,
  patch: Partial<StudySessionRow>,
): Promise<StudySessionRow | null> {
  const current = getSnapshot();
  let updatedRow: StudySessionRow | null = null;
  const nextList = current.studySessions.map((session) => {
    if (session.id !== id) return session;
    updatedRow = { ...session, ...patch };
    return updatedRow;
  });
  persistLocal({ ...current, studySessions: nextList });

  if (isSupabaseConfigured && cloudUserId) {
    const { error } = await supabase.from("study_sessions").update(patch).eq("id", id);
    if (error) throw error;
  }
  return updatedRow;
}

/* ---------- Exams (Exam Simulator) ---------- */

export function createExamTemplate(input: {
  title: string;
  subject_id: string | null;
  mode: "practice" | "exam";
  duration_minutes: number;
  scheduled_date: string | null;
  questions: ExamQuestion[];
}): ExamTemplateRow {
  const row: ExamTemplateRow = {
    id: newId(),
    title: input.title.trim().slice(0, 160),
    subject_id: input.subject_id,
    mode: input.mode,
    duration_minutes: Math.max(1, Math.min(240, input.duration_minutes)),
    scheduled_date: input.scheduled_date,
    questions: input.questions,
    created_at: new Date().toISOString(),
  };
  const current = getSnapshot();
  persistLocal({ ...current, examTemplates: [row, ...current.examTemplates] });
  return row;
}

export function deleteExamTemplate(id: string): void {
  const current = getSnapshot();
  persistLocal({ ...current, examTemplates: current.examTemplates.filter((e) => e.id !== id) });
}

export async function recordExamAttempt(input: {
  title: string;
  subject_id: string | null;
  mode: "practice" | "exam";
  duration_seconds: number;
  total_questions: number;
  correct_count: number;
  score_percent: number | null;
  questions: ExamQuestion[];
  answers: Record<string, string>;
  started_at: string;
}): Promise<ExamAttemptRow> {
  const completed_at = new Date().toISOString();
  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("exam_attempts")
      .insert({
        title: input.title,
        subject_id: input.subject_id,
        mode: input.mode,
        duration_seconds: Math.max(0, input.duration_seconds),
        total_questions: input.total_questions,
        correct_count: input.correct_count,
        score_percent: input.score_percent,
        questions: input.questions,
        started_at: input.started_at,
        completed_at,
      })
      .select()
      .single();
    if (error) throw error;
    const saved = { ...(data as ExamAttemptRow), answers: input.answers };
    persistLocal({ ...getSnapshot(), examAttempts: [saved, ...getSnapshot().examAttempts] });
    return saved;
  }

  const row: ExamAttemptRow = {
    id: newId(),
    title: input.title,
    subject_id: input.subject_id,
    mode: input.mode,
    duration_seconds: Math.max(0, input.duration_seconds),
    total_questions: input.total_questions,
    correct_count: input.correct_count,
    score_percent: input.score_percent,
    questions: input.questions,
    answers: input.answers,
    started_at: input.started_at,
    completed_at,
  };
  const current = getSnapshot();
  persistLocal({ ...current, examAttempts: [row, ...current.examAttempts] });
  return row;
}

/* ---------- AI Chat & Memory ---------- */

export async function createConversation(title: string): Promise<ChatConversationRow> {
  const now = new Date().toISOString();
  const safeTitle = title.trim().slice(0, 120) || "JARVIS";
  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("chat_conversations")
      .insert({ title: safeTitle })
      .select()
      .single();
    if (error) throw error;
    const saved = data as ChatConversationRow;
    persistLocal({ ...getSnapshot(), conversations: [saved, ...getSnapshot().conversations] });
    return saved;
  }

  const row: ChatConversationRow = { id: newId(), title: safeTitle, updated_at: now };
  const current = getSnapshot();
  persistLocal({ ...current, conversations: [row, ...current.conversations] });
  return row;
}

export async function renameConversation(id: string, title: string): Promise<void> {
  const now = new Date().toISOString();
  const safeTitle = title.trim().slice(0, 120) || "JARVIS";
  const current = getSnapshot();
  persistLocal({
    ...current,
    conversations: current.conversations.map((c) =>
      c.id === id ? { ...c, title: safeTitle, updated_at: now } : c,
    ),
  });
  if (isSupabaseConfigured && cloudUserId) {
    await supabase
      .from("chat_conversations")
      .update({ title: safeTitle, updated_at: now })
      .eq("id", id);
  }
}

export async function deleteConversation(id: string): Promise<void> {
  const current = getSnapshot();
  persistLocal({
    ...current,
    conversations: current.conversations.filter((c) => c.id !== id),
    chatMessages: current.chatMessages.filter((m) => m.conversation_id !== id),
  });
  if (isSupabaseConfigured && cloudUserId) {
    await supabase.from("chat_conversations").delete().eq("id", id);
  }
}

export async function addChatMessage(input: {
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  mode: ChatMessageRow["mode"];
}): Promise<ChatMessageRow> {
  const now = new Date().toISOString();
  const content = input.content.slice(0, 32000);
  if (isSupabaseConfigured && cloudUserId) {
    const { data, error } = await supabase
      .from("chat_messages")
      .insert({
        conversation_id: input.conversation_id,
        role: input.role,
        content,
        mode: input.mode,
      })
      .select()
      .single();
    if (error) throw error;
    const saved = data as ChatMessageRow;
    const current = getSnapshot();
    persistLocal({
      ...current,
      chatMessages: [...current.chatMessages, saved],
      conversations: current.conversations.map((c) =>
        c.id === input.conversation_id ? { ...c, updated_at: now } : c,
      ),
    });
    return saved;
  }

  const row: ChatMessageRow = {
    id: newId(),
    conversation_id: input.conversation_id,
    role: input.role,
    content,
    mode: input.mode,
    created_at: now,
  };
  const current = getSnapshot();
  persistLocal({
    ...current,
    chatMessages: [...current.chatMessages, row],
    conversations: current.conversations.map((c) =>
      c.id === input.conversation_id ? { ...c, updated_at: now } : c,
    ),
  });
  return row;
}

export async function clearAllAiConversations(): Promise<void> {
  const current = getSnapshot();
  persistLocal({ ...current, conversations: [], chatMessages: [] });
  if (isSupabaseConfigured && cloudUserId) {
    await supabase.from("chat_conversations").delete().eq("user_id", cloudUserId);
  }
}

/* ---------- Backup & Reset ---------- */

export function exportStudyDataJson(): string {
  return JSON.stringify(getSnapshot(), null, 2);
}

export function importStudyDataJson(json: string): { ok: boolean; error?: string } {
  try {
    const parsed = JSON.parse(json) as Partial<StudySnapshot>;
    if (!parsed || typeof parsed !== "object") {
      return { ok: false, error: "Invalid backup file." };
    }
    const base = createEmptySnapshot();
    persistLocal({
      profile: { ...base.profile, ...(parsed.profile ?? {}) },
      settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      subjects: Array.isArray(parsed.subjects) ? parsed.subjects : [],
      lessons: Array.isArray(parsed.lessons) ? parsed.lessons : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      attachments: Array.isArray(parsed.attachments) ? parsed.attachments : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
      studySessions: Array.isArray(parsed.studySessions) ? parsed.studySessions : [],
      examTemplates: Array.isArray(parsed.examTemplates) ? parsed.examTemplates : [],
      examAttempts: Array.isArray(parsed.examAttempts) ? parsed.examAttempts : [],
      conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
      chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : [],
      updatedAt: new Date().toISOString(),
    });
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not parse JSON backup." };
  }
}

export function clearAllLocalData(): void {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.localStorage.removeItem("jarvis.focus.timer");
    } catch {
      // ignore
    }
  }
  persistLocal(createEmptySnapshot());
}
