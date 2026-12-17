/** Typy domenowe odpowiadające schematom API (app/schemas.py). */

export type TaskStatus = "pending" | "in_progress" | "done" | "cancelled";
export type TaskPriority = "low" | "medium" | "high";

export interface Task {
  id: number;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  /** Data w UTC, bez suffixu strefy (np. "2026-12-31T23:59:00"). */
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface TaskListResponse {
  total: number;
  skip: number;
  limit: number;
  items: Task[];
}

export interface TaskCreatePayload {
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  due_date: string | null;
}

export type TaskUpdatePayload = Partial<TaskCreatePayload>;

export type SortBy = "created_at" | "updated_at" | "due_date" | "priority" | "title";
export type SortOrder = "asc" | "desc";

export interface TaskFilters {
  status?: TaskStatus;
  priority?: TaskPriority;
  title_contains?: string;
  due_before?: string;
  due_after?: string;
  sort_by: SortBy;
  order: SortOrder;
  skip: number;
  limit: number;
}

export const TASK_STATUSES: TaskStatus[] = ["pending", "in_progress", "done", "cancelled"];
export const TASK_PRIORITIES: TaskPriority[] = ["low", "medium", "high"];