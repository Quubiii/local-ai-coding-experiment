import { useState } from "react";
import {
  ArrowDownAZ,
  ArrowUpAZ,
  ChevronLeft,
  ChevronRight,
  ListTodo,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { ErrorState, EmptyState } from "@/components/States";
import { SkeletonCard } from "@/components/Feedback";
import { PriorityBadge, StatusBadge } from "@/components/Badges";
import { DueDateChip } from "@/components/TaskCard";
import { TaskModal } from "@/components/TaskModal";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useTasks, useUpdateTask, useDeleteTask } from "@/hooks/useTasks";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import { cn, formatDateTime, PRIORITY_LABELS, STATUS_LABELS } from "@/lib/utils";
import { TASK_PRIORITIES, TASK_STATUSES } from "@/types";
import type { SortBy, SortOrder, Task, TaskFilters, TaskPriority, TaskStatus } from "@/types";

const PAGE_SIZES = [10, 20, 50, 100];

/** Odmiana "zadanie" wg polskich zasad liczebników. */
function taskCountLabel(count: number): string {
  if (count === 1) return "1 zadanie";
  const last = count % 10;
  const lastTwo = count % 100;
  if (last >= 2 && last <= 4 && !(lastTwo >= 12 && lastTwo <= 14)) {
    return `${count} zadania`;
  }
  return `${count} zadań`;
}

const SORT_OPTIONS: Array<{ value: SortBy; label: string }> = [
  { value: "created_at", label: "Data utworzenia" },
  { value: "updated_at", label: "Data aktualizacji" },
  { value: "due_date", label: "Termin realizacji" },
  { value: "priority", label: "Priorytet" },
  { value: "title", label: "Tytuł" },
];

interface ModalState {
  open: boolean;
  task?: Task;
}

/** Lista zadań — tabella z filtrami, sortowaniem, paginacją i akcjami. */
export function TaskListPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<TaskStatus | "">("");
  const [priority, setPriority] = useState<TaskPriority | "">("");
  const [sortBy, setSortBy] = useState<SortBy>("created_at");
  const [order, setOrder] = useState<SortOrder>("desc");
  const [skip, setSkip] = useState(0);
  const [limit, setLimit] = useState(20);
  const [modal, setModal] = useState<ModalState>({ open: false });
  const [toDelete, setToDelete] = useState<Task | null>(null);
  const [menuTaskId, setMenuTaskId] = useState<number | null>(null);

  const debouncedSearch = useDebouncedValue(search, 300);
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const filters: TaskFilters = {
    title_contains: debouncedSearch || undefined,
    status: status || undefined,
    priority: priority || undefined,
    sort_by: sortBy,
    order,
    skip,
    limit,
  };

  const list = useTasks(filters);
  const total = list.data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const currentPage = Math.floor(skip / limit) + 1;
  const isFiltering = Boolean(debouncedSearch || status || priority);

  // Przy zmianie kryteriów wracamy na pierwszą stronę.
  function resetPage() {
    setSkip(0);
  }

  function handleLimitChange(next: number) {
    setLimit(next);
    resetPage();
  }

  function changeStatus(task: Task, next: TaskStatus) {
    setMenuTaskId(null);
    if (task.status === next) return;
    updateTask.mutate({ id: task.id, changes: { status: next } });
  }

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3 animate-slide-up">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Lista zadań</h1>
          <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
            {list.isPending ? "Ładowanie…" : taskCountLabel(total)}
          </p>
        </div>
        <button type="button" onClick={() => setModal({ open: true })} className="btn-primary">
          <Plus className="h-4 w-4" aria-hidden />
          Nowe zadanie
        </button>
      </header>

      {/* Pasek filtrów */}
      <div className="card flex flex-wrap items-center gap-2.5 p-3 animate-slide-up">
        <div className="relative min-w-52 flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden
          />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetPage();
            }}
            placeholder="Szukaj po tytule…"
            aria-label="Szukaj zadań po tytule"
            className="input-base pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as TaskStatus | "");
            resetPage();
          }}
          aria-label="Filtruj po statusie"
          className="input-base w-auto"
        >
          <option value="">Status: wszystkie</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(event) => {
            setPriority(event.target.value as TaskPriority | "");
            resetPage();
          }}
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
        <select
          value={sortBy}
          onChange={(event) => {
            setSortBy(event.target.value as SortBy);
            resetPage();
          }}
          aria-label="Sortuj według"
          className="input-base w-auto"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setOrder((current) => (current === "asc" ? "desc" : "asc"));
            resetPage();
          }}
          aria-label={order === "asc" ? "Kierunek rosnący, zmień na malejący" : "Kierunek malejący, zmień na rosnący"}
          title={order === "asc" ? "Rosnąco" : "Malejąco"}
          className="btn-secondary px-2.5"
        >
          {order === "asc" ? (
            <ArrowUpAZ className="h-4 w-4" aria-hidden />
          ) : (
            <ArrowDownAZ className="h-4 w-4" aria-hidden />
          )}
        </button>
      </div>

      {/* Wyniki */}
      {list.isPending ? (
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      ) : list.isError ? (
        <ErrorState message={list.error.message} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState
          icon={<ListTodo className="h-6 w-6" aria-hidden />}
          title={isFiltering ? "Brak wyników" : "Lista jest pusta"}
          description={
            isFiltering
              ? "Żadne zadania nie pasują do wybranych filtrów."
              : "Utwórz pierwsze zadanie, aby zobaczyć je na liście."
          }
          action={
            isFiltering ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                  setPriority("");
                  resetPage();
                }}
              >
                Wyczyść filtry
              </button>
            ) : (
              <button type="button" className="btn-primary" onClick={() => setModal({ open: true })}>
                <Plus className="h-4 w-4" aria-hidden />
                Nowe zadanie
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="card overflow-x-auto animate-slide-up">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200/80 text-xs font-semibold tracking-wide text-slate-400 uppercase dark:border-slate-800 dark:text-slate-500">
                  <th scope="col" className="px-4 py-3">Tytuł</th>
                  <th scope="col" className="px-4 py-3">Status</th>
                  <th scope="col" className="px-4 py-3">Priorytet</th>
                  <th scope="col" className="px-4 py-3">Termin</th>
                  <th scope="col" className="px-4 py-3">Utworzono</th>
                  <th scope="col" className="px-4 py-3 text-right">Akcje</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {list.data.items.map((task) => (
                  <tr
                    key={task.id}
                    className="group transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="max-w-72 px-4 py-3">
                      <p
                        className={cn(
                          "truncate font-medium text-slate-800 dark:text-slate-100",
                          (task.status === "done" || task.status === "cancelled") &&
                            "text-slate-400 line-through decoration-slate-400 dark:text-slate-500",
                        )}
                        title={task.title}
                      >
                        {task.title}
                      </p>
                      {task.description && (
                        <p className="mt-0.5 truncate text-xs text-slate-400 dark:text-slate-500">
                          {task.description}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {/* Kliknięcie w status otwiera szybką zmianę statusu */}
                      <div className="relative inline-block">
                        <button
                          type="button"
                          onClick={() => setMenuTaskId(menuTaskId === task.id ? null : task.id)}
                          aria-haspopup="menu"
                          aria-expanded={menuTaskId === task.id}
                          aria-label={`Zmień status zadania ${task.title}`}
                          className="rounded-full transition-transform hover:scale-[1.03] focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                        >
                          <StatusBadge status={task.status} />
                        </button>
                        {menuTaskId === task.id && (
                          <>
                            <div
                              className="fixed inset-0 z-10"
                              onClick={() => setMenuTaskId(null)}
                              aria-hidden
                            />
                            <ul
                              role="menu"
                              className="absolute left-0 z-20 mt-1.5 w-44 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-xl shadow-slate-900/10 animate-scale-in dark:border-slate-700 dark:bg-slate-800 dark:shadow-black/40"
                            >
                              {TASK_STATUSES.map((s) => (
                                <li key={s}>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => changeStatus(task, s)}
                                    className={cn(
                                      "flex w-full items-center justify-between px-3 py-1.5 text-xs font-medium transition-colors hover:bg-slate-50 dark:hover:bg-slate-700/60",
                                      s === task.status
                                        ? "text-indigo-600 dark:text-indigo-300"
                                        : "text-slate-600 dark:text-slate-300",
                                    )}
                                  >
                                    {STATUS_LABELS[s]}
                                    {s === task.status && <span aria-hidden>✓</span>}
                                  </button>
                                </li>
                              ))}
                            </ul>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <DueDateChip task={task} />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-400 dark:text-slate-500">
                      {formatDateTime(task.created_at)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
                        <button
                          type="button"
                          aria-label={`Edytuj zadanie ${task.title}`}
                          onClick={() => setModal({ open: true, task })}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
                        >
                          <Pencil className="h-4 w-4" aria-hidden />
                        </button>
                        <button
                          type="button"
                          aria-label={`Usuń zadanie ${task.title}`}
                          onClick={() => setToDelete(task)}
                          className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-slate-700 dark:hover:text-rose-300"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginacja */}
          <nav
            className="flex flex-wrap items-center justify-between gap-3 animate-slide-up"
            aria-label="Paginacja listy zadań"
          >
            <div className="flex items-center gap-2 text-sm text-slate-500 dark:text-slate-400">
              <label htmlFor="page-size" className="text-xs font-medium">
                Na stronę:
              </label>
              <select
                id="page-size"
                value={limit}
                onChange={(event) => handleLimitChange(Number(event.target.value))}
                className="input-base w-auto py-1.5 text-sm"
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span className="text-xs tabular-nums">
                {skip + 1}–{Math.min(skip + limit, total)} z {total}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSkip(Math.max(0, skip - limit))}
                disabled={skip === 0 || list.isFetching}
                className="btn-secondary px-3 py-1.5"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden />
                Poprzednia
              </button>
              <span className="text-sm font-medium text-slate-500 tabular-nums dark:text-slate-400">
                {currentPage} / {totalPages}
              </span>
              <button
                type="button"
                onClick={() => setSkip(skip + limit)}
                disabled={skip + limit >= total || list.isFetching}
                className="btn-secondary px-3 py-1.5"
              >
                Następna
                <ChevronRight className="h-4 w-4" aria-hidden />
              </button>
            </div>
          </nav>
        </>
      )}

      <TaskModal
        open={modal.open}
        onClose={() => setModal({ open: false })}
        task={modal.task}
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
        busy={deleteTask.isPending}
        onConfirm={() => {
          if (!toDelete) return;
          deleteTask.mutate(toDelete, { onSuccess: () => setToDelete(null) });
        }}
        onCancel={() => setToDelete(null)}
      />
    </div>
  );
}