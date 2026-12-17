import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/api/client";
import { taskKeys, useDeleteTask, useUpdateTask } from "@/hooks/useTasks";
import type { Task, TaskListResponse } from "@/types";

const mocks = vi.hoisted(() => ({
  updateTask: vi.fn(),
  deleteTask: vi.fn(),
  toastSuccess: vi.fn(),
  toastError: vi.fn(),
}));

vi.mock("@/api/tasks", () => ({
  listTasks: vi.fn(),
  getTask: vi.fn(),
  createTask: vi.fn(),
  updateTask: mocks.updateTask,
  deleteTask: mocks.deleteTask,
  checkHealth: vi.fn(),
}));

vi.mock("@/components/Toast", () => ({
  useToast: () => ({
    success: mocks.toastSuccess,
    error: mocks.toastError,
    info: vi.fn(),
  }),
}));

function makeTask(id: number, overrides: Partial<Task> = {}): Task {
  return {
    id,
    title: `Zadanie ${id}`,
    description: null,
    status: "pending",
    priority: "medium",
    due_date: null,
    created_at: "2026-06-01T10:00:00",
    updated_at: "2026-06-01T10:00:00",
    ...overrides,
  };
}

function makeList(items: Task[]): TaskListResponse {
  return { total: items.length, skip: 0, limit: 20, items };
}

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
  return { queryClient, wrapper };
}

const LIST_KEY = taskKeys.list({ sort_by: "created_at", order: "desc", skip: 0, limit: 20 });

beforeEach(() => {
  vi.clearAllMocks();
});

describe("useUpdateTask", () => {
  it("optymistycznie aktualizuje task w cache'ach list", async () => {
    const { queryClient, wrapper } = makeWrapper();
    queryClient.setQueryData(LIST_KEY, makeList([makeTask(1), makeTask(2)]));
    mocks.updateTask.mockResolvedValue(makeTask(1, { status: "done" }));

    const { result } = renderHook(() => useUpdateTask(), { wrapper });
    result.current.mutate({ id: 1, changes: { status: "done" }, silent: true });

    // Cache zaktualizowany zanim dotrze odpowiedź serwera.
    await waitFor(() => {
      const cached = queryClient.getQueryData<TaskListResponse>(LIST_KEY);
      expect(cached?.items.find((t) => t.id === 1)?.status).toBe("done");
    });
  });

  it("po sukcesie wywołuje toast (chyba że silent)", async () => {
    const { wrapper } = makeWrapper();
    mocks.updateTask.mockResolvedValue(makeTask(3, { priority: "low" }));

    const { result } = renderHook(() => useUpdateTask(), { wrapper });
    result.current.mutate({ id: 3, changes: { priority: "low" } });

    await waitFor(() => expect(mocks.toastSuccess).toHaveBeenCalledTimes(1));
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("wycofuje zmiany w cache przy błędzie serwera", async () => {
    const { queryClient, wrapper } = makeWrapper();
    const original = makeList([makeTask(1, { status: "pending" }), makeTask(2)]);
    queryClient.setQueryData(LIST_KEY, original);
    mocks.updateTask.mockRejectedValue(new ApiError(500, "Błąd serwera"));

    const { result } = renderHook(() => useUpdateTask(), { wrapper });
    result.current.mutate({ id: 1, changes: { status: "done" }, silent: true });

    await waitFor(() => {
      const cached = queryClient.getQueryData<TaskListResponse>(LIST_KEY);
      expect(cached?.items.find((t) => t.id === 1)?.status).toBe("pending");
    });
    expect(mocks.toastError).toHaveBeenCalledWith("Błąd serwera");
  });
});

describe("useDeleteTask", () => {
  it("optymistycznie usuwa task z cache'y list", async () => {
    const { queryClient, wrapper } = makeWrapper();
    queryClient.setQueryData(LIST_KEY, makeList([makeTask(1), makeTask(2)]));
    mocks.deleteTask.mockResolvedValue(undefined);

    const { result } = renderHook(() => useDeleteTask(), { wrapper });
    result.current.mutate(1);

    await waitFor(() => {
      const cached = queryClient.getQueryData<TaskListResponse>(LIST_KEY);
      expect(cached?.items.map((t) => t.id)).toEqual([2]);
      expect(cached?.total).toBe(1);
    });
  });

  it("przy błędzie przywraca listę i pokazuje toast", async () => {
    const { queryClient, wrapper } = makeWrapper();
    queryClient.setQueryData(LIST_KEY, makeList([makeTask(1), makeTask(2)]));
    mocks.deleteTask.mockRejectedValue(new ApiError(404, "Nie znaleziono"));

    const { result } = renderHook(() => useDeleteTask(), { wrapper });
    result.current.mutate(1);

    await waitFor(() => {
      const cached = queryClient.getQueryData<TaskListResponse>(LIST_KEY);
      expect(cached?.items).toHaveLength(2);
    });
    expect(mocks.toastError).toHaveBeenCalledWith("Nie znaleziono");
  });
});