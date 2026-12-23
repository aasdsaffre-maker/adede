import { buildRealNotifications } from "@/lib/notifications";
import { useStudyData } from "@/lib/study-store";

export interface DashboardItem {
  id: string;
  title: string;
  detail: string;
}

export interface DashboardData {
  daysToNextExam: number | null;
  missionCompletionPercent: number | null;
  tasks: { today: number; completed: number; pending: number } | null;
  nextSession: DashboardItem | null;
  recentActivity: DashboardItem[];
  revisionAlerts: DashboardItem[];
  upcomingExams: DashboardItem[];
  notifications: DashboardItem[];
  activeSession: DashboardItem | null;
  targetGradePercent: number;
  displayName: string;
}

function daysUntil(isoDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${isoDate.slice(0, 10)}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** Command Center data hook backed strictly by saved user data (never fabricated). */
export function useDashboardData(locale: "ar" | "en" = "ar"): DashboardData {
  const data = useStudyData();
  const todayStr = new Date().toISOString().slice(0, 10);

  // Upcoming exams from both scheduled exam templates and profile.next_exam_date
  const scheduledTemplates = data.examTemplates
    .filter((tpl) => tpl.scheduled_date && daysUntil(tpl.scheduled_date) >= 0)
    .sort((a, b) => (a.scheduled_date ?? "").localeCompare(b.scheduled_date ?? ""));

  const upcomingExams: DashboardItem[] = scheduledTemplates.slice(0, 5).map((tpl) => {
    const days = tpl.scheduled_date ? daysUntil(tpl.scheduled_date) : 0;
    return {
      id: tpl.id,
      title: tpl.title,
      detail:
        days === 0
          ? locale === "ar"
            ? "اليوم"
            : "Today"
          : locale === "ar"
            ? `بعد ${days} يوم · ${tpl.scheduled_date}`
            : `In ${days} day(s) · ${tpl.scheduled_date}`,
    };
  });

  if (data.profile.next_exam_date && daysUntil(data.profile.next_exam_date) >= 0) {
    const days = daysUntil(data.profile.next_exam_date);
    upcomingExams.unshift({
      id: "profile-next-exam",
      title: locale === "ar" ? "الاختبار الرئيسي القادم" : "Next scheduled exam",
      detail:
        days === 0
          ? locale === "ar"
            ? "اليوم"
            : "Today"
          : locale === "ar"
            ? `بعد ${days} يوم · ${data.profile.next_exam_date}`
            : `In ${days} day(s) · ${data.profile.next_exam_date}`,
    });
  }

  let daysToNextExam: number | null = null;
  const candidateDates: string[] = [];
  if (data.profile.next_exam_date && daysUntil(data.profile.next_exam_date) >= 0) {
    candidateDates.push(data.profile.next_exam_date);
  }
  for (const tpl of scheduledTemplates) {
    if (tpl.scheduled_date) candidateDates.push(tpl.scheduled_date);
  }
  if (candidateDates.length > 0) {
    candidateDates.sort();
    daysToNextExam = daysUntil(candidateDates[0] ?? todayStr);
  }

  // Mission completion & task counters
  const totalTasks = data.tasks.length;
  const completedTasks = data.tasks.filter((t) => t.status === "completed").length;
  const pendingTasks = totalTasks - completedTasks;
  const dueTodayTasks = data.tasks.filter(
    (t) => t.due_date === todayStr && t.status !== "completed",
  ).length;

  const missionCompletionPercent =
    totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : null;

  const tasksSummary =
    totalTasks > 0
      ? {
          today: dueTodayTasks,
          completed: completedTasks,
          pending: pendingTasks,
        }
      : null;

  // Active & next session
  const subjectNameById = new Map(data.subjects.map((s) => [s.id, s.name]));
  const running = data.studySessions.find((s) => s.status === "active");
  const activeSession: DashboardItem | null = running
    ? {
        id: running.id,
        title:
          (running.subject_id && subjectNameById.get(running.subject_id)) ||
          (locale === "ar" ? "جلسة تركيز نشطة" : "Active focus session"),
        detail: `${Math.round(running.planned_seconds / 60)} ${locale === "ar" ? "دقيقة" : "min"}`,
      }
    : null;

  const nextTask = data.tasks
    .filter((t) => t.status !== "completed")
    .sort((a, b) => (a.due_date ?? "9999").localeCompare(b.due_date ?? "9999"))[0];
  const nextSession: DashboardItem | null = activeSession
    ? activeSession
    : nextTask
      ? {
          id: nextTask.id,
          title: nextTask.title,
          detail: nextTask.due_date
            ? locale === "ar"
              ? `الاستحقاق: ${nextTask.due_date}`
              : `Due: ${nextTask.due_date}`
            : locale === "ar"
              ? "مهمة جاهزة للبدء"
              : "Ready to start",
        }
      : null;

  // Recent activity strictly from completed sessions, tasks, and exams
  const activityPool: Array<DashboardItem & { sortAt: string }> = [];
  for (const s of data.studySessions) {
    if (s.status !== "completed") continue;
    const mins = Math.max(1, Math.round(s.actual_seconds / 60));
    const subjectLabel = (s.subject_id && subjectNameById.get(s.subject_id)) || "";
    activityPool.push({
      id: `sess-${s.id}`,
      title: subjectLabel
        ? locale === "ar"
          ? `جلسة دراسة: ${subjectLabel}`
          : `Study session: ${subjectLabel}`
        : locale === "ar"
          ? "جلسة تركيز مكتملة"
          : "Completed focus session",
      detail: `${mins} ${locale === "ar" ? "دقيقة" : "min"} · ${(s.ended_at ?? s.started_at).slice(0, 10)}`,
      sortAt: s.ended_at ?? s.started_at,
    });
  }
  for (const t of data.tasks) {
    if (t.status !== "completed" || !t.completed_at) continue;
    activityPool.push({
      id: `task-${t.id}`,
      title: t.title,
      detail: locale === "ar" ? `مهمة منجزة · ${t.completed_at.slice(0, 10)}` : `Completed task · ${t.completed_at.slice(0, 10)}`,
      sortAt: t.completed_at,
    });
  }
  for (const ex of data.examAttempts) {
    if (!ex.completed_at) continue;
    activityPool.push({
      id: `exam-${ex.id}`,
      title: ex.title,
      detail:
        ex.score_percent !== null
          ? `${ex.score_percent}% · ${ex.completed_at.slice(0, 10)}`
          : ex.completed_at.slice(0, 10),
      sortAt: ex.completed_at,
    });
  }
  activityPool.sort((a, b) => b.sortAt.localeCompare(a.sortAt));
  const recentActivity = activityPool.slice(0, 5).map(({ id, title, detail }) => ({ id, title, detail }));

  // Revision alerts from incomplete lessons in revision stage or low-score exams
  const revisionAlerts: DashboardItem[] = [];
  for (const lesson of data.lessons) {
    if (!lesson.completed && lesson.stage === "revision") {
      revisionAlerts.push({
        id: `rev-lesson-${lesson.id}`,
        title: lesson.title,
        detail:
          subjectNameById.get(lesson.subject_id) ??
          (locale === "ar" ? "مراجعة مطلوبة" : "Needs revision"),
      });
    }
  }
  for (const ex of data.examAttempts) {
    const target = data.profile.target_grade_percent ?? 93;
    if (ex.score_percent !== null && ex.score_percent < target) {
      revisionAlerts.push({
        id: `rev-exam-${ex.id}`,
        title: ex.title,
        detail:
          locale === "ar"
            ? `نتيجة ${ex.score_percent}٪ أقل من الهدف (${target}٪)`
            : `Score ${ex.score_percent}% below target (${target}%)`,
      });
    }
  }

  const notifications = buildRealNotifications(data, locale).map((n) => ({
    id: n.id,
    title: n.title,
    detail: n.detail,
  }));

  return {
    daysToNextExam,
    missionCompletionPercent,
    tasks: tasksSummary,
    nextSession,
    recentActivity,
    revisionAlerts: revisionAlerts.slice(0, 5),
    upcomingExams: upcomingExams.slice(0, 5),
    notifications: notifications.slice(0, 5),
    activeSession,
    targetGradePercent: data.profile.target_grade_percent ?? 93,
    displayName: data.profile.display_name,
  };
}
