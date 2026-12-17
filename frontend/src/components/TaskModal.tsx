import { useEffect, useState, type FormEvent } from "react";
import { CalendarClock, Loader2 } from "lucide-react";
import { Modal } from "./Modal";
import { useCreateTask, useUpdateTask } from "@/hooks/useTasks";
import {
  cn,
  PRIORITY_LABELS,
  STATUS_LABELS,
  toApiDate,
  toDatetimeLocalValue,
} from "@/lib/utils";
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type Task,
  type TaskCreatePayload,
  type TaskPriority,
  type TaskStatus,
} from "@/types";

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  /** Zadanie do edycji; brak = tworzenie nowego. */
  task?: Task;
  /** Domyślny status dla nowego zadania (np. kolumna Kanban, na którą kliknięto „+”). */
  defaultStatus?: TaskStatus;
}

interface TaskFormState {
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  /** Wartość `datetime-local` (czas lokalny) lub pusty string = brak terminu. */
  dueDate: string;
}

function initialState(task?: Task, defaultStatus?: TaskStatus): TaskFormState {
  return {
    title: task?.title ?? "",
    description: task?.description ?? "",
    status: task?.status ?? defaultStatus ?? "pending",
    priority: task?.priority ?? "medium",
    dueDate: task?.due_date ? toDatetimeLocalValue(task.due_date) : "",
  };
}

/** Modal tworzenia / edycji zadania — POST /tasks oraz PATCH /tasks/{id}. */
export function TaskModal({ open, onClose, task, defaultStatus }: TaskModalProps) {
  const [form, setForm] = useState<TaskFormState>(() => initialState(task, defaultStatus));
  const [titleError, setTitleError] = useState<string | null>(null);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();

  // Reset formularza przy każdym otwarciu.
  useEffect(() => {
    if (open) {
      setForm(initialState(task, defaultStatus));
      setTitleError(null);
    }
  }, [open, task, defaultStatus]);

  const isEditing = Boolean(task);
  const isSubmitting = createTask.isPending || updateTask.isPending;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmedTitle = form.title.trim();
    if (!trimmedTitle) {
      setTitleError("Tytuł jest wymagany.");
      return;
    }
    if (trimmedTitle.length > 200) {
      setTitleError("Tytuł może mieć maksymalnie 200 znaków.");
      return;
    }

    const payload: TaskCreatePayload = {
      title: trimmedTitle,
      description: form.description.trim() || null,
      status: form.status,
      priority: form.priority,
      due_date: form.dueDate ? toApiDate(form.dueDate) : null,
    };

    if (task) {
      updateTask.mutate(
        { id: task.id, changes: payload },
        { onSuccess: () => onClose() },
      );
    } else {
      createTask.mutate(payload, { onSuccess: () => onClose() });
    }
  }

  return (
    <Modal
      open={open}
      onClose={isSubmitting ? () => undefined : onClose}
      title={isEditing ? "Edytuj zadanie" : "Nowe zadanie"}
      description={
        isEditing ? `Identyfikator zadania: #${task?.id}` : "Wypełnij dane, aby dodać zadanie."
      }
      size="lg"
    >
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {/* Tytuł */}
        <div>
          <label
            htmlFor="task-title"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Tytuł <span className="text-rose-500">*</span>
          </label>
          <input
            id="task-title"
            type="text"
            autoFocus
            maxLength={200}
            value={form.title}
            onChange={(event) => {
              setForm((f) => ({ ...f, title: event.target.value }));
              if (titleError) setTitleError(null);
            }}
            placeholder="np. Przygotować raport kwartalny"
            aria-invalid={Boolean(titleError)}
            className={cn(
              "input-base",
              titleError && "border-rose-400 focus:border-rose-500 focus:ring-rose-500/25",
            )}
            data-testid="task-title-input"
          />
          {titleError && (
            <p className="mt-1.5 text-xs font-medium text-rose-600 dark:text-rose-400" role="alert">
              {titleError}
            </p>
          )}
        </div>

        {/* Opis */}
        <div>
          <label
            htmlFor="task-description"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Opis
          </label>
          <textarea
            id="task-description"
            rows={4}
            maxLength={2000}
            value={form.description}
            onChange={(event) => setForm((f) => ({ ...f, description: event.target.value }))}
            placeholder="Dodatkowe szczegóły (opcjonalnie)…"
            className="input-base resize-y"
          />
          <p className="mt-1 text-right text-xs text-slate-400">
            {form.description.length}/2000
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {/* Status */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Status
            </span>
            <div className="grid grid-cols-2 gap-1.5" role="group" aria-label="Status zadania">
              {TASK_STATUSES.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, status }))}
                  aria-pressed={form.status === status}
                  className={cn(
                    "rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all duration-150",
                    form.status === status
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                      : "border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800",
                  )}
                >
                  {STATUS_LABELS[status]}
                </button>
              ))}
            </div>
          </div>

          {/* Priorytet */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Priorytet
            </span>
            <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Priorytet zadania">
              {TASK_PRIORITIES.map((priority) => (
                <button
                  key={priority}
                  type="button"
                  onClick={() => setForm((f) => ({ ...f, priority }))}
                  aria-pressed={form.priority === priority}
                  className={cn(
                    "rounded-lg border px-2 py-1.5 text-xs font-medium transition-all duration-150",
                    form.priority === priority
                      ? "border-indigo-500 bg-indigo-50 text-indigo-700 ring-1 ring-indigo-500/30 dark:bg-indigo-500/10 dark:text-indigo-300"
                      : "border-slate-200 text-slate-500 hover:border-slate-300 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800",
                  )}
                >
                  {PRIORITY_LABELS[priority]}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Termin realizacji */}
        <div>
          <label
            htmlFor="task-due-date"
            className="mb-1.5 flex items-center gap-1.5 text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            <CalendarClock className="h-4 w-4 text-slate-400" aria-hidden />
            Termin realizacji
          </label>
          <div className="flex gap-2">
            <input
              id="task-due-date"
              type="datetime-local"
              value={form.dueDate}
              onChange={(event) => setForm((f) => ({ ...f, dueDate: event.target.value }))}
              className="input-base"
            />
            {form.dueDate && (
              <button
                type="button"
                onClick={() => setForm((f) => ({ ...f, dueDate: "" }))}
                className="btn-secondary shrink-0 px-3"
              >
                Wyczyść
              </button>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Godzina w Twojej strefie czasowej — zostanie zapisana w UTC.
          </p>
        </div>

        {/* Akcje */}
        <div className="flex justify-end gap-2.5 border-t border-slate-200/80 pt-4 dark:border-slate-800">
          <button
            type="button"
            className="btn-secondary"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Anuluj
          </button>
          <button type="submit" className="btn-primary" disabled={isSubmitting} data-testid="task-submit">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
                Zapisywanie…
              </>
            ) : isEditing ? (
              "Zapisz zmiany"
            ) : (
              "Utwórz zadanie"
            )}
          </button>
        </div>
      </form>
    </Modal>
  );
}