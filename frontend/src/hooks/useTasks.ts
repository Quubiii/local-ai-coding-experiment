import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  checkHealth,
  createTask,
  deleteTask,
  getTask,
  listTasks,
  updateTask,
} from "@/api/tasks";
import { ApiError } from "@/api/client";
import { useToast } from "@/components/Toast";
import type {
  Task,
  TaskCreatePayload,
  TaskFilters,
  TaskListResponse,
  TaskUpdatePayload,
} from "@/types";

/** Klucze cache — centralnie, żeby inwalidacja była spójna. */
export const taskKeys = {
  all: ["tasks"] as const,
  lists: () => [...taskKeys.all, "list"] as const,
  list: (filters: TaskFilters) => [...taskKeys.lists(), filters] as const,
  detail: (id: number) => [...taskKeys.all, "detail", id] as const,
};

function errorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return fallback;
}

/** Lista zadań z filtrami/sortowaniem/paginacją. */
export function useTasks(filters: TaskFilters) {
  return useQuery<TaskListResponse, ApiError>({
    queryKey: taskKeys.list(filters),
    queryFn: () => listTasks(filters),
    staleTime: 15_000,
  });
}

/** Pojedyncze zadanie (szczegóły). */
export function useTask(id: number) {
  return useQuery<Task, ApiError>({
    queryKey: taskKeys.detail(id),
    queryFn: () => getTask(id),
  });
}

/** Status backendu (wskaźnik "API online" w panelu bocznym). */
export function useHealth() {
  return useQuery({
    queryKey: ["health"],
    queryFn: checkHealth,
    staleTime: 30_000,
    retry: 1,
  });
}

/**
 * Optymistyczna aktualizacja zadań we wszystkich cache'ach list:
 * podmień elementy o pasującym `id` i zachowaj previous snapshots
 * do wycofania przy błędzie.
 */
function patchTaskInLists(
  queryClient: ReturnType<typeof useQueryClient>,
  taskId: number,
  patch: (task: Task) => Task,
): Array<{ queryKey: readonly unknown[]; previous: TaskListResponse | undefined }> {
  const snapshots: Array<{
    queryKey: readonly unknown[];
    previous: TaskListResponse | undefined;
  }> = [];
  queryClient
    .getQueriesData<TaskListResponse>({ queryKey: taskKeys.lists() })
    .forEach(([queryKey, previous]) => {
      if (!previous) return;
      snapshots.push({ queryKey, previous });
      queryClient.setQueryData<TaskListResponse>(queryKey, {
        ...previous,
        items: previous.items.map((task) => (task.id === taskId ? patch(task) : task)),
      });
    });
  return snapshots;
}

/** Tworzenie zadania (POST /tasks). */
export function useCreateTask() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<Task, ApiError, TaskCreatePayload>({
    mutationFn: createTask,
    onSuccess: (task) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success(`Utworzono zadanie „${task.title}”.`);
    },
    onError: (error) => {
      toast.error(errorMessage(error, "Nie udało się utworzyć zadania."));
    },
  });
}

/** Kontekst optymistycznej mutacji — snapshoty cache'y do wycofania przy błędzie. */
interface OptimisticContext {
  snapshots: Array<{ queryKey: readonly unknown[]; previous: TaskListResponse | undefined }>;
  previousDetail?: Task;
}

/** Zmiana statusu/priorytetu lub edycja (PATCH /tasks/{id}) z optimistic update. */
export function useUpdateTask() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<
    Task,
    ApiError,
    { id: number; changes: TaskUpdatePayload; silent?: boolean },
    OptimisticContext
  >({
    mutationFn: ({ id, changes }) => updateTask(id, changes),
    onMutate: async ({ id, changes }) => {
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const snapshots = patchTaskInLists(queryClient, id, (task) => ({ ...task, ...changes }));
      const previousDetail = queryClient.getQueryData<Task>(taskKeys.detail(id));
      return { snapshots, previousDetail };
    },
    onError: (error, { id }, context) => {
      context?.snapshots.forEach(({ queryKey, previous }) => {
        queryClient.setQueryData(queryKey, previous);
      });
      if (context?.previousDetail) {
        queryClient.setQueryData(taskKeys.detail(id), context.previousDetail);
      }
      toast.error(errorMessage(error, "Nie udało się zaktualizować zadania."));
    },
    onSuccess: (task, { silent }) => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      if (!silent) {
        toast.success(`Zaktualizowano zadanie „${task.title}”.`);
      }
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}

/** Usuwanie zadania (DELETE /tasks/{id}) z optimistic update. */
export function useDeleteTask() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation<
    void,
    ApiError,
    Task | number,
    { snapshots: Array<{ queryKey: readonly unknown[]; previous: TaskListResponse | undefined }> }
  >({
    mutationFn: (target) => deleteTask(typeof target === "number" ? target : target.id),
    onMutate: async (target) => {
      const id = typeof target === "number" ? target : target.id;
      await queryClient.cancelQueries({ queryKey: taskKeys.all });
      const snapshots: OptimisticContext["snapshots"] = [];
      queryClient
        .getQueriesData<TaskListResponse>({ queryKey: taskKeys.lists() })
        .forEach(([queryKey, previous]) => {
          if (!previous) return;
          snapshots.push({ queryKey, previous });
          queryClient.setQueryData<TaskListResponse>(queryKey, {
            ...previous,
            total: Math.max(0, previous.total - 1),
            items: previous.items.filter((task) => task.id !== id),
          });
        });
      return { snapshots };
    },
    onError: (error, _target, context) => {
      context?.snapshots.forEach(({ queryKey, previous }) => {
        queryClient.setQueryData(queryKey, previous);
      });
      toast.error(errorMessage(error, "Nie udało się usunąć zadania."));
    },
    onSuccess: (_data, target) => {
      const title = typeof target === "number" ? `#${target}` : `„${target.title}”`;
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
      toast.success(`Usunięto zadanie ${title}.`);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: taskKeys.all });
    },
  });
}