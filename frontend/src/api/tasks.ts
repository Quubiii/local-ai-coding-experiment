import { apiClient, buildQuery } from "./client";
import type {
  Task,
  TaskCreatePayload,
  TaskFilters,
  TaskListResponse,
  TaskUpdatePayload,
} from "@/types";

/** GET /tasks — lista z filtrowaniem, sortowaniem i paginacją. */
export async function listTasks(filters: TaskFilters): Promise<TaskListResponse> {
  const query = buildQuery({
    status: filters.status,
    priority: filters.priority,
    title_contains: filters.title_contains,
    due_before: filters.due_before,
    due_after: filters.due_after,
    sort_by: filters.sort_by,
    order: filters.order,
    skip: filters.skip,
    limit: filters.limit,
  });
  return apiClient.get<TaskListResponse>(`/tasks${query}`);
}

/** GET /tasks/{id} */
export async function getTask(id: number): Promise<Task> {
  return apiClient.get<Task>(`/tasks/${id}`);
}

/** POST /tasks */
export async function createTask(payload: TaskCreatePayload): Promise<Task> {
  return apiClient.post<Task>("/tasks", payload);
}

/** PATCH /tasks/{id} — częściowa aktualizacja. */
export async function updateTask(id: number, payload: TaskUpdatePayload): Promise<Task> {
  return apiClient.patch<Task>(`/tasks/${id}`, payload);
}

/** DELETE /tasks/{id} */
export async function deleteTask(id: number): Promise<void> {
  return apiClient.delete<void>(`/tasks/${id}`);
}

/** GET /health — status aplikacji. */
export async function checkHealth(): Promise<{ status: string }> {
  return apiClient.get<{ status: string }>("/health");
}