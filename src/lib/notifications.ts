import type { StudySnapshot } from "@/lib/study-store";

export interface RealNotification {
  id: string;
  title: string;
  detail: string;
  kind: "overdue" | "exam" | "revision";
  to: "/mission-control" | "/exams" | "/subjects";
}

function daysBetweenToday(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Builds notifications strictly from real saved study data (zero invented alerts). */
export function buildRealNotifications(
  data: StudySnapshot,
  locale: "ar" | "en",
): RealNotification[] {
  if (!data.settings.notifications_enabled) return [];
  const items: RealNotification[] = [];
  const todayStr = new Date().toISOString().slice(0, 10);

  for (const task of data.tasks) {
    if (task.status === "completed" || !task.due_date) continue;
    if (task.due_date < todayStr) {
      items.push({
        id: `overdue-${task.id}`,
        title: task.title,
        detail: locale === "ar" ? `مهمة متأخرة منذ ${task.due_date}` : `Overdue since ${task.due_date}`,
        kind: "overdue",
        to: "/mission-control",
      });
    }
  }

  for (const tpl of data.examTemplates) {
    if (!tpl.scheduled_date) continue;
    const diff = daysBetweenToday(tpl.scheduled_date);
    if (diff >= 0 && diff <= 14) {
      items.push({
        id: `exam-${tpl.id}`,
        title: tpl.title,
        detail:
          diff === 0
            ? locale === "ar"
              ? "الاختبار اليوم!"
              : "Exam is today!"
            : locale === "ar"
              ? `بعد ${diff} يوم (${tpl.scheduled_date})`
              : `In ${diff} day(s) (${tpl.scheduled_date})`,
        kind: "exam",
        to: "/exams",
      });
    }
  }

  if (data.profile.next_exam_date) {
    const diff = daysBetweenToday(data.profile.next_exam_date);
    if (diff >= 0 && diff <= 14) {
      items.push({
        id: "profile-exam",
        title: locale === "ar" ? "الاختبار القادم" : "Next exam",
        detail:
          diff === 0
            ? locale === "ar"
              ? "اليوم!"
              : "Today!"
            : locale === "ar"
              ? `متبقٍ ${diff} يوم (${data.profile.next_exam_date})`
              : `${diff} day(s) left (${data.profile.next_exam_date})`,
        kind: "exam",
        to: "/exams",
      });
    }
  }

  for (const lesson of data.lessons) {
    if (!lesson.completed && lesson.stage === "revision") {
      items.push({
        id: `rev-${lesson.id}`,
        title: lesson.title,
        detail: locale === "ar" ? "بانتظار إكمال المراجعة" : "Awaiting revision completion",
        kind: "revision",
        to: "/subjects",
      });
    }
  }

  return items.slice(0, 12);
}

export function buildStudyContextSummary(data: StudySnapshot): string {
  const lines: string[] = [];
  if (data.profile.display_name) lines.push(`Student name: ${data.profile.display_name}`);
  if (data.profile.target_grade_percent !== null) {
    lines.push(`Target grade: ${data.profile.target_grade_percent}%`);
  }
  if (data.profile.next_exam_date) {
    lines.push(`Next exam date: ${data.profile.next_exam_date}`);
  }

  if (data.subjects.length > 0) {
    lines.push("\nSubjects and lessons:");
    for (const subject of data.subjects.slice(0, 15)) {
      const subjLessons = data.lessons.filter((l) => l.subject_id === subject.id);
      const done = subjLessons.filter((l) => l.completed).length;
      lines.push(
        `- ${subject.name} (${done}/${subjLessons.length} lessons completed)` +
          (subjLessons.length > 0
            ? `: ${subjLessons
                .slice(0, 12)
                .map((l) => `${l.title} [${l.stage}${l.completed ? ", done" : ""}]`)
                .join("; ")}`
            : ""),
      );
    }
  }

  const openTasks = data.tasks.filter((t) => t.status !== "completed");
  if (openTasks.length > 0) {
    lines.push("\nOpen tasks:");
    for (const task of openTasks.slice(0, 15)) {
      lines.push(
        `- ${task.title} [${task.priority}${task.due_date ? `, due ${task.due_date}` : ""}]`,
      );
    }
  }

  if (data.notes.length > 0) {
    lines.push("\nRecent saved notes:");
    for (const note of data.notes.slice(0, 8)) {
      lines.push(`- ${note.title || "Note"}: ${note.content.slice(0, 260)}`);
    }
  }

  const completedSessions = data.studySessions.filter((s) => s.status === "completed");
  if (completedSessions.length > 0) {
    const totalMins = Math.round(
      completedSessions.reduce((sum, s) => sum + s.actual_seconds, 0) / 60,
    );
    lines.push(`\nRecorded study sessions: ${completedSessions.length} (${totalMins} total minutes)`);
  }

  const scoredExams = data.examAttempts.filter((a) => a.score_percent !== null);
  if (scoredExams.length > 0) {
    lines.push("\nRecent exam scores:");
    for (const attempt of scoredExams.slice(0, 8)) {
      lines.push(
        `- ${attempt.title} (${attempt.mode}): ${attempt.score_percent}% (${attempt.correct_count}/${attempt.total_questions})`,
      );
    }
  }

  return lines.join("\n").slice(0, 11000);
}
