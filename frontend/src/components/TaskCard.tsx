import { CalendarClock, GripVertical, Pencil, Trash2 } from "lucide-react";
import { PriorityBadge } from "./Badges";
import { cn, formatDate, isDueSoon, isOverdue } from "@/lib/utils";
import type { Task } from "@/types";

interface TaskCardProps {
  task: Task;
  /** Karta przenoszona (Kanban) — obsługa HTML5 drag and drop. */
  draggable?: boolean;
  onDragStart?: (event: React.DragEvent<HTMLElement>, task: Task) => void;
  onDragEnd?: () => void;
  dragging?: boolean;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
}

export function DueDateChip({ task, className }: { task: Task; className?: string }) {
  if (!task.due_date) return null;
  const overdue = isOverdue(task);
  const soon = isDueSoon(task);
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
        overdue
          ? "bg-rose-50 text-rose-700 dark:bg-rose-500/10 dark:text-rose-300"
          : soon
            ? "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300"
            : "text-slate-500 dark:text-slate-400",
        className,
      )}
      title={overdue ? "Termin minął" : "Termin realizacji"}
    >
      <CalendarClock className="h-3.5 w-3.5" aria-hidden />
      {formatDate(task.due_date)}
      {overdue && <span className="sr-only"> (termin minął)</span>}
    </span>
  );
}

/** Karta zadania — używana na tablicy Kanban i liście. */
export function TaskCard({
  task,
  draggable = false,
  onDragStart,
  onDragEnd,
  dragging = false,
  onEdit,
  onDelete,
}: TaskCardProps) {
  const overdue = isOverdue(task);

  return (
    <article
      draggable={draggable}
      onDragStart={draggable && onDragStart ? (event) => onDragStart(event, task) : undefined}
      onDragEnd={draggable ? onDragEnd : undefined}
      data-task-id={task.id}
      aria-label={`Zadanie: ${task.title}`}
      className={cn(
        "group card relative p-3.5 transition-all duration-200",
        draggable && "cursor-grab hover:-translate-y-0.5 hover:shadow-md hover:shadow-slate-900/5 active:cursor-grabbing dark:hover:shadow-black/30",
        dragging && "rotate-2 opacity-40",
        task.status === "done" && "opacity-75",
        task.status === "cancelled" && "opacity-60",
      )}
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 h-0.5 rounded-t-xl",
          overdue ? "bg-rose-500" : "bg-transparent",
        )}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <h3
          className={cn(
            "min-w-0 text-sm leading-snug font-semibold text-slate-800 dark:text-slate-100",
            task.status === "done" || task.status === "cancelled" ? "line-through decoration-slate-400" : "",
          )}
        >
          {task.title}
        </h3>
        {draggable && (
          <GripVertical
            className="h-4 w-4 shrink-0 text-slate-300 opacity-0 transition-opacity group-hover:opacity-100 dark:text-slate-600"
            aria-hidden
          />
        )}
      </div>

      {task.description && (
        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {task.description}
        </p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        <PriorityBadge priority={task.priority} />
        <DueDateChip task={task} />
      </div>

      {(onEdit || onDelete) && (
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
          {onEdit && (
            <button
              type="button"
              aria-label={`Edytuj zadanie ${task.title}`}
              onClick={() => onEdit(task)}
              className="rounded-md bg-white/90 p-1.5 text-slate-500 shadow-xs backdrop-blur transition-colors hover:bg-indigo-50 hover:text-indigo-600 dark:bg-slate-800/90 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-indigo-300"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              aria-label={`Usuń zadanie ${task.title}`}
              onClick={() => onDelete(task)}
              className="rounded-md bg-white/90 p-1.5 text-slate-500 shadow-xs backdrop-blur transition-colors hover:bg-rose-50 hover:text-rose-600 dark:bg-slate-800/90 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden />
            </button>
          )}
        </div>
      )}
    </article>
  );
}