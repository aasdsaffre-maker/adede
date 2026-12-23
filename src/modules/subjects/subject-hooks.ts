import { useMemo } from "react";

import { useStudyData } from "@/lib/study-store";
import type { LessonRow, NoteRow, SubjectRow } from "@/lib/supabase";
import type { Stage, TaskPriority } from "@/modules/mission/task-service";

export const SUBJECT_COLORS = [
  "#38bdf8",
  "#34d399",
  "#fbbf24",
  "#f87171",
  "#a78bfa",
  "#f472b6",
] as const;

export function useSubjects() {
  const { subjects } = useStudyData();
  return { subjects, error: null as string | null, reload: async () => {} };
}

export function useLessons(subjectId: string | null) {
  const { lessons } = useStudyData();
  const filtered = useMemo(
    () =>
      subjectId
        ? lessons
            .filter((l) => l.subject_id === subjectId)
            .sort((a, b) => a.position - b.position)
        : [],
    [lessons, subjectId],
  );
  return { lessons: filtered, error: null as string | null, reload: async () => {} };
}

export function useNotes(subjectId: string | null) {
  const { notes } = useStudyData();
  const filtered = useMemo(
    () => (subjectId ? notes.filter((n) => n.subject_id === subjectId) : notes),
    [notes, subjectId],
  );
  return { notes: filtered, error: null as string | null, reload: async () => {} };
}

export function useSubjectsForPicker() {
  const { subjects } = useStudyData();
  return useMemo(
    () =>
      subjects.map((subject) => ({
        id: subject.id,
        name: subject.name,
        color: subject.color,
      })),
    [subjects],
  );
}

export type { SubjectRow, LessonRow, NoteRow, Stage, TaskPriority };
