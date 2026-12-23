import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { Locale } from "@/i18n/config";

const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
const anonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"] as string | undefined;

export const isSupabaseConfigured = Boolean(url && anonKey);

function createInMemorySupabaseStub(): SupabaseClient {
  console.warn(
    "[AI Studio] Supabase environment variables are not configured — using in-memory stub.",
  );
  const tables = new Map<string, Record<string, unknown>[]>();
  const getTable = (name: string) => {
    let rows = tables.get(name);
    if (!rows) {
      rows = [];
      tables.set(name, rows);
    }
    return rows;
  };

  const makeQuery = (table: string) => {
    const filters: Array<[string, unknown]> = [];
    let op: "select" | "insert" | "update" | "delete" = "select";
    let payload: Record<string, unknown> | null = null;
    let mode: "many" | "single" | "maybeSingle" = "many";

    const execute = async () => {
      const rows = getTable(table);
      const matches = (row: Record<string, unknown>) =>
        filters.every(([col, val]) => row[col] === val);

      if (op === "insert" && payload) {
        const record: Record<string, unknown> = {
          id:
            typeof crypto !== "undefined" && "randomUUID" in crypto
              ? crypto.randomUUID()
              : `${Date.now()}-${Math.random()}`,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          ...payload,
        };
        rows.push(record);
        return { data: mode === "many" ? [record] : record, error: null };
      }

      if (op === "update" && payload) {
        const updated: Record<string, unknown>[] = [];
        for (let i = 0; i < rows.length; i++) {
          const current = rows[i];
          if (current && matches(current)) {
            const next = { ...current, ...payload };
            rows[i] = next;
            updated.push(next);
          }
        }
        return {
          data: mode === "many" ? updated : (updated[0] ?? null),
          error: null,
        };
      }

      if (op === "delete") {
        const remaining = rows.filter((row) => !matches(row));
        tables.set(table, remaining);
        return { data: null, error: null };
      }

      const filtered = rows.filter(matches);
      if (mode === "single") {
        return { data: filtered[0] ?? null, error: null };
      }
      if (mode === "maybeSingle") {
        return { data: filtered[0] ?? null, error: null };
      }
      return { data: filtered, error: null };
    };

    const builder: {
      select: (...args: unknown[]) => typeof builder;
      insert: (row: Record<string, unknown>) => typeof builder;
      update: (patch: Record<string, unknown>) => typeof builder;
      delete: () => typeof builder;
      eq: (col: string, val: unknown) => typeof builder;
      order: (...args: unknown[]) => typeof builder;
      single: () => Promise<{ data: unknown; error: null }>;
      maybeSingle: () => Promise<{ data: unknown; error: null }>;
      then: Promise<{ data: unknown; error: null }>["then"];
    } = {
      select: () => builder,
      insert: (row) => {
        op = "insert";
        payload = row;
        return builder;
      },
      update: (patch) => {
        op = "update";
        payload = patch;
        return builder;
      },
      delete: () => {
        op = "delete";
        return builder;
      },
      eq: (col, val) => {
        filters.push([col, val]);
        return builder;
      },
      order: () => builder,
      single: () => {
        mode = "single";
        return execute();
      },
      maybeSingle: () => {
        mode = "maybeSingle";
        return execute();
      },
      then: (onfulfilled, onrejected) => execute().then(onfulfilled, onrejected),
    };
    return builder;
  };

  return {
    auth: {
      getSession: async () => ({ data: { session: null }, error: null }),
      onAuthStateChange: () => ({
        data: { subscription: { unsubscribe: () => {} } },
      }),
      signInWithPassword: async () => ({
        data: { session: null, user: null },
        error: new Error("Supabase is not configured."),
      }),
      signUp: async () => ({
        data: { session: null, user: null },
        error: new Error("Supabase is not configured."),
      }),
      resetPasswordForEmail: async () => ({
        data: {},
        error: new Error("Supabase is not configured."),
      }),
      signOut: async () => ({ error: null }),
    },
    from: (table: string) => makeQuery(table),
  } as unknown as SupabaseClient;
}

export const supabase: SupabaseClient =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
        global: {
          headers: { "x-client-info": "jarvis-study-os" },
        },
      })
    : createInMemorySupabaseStub();

export interface Profile {
  id: string;
  display_name: string;
  target_grade_percent: number | null;
  next_exam_date: string | null;
  locale: Locale;
  created_at: string;
}

export interface TaskRow {
  id: string;
  title: string;
  detail: string;
  status: "not_started" | "in_progress" | "completed";
  priority: "low" | "medium" | "high";
  due_date: string | null;
  subject_id: string | null;
  created_at: string;
  completed_at: string | null;
}

export interface SubjectRow {
  id: string;
  name: string;
  color: string;
  created_at: string;
}

export interface LessonRow {
  id: string;
  subject_id: string;
  title: string;
  position: number;
  stage: StudyStage;
  completed: boolean;
}

export type StudyStage = "understanding" | "memorization" | "practice" | "self_test" | "revision";

export interface NoteRow {
  id: string;
  subject_id: string | null;
  lesson_id: string | null;
  title: string;
  content: string;
  updated_at: string;
}

export interface StudySessionRow {
  id: string;
  started_at: string;
  ended_at: string | null;
  planned_seconds: number;
  actual_seconds: number;
  break_seconds: number;
  subject_id: string | null;
  stage: StudyStage;
  notes: string;
  status: "active" | "completed";
}

export interface ExamQuestion {
  id: string;
  type: "mcq" | "true_false" | "short_answer" | "essay" | "problem";
  prompt: string;
  options?: string[];
  answer: string;
  explanation?: string;
}

export interface ExamAttemptRow {
  id: string;
  title: string;
  subject_id: string | null;
  mode: "practice" | "exam";
  duration_seconds: number;
  total_questions: number;
  correct_count: number;
  score_percent: number | null;
  questions: ExamQuestion[];
  answers?: Record<string, string>;
  started_at: string;
  completed_at: string | null;
}

export interface ChatConversationRow {
  id: string;
  title: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: string;
  conversation_id: string;
  role: "user" | "assistant";
  content: string;
  mode: "tutor" | "analyst" | "planner" | "quick";
  created_at: string;
}

export interface UserSettingsRow {
  notifications_enabled: boolean;
  sound_enabled: boolean;
  voice_enabled: boolean;
  ai_memory_enabled: boolean;
  share_data_with_ai: boolean;
}
