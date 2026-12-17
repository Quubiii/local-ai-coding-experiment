import type { Task, TaskPriority, TaskStatus } from "@/types";

/** Łączy klasy nazw (bez zależności zewnętrznych). */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(" ");
}

/**
 * Parsuje datę z API. Backend zwraca "naive UTC" (np. "2026-12-31T23:59:00"),
 * więc bez suffixu strefy doklejamy "Z", żeby browser nie traktował daty jako lokalnej.
 */
export function parseApiDate(iso: string): Date {
  const hasTimezone = /(Z|[+-]\d{2}:?\d{2})$/.test(iso);
  return new Date(hasTimezone ? iso : `${iso}Z`);
}

/** Data w formacie lokalnym, np. "31 gru 2026". */
export function formatDate(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parseApiDate(iso));
}

/** Data i godzina w formacie lokalnym, np. "31 gru 2026, godz. 23:59". */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("pl-PL", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(parseApiDate(iso));
}

/**
 * Zamiana daty z API na wartość `datetime-local` (czas lokalny),
 * np. "2026-12-31T23:59".
 */
export function toDatetimeLocalValue(iso: string): string {
  const date = parseApiDate(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours(),
  )}:${pad(date.getMinutes())}`;
}

/** Data do wysłania w API (UTC z suffiksem Z; backend normalizuje do naive UTC). */
export function toApiDate(localDatetimeValue: string): string {
  return new Date(localDatetimeValue).toISOString();
}

const ACTIVE_STATUSES: TaskStatus[] = ["pending", "in_progress"];

/** Zadanie aktywne (nie zakończone/anulowane) z terminem w przeszłości. */
export function isOverdue(task: Pick<Task, "due_date" | "status">, now: Date = new Date()): boolean {
  if (!task.due_date || !ACTIVE_STATUSES.includes(task.status)) return false;
  return parseApiDate(task.due_date).getTime() < now.getTime();
}

/** Czy termin minął w ciągu najbliższych 48 h (dla podświetlenia "wkrótce"). */
export function isDueSoon(task: Pick<Task, "due_date" | "status">, now: Date = new Date()): boolean {
  if (!task.due_date || !ACTIVE_STATUSES.includes(task.status)) return false;
  const due = parseApiDate(task.due_date).getTime();
  return due >= now.getTime() && due <= now.getTime() + 48 * 60 * 60 * 1000;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  pending: "Do zrobienia",
  in_progress: "W trakcie",
  done: "Zakończone",
  cancelled: "Anulowane",
};

export const STATUS_STYLES: Record<TaskStatus, string> = {
  pending:
    "bg-slate-100 text-slate-700 ring-slate-500/20 dark:bg-slate-800 dark:text-slate-300 dark:ring-slate-400/20",
  in_progress:
    "bg-blue-50 text-blue-700 ring-blue-600/20 dark:bg-blue-500/10 dark:text-blue-300 dark:ring-blue-400/20",
  done: "bg-emerald-50 text-emerald-700 ring-emerald-600/20 dark:bg-emerald-500/10 dark:text-emerald-300 dark:ring-emerald-400/20",
  cancelled:
    "bg-zinc-100 text-zinc-500 ring-zinc-500/20 dark:bg-zinc-800 dark:text-zinc-400 dark:ring-zinc-400/20",
};

export const STATUS_DOT_STYLES: Record<TaskStatus, string> = {
  pending: "bg-slate-400",
  in_progress: "bg-blue-500",
  done: "bg-emerald-500",
  cancelled: "bg-zinc-400",
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: "Niski",
  medium: "Średni",
  high: "Wysoki",
};

export const PRIORITY_STYLES: Record<TaskPriority, string> = {
  low: "bg-sky-50 text-sky-700 ring-sky-600/20 dark:bg-sky-500/10 dark:text-sky-300 dark:ring-sky-400/20",
  medium:
    "bg-amber-50 text-amber-700 ring-amber-600/20 dark:bg-amber-500/10 dark:text-amber-300 dark:ring-amber-400/20",
  high: "bg-rose-50 text-rose-700 ring-rose-600/20 dark:bg-rose-500/10 dark:text-rose-300 dark:ring-rose-400/20",
};

/** Kolor kolumny Kanban (pasek u góry). */
export const STATUS_COLUMN_ACCENT: Record<TaskStatus, string> = {
  pending: "bg-slate-400",
  in_progress: "bg-blue-500",
  done: "bg-emerald-500",
  cancelled: "bg-zinc-400",
};