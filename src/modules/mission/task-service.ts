import {
  createTaskItem,
  deleteTaskItem,
  getStudySnapshot,
  restoreTaskItem,
  updateTaskItem,
} from "@/lib/study-store";
import type { TaskRow } from "@/lib/supabase";

export function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

export const STATUS_ORDER = ["not_started", "in_progress", "completed"] as const;
export type TaskStatus = (typeof STATUS_ORDER)[number];

export const PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof PRIORITIES)[number];

export const STAGES = [
  "understanding",
  "memorization",
  "practice",
  "self_test",
  "revision",
] as const;
export type Stage = (typeof STAGES)[number];

export async function listTasks(): Promise<TaskRow[]> {
  return getStudySnapshot().tasks;
}

export async function createTask(input: {
  title: string;
  detail?: string;
  priority: TaskPriority;
  due_date: string | null;
  subject_id: string | null;
}): Promise<TaskRow> {
  return createTaskItem(input);
}

export async function updateTask(id: string, patch: Partial<TaskRow>): Promise<void> {
  await updateTaskItem(id, patch);
}

export async function deleteTask(id: string): Promise<TaskRow | null> {
  return deleteTaskItem(id);
}

export async function restoreTask(task: TaskRow): Promise<void> {
  await restoreTaskItem(task);
}
