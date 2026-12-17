import { useMemo, useState, type DragEvent } from "react";
import { Plus, Search, SearchX } from "lucide-react";
import { ErrorState } from "@/components/States";
import { SkeletonCard } from "@/components/Feedback";
import { TaskCard } from "@/components/TaskCard";
import { TaskModal } from "@/components/TaskModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useTasks, useUpdateTask, useDeleteTask } from "@/hooks/useTasks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn, PRIORITY_LABELS, STATUS_COLUMN_ACCENT, STATUS_LABELS } from "@/lib/utils";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/types";
import type { Task, TaskPriority, TaskStatus } from "@/types";

const PAGE_LIMIT = 100;

/** Tablica Kanban — cztery kolumny po statusie, drag & drop zmienia status (PATCH). */
export function KanbanBoardPage() {
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");
  const [modal, setModal] = useState<{ open: boolean; task?: Task; defaultStatus?: TaskStatus }>({
    open: false,
  });
  const [toDelete, setToDelete] = useState<Task | null>(null);
  const [draggingId, setDraggingId] = useState<number | null>(null);
  const [dropColumn, setDropColumn] = useState<TaskStatus | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const updateTask = useUpdateTask();
  const deleteTaskMutation = useDeleteTask();

  const board = useTasks({
    title_contains: debouncedSearch || undefined,
    priority: priority || undefined,
    status: statusFilter || undefined,
    sort_by: "updated_at",
    order: "desc",
    skip: 0,
    limit: PAGE_LIMIT,
  });

  const columns = useMemo(() => {
    const items = board.data?.items ?? [];
    const byStatus = new Map<TaskStatus, Task[]>();
    TASK_STATUSES.forEach((status) => byStatus.set(status, []));
    items.forEach((task) => {
      const column = byStatus.get(task.status);
      column?.push(task);
    });
    return byStatus;
  }, [board.data]);

  function handleDragStart(event: DragEvent<HTMLElement>, task: Task) {
    event.dataTransfer.setData("text/plain", String(task.id));
    event.dataTransfer.effectAllowed = "move";
    setDraggingId(task.id);
  }

  function handleDrop(event: DragEvent<HTMLElement>, status: TaskStatus) {
    event.preventDefault();
    setDropColumn(null);
    setDraggingId(null);
    const raw = event.dataTransfer.getData("text/plain");
    const id = Number(raw);
    if (!Number.isFinite(id) || id <= 0) return;
    const task = board.data?.items.find((t) => t.id === id);
    if (!task || task.status === status) return;
    updateTask.mutate({ id, changes: { status } });
  }

  const isFiltering = Boolean(debouncedSearch || priority || statusFilter);
  const totalCount = board.data?.items.length ?? 0;

  return (
    <div className="flex h-full flex-col space-y-5">
      <header className="animate-slide-up">
        <h1 className="text-2xl font-bold tracking-tight">Tablica</h1>
        <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
          Przeciągnij kartę między kolumnami, aby zmienić status.
        </p>
      </header>

      {/* Pasek narzędzi */}
      <div className="flex flex-wrap items-center gap-2.5 animate-slide-up">
        <div className="relative min-w-52 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Szukaj po tytule…"
            aria-label="Szukaj zadań po tytule"
            className="input-base pl-9"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value as TaskStatus | "")}
          aria-label="Filtruj po statusie"
          className="input-base w-auto"
        >
          <option value="">Status: wszystkie</option>
          {TASK_STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(event) => setPriority(event.target.value as TaskPriority | "")}
          aria-label="Filtruj po priorytecie"
          className="input-base w-auto"
        >
          <option value="">Priorytet: wszystkie</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {PRIORITY_LABELS[p]}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setModal({ open: true })}
          className="btn-primary"
        >
          <Plus className="h-4 w-4" aria-hidden />
          Nowe zadanie
        </button>
      </div>

      {/* Kolumny */}
      {board.isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : board.isError ? (
        <ErrorState message={board.error.message} onRetry={() => void board.refetch()} />
      ) : (
        <div
          className={cn(
            "grid flex-1 gap-4 md:grid-cols-2 xl:grid-cols-4",
            "items-start",
          )}
        >
          {TASK_STATUSES.map((status) => {
            const tasks = columns.get(status) ?? [];
            const isDropTarget = dropColumn === status;
            return (
              <section
                key={status}
                aria-label={`Kolumna: ${STATUS_LABELS[status]}`}
                onDragOver={(event) => {
                  event.preventDefault();
                  event.dataTransfer.dropEffect = "move";
                  setDropColumn(status);
                }}
                onDragLeave={(event) => {
                  if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                    setDropColumn((current) => (current === status ? null : current));
                  }
                }}
                onDrop={(event) => handleDrop(event, status)}
                className={cn(
                  "flex min-h-40 flex-col rounded-xl border bg-slate-50/70 transition-colors duration-150 dark:bg-slate-900/40",
                  isDropTarget
                    ? "border-indigo-400 bg-indigo-50/60 dark:border-indigo-500/60 dark:bg-indigo-500/5"
                    : "border-slate-200/80 dark:border-slate-800",
                )}
              >
                <div className="relative overflow-hidden rounded-t-xl px-4 pt-3.5 pb-2.5">
                  <span
                    className={cn(
                      "absolute inset-x-0 top-0 h-0.5",
                      STATUS_COLUMN_ACCENT[status],
                    )}
                    aria-hidden
                  />
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200">
                      {STATUS_LABELS[status]}
                      <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-semibold text-slate-500 tabular-nums dark:bg-slate-800 dark:text-slate-400">
                        {tasks.length}
                      </span>
                    </h2>
                    <button
                      type="button"
                      onClick={() => setModal({ open: true, defaultStatus: status })}
                      aria-label={`Dodaj zadanie do kolumny ${STATUS_LABELS[status]}`}
                      className="rounded-md p-1 text-slate-400 transition-colors hover:bg-white hover:text-indigo-600 dark:hover:bg-slate-800 dark:hover:text-indigo-300"
                    >
                      <Plus className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col gap-2.5 px-3 pt-1 pb-3">
                  {tasks.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-xs text-slate-400 dark:border-slate-800 dark:text-slate-500">
                      {isFiltering ? "Brak zadań dla filtrów." : "Przeciągnij tu zadanie."}
                    </p>
                  ) : (
                    tasks.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        draggable
                        dragging={draggingId === task.id}
                        onDragStart={handleDragStart}
                        onDragEnd={() => {
                          setDraggingId(null);
                          setDropColumn(null);
                        }}
                        onEdit={(t) => setModal({ open: true, task: t })}
                        onDelete={(t) => setToDelete(t)}
                      />
                    ))
                  )}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {board.isSuccess && totalCount === 0 && isFiltering && (
        <div className="flex flex-col items-center gap-2 py-6 text-center animate-fade-in">
          <SearchX className="h-8 w-8 text-slate-300 dark:text-slate-600" aria-hidden />
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Żadne zadania nie pasują do kryteriów wyszukiwania.
          </p>
          <button
            type="button"
            className="btn-secondary mt-1"
            onClick={() => {
              setSearch("");
              setPriority("");
              setStatusFilter("");
            }}
          >
            Wyczyść filtry
          </button>
        </div>
      )}

      <TaskModal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        task={modal.task}
        defaultStatus={modal.defaultStatus}
      />

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Usunąć zadanie?"
        message={
          <>
            Zadanie <strong className="text-slate-800 dark:text-slate-100">„{toDelete?.title}”</strong>{" "}
            zostanie trwale usunięte. Tej operacji nie można cofnąć.
          </>
        }
        busy={deleteTaskMutation.isPending}
        onConfirm={() => {
          if (!toDelete) return;
          deleteTaskMutation.mutate(toDelete, { onSuccess: () => setToDelete(null) });
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}