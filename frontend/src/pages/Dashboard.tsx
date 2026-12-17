import { useMemo } from "react";
import {
  AlertTriangle,
  CalendarClock,
  CheckCircle2,
  CircleDashed,
  ListTodo,
  Loader2,
  PlayCircle,
} from "lucide-react";
import { ErrorState } from "@/components/States";
import { Skeleton } from "@/components/Feedback";
import { PriorityBadge } from "@/components/Badges";
import { DueDateChip } from "@/components/TaskCard";
import { useTasks } from "@/hooks/useTasks";
import { cn, formatDate, isOverdue } from "@/lib/utils";
import type { Task, TaskStatus } from "@/types";

const PAGE_LIMIT = 100;

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  iconClassName: string;
  hint?: string;
}

function StatCard({ label, value, icon, iconClassName, hint }: StatCardProps) {
  return (
    <div className="card flex items-center gap-4 p-4 transition-shadow duration-200 hover:shadow-md hover:shadow-slate-900/5 dark:hover:shadow-black/30">
      <div
        className={cn(
          "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
          iconClassName,
        )}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-2xl leading-tight font-bold tracking-tight tabular-nums">{value}</p>
        <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
          {label}
          {hint && <span className="ml-1 text-slate-400 dark:text-slate-500">· {hint}</span>}
        </p>
      </div>
    </div>
  );
}

function SectionHeader({ title, icon }: { title: string; icon: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 px-1">
      <span className="text-slate-400 dark:text-slate-500">{icon}</span>
      <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">{title}</h2>
    </div>
  );
}

function TaskRow({ task }: { task: Task }) {
  return (
    <li className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <div className="min-w-0 flex-1">
        <p
          className={cn(
            "truncate text-sm font-medium text-slate-800 dark:text-slate-100",
            (task.status === "done" || task.status === "cancelled") &&
              "text-slate-400 line-through dark:text-slate-500",
          )}
        >
          {task.title}
        </p>
        <p className="mt-0.5 text-xs text-slate-400 dark:text-slate-500">
          Utworzono {formatDate(task.created_at)}
        </p>
      </div>
      <PriorityBadge priority={task.priority} className="hidden sm:inline-flex" />
      <DueDateChip task={task} />
    </li>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[76px]" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    </div>
  );
}

export function DashboardPage() {
  // Jedno zapytanie (do 100 zadań) zasila wszystkie statystyki i listy.
  const allTasks = useTasks({
    sort_by: "created_at",
    order: "desc",
    skip: 0,
    limit: PAGE_LIMIT,
  });

  const stats = useMemo(() => {
    const now = new Date();
    const items = allTasks.data?.items ?? [];
    const byStatus = (status: TaskStatus) => items.filter((t) => t.status === status).length;
    return {
      total: allTasks.data?.total ?? 0,
      pending: byStatus("pending"),
      inProgress: byStatus("in_progress"),
      done: byStatus("done"),
      overdue: items.filter((t) => isOverdue(t, now)).length,
      highPriority: items.filter((t) => t.priority === "high").length,
      completion: items.length ? Math.round((byStatus("done") / items.length) * 100) : 0,
    };
  }, [allTasks.data]);

  const upcoming = useMemo(() => {
    const now = new Date();
    const items = allTasks.data?.items ?? [];
    return items
      .filter(
        (t) =>
          t.due_date &&
          (t.status === "pending" || t.status === "in_progress") &&
          !isOverdue(t, now),
      )
      .sort((a, b) => (a.due_date! < b.due_date! ? -1 : 1))
      .slice(0, 5);
  }, [allTasks.data]);

  const recent = useMemo(() => (allTasks.data?.items ?? []).slice(0, 5), [allTasks.data]);

  const todayLabel = new Intl.DateTimeFormat("pl-PL", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  return (
    <div className="space-y-6">
      <header className="animate-slide-up">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-0.5 text-sm text-slate-500 capitalize dark:text-slate-400">{todayLabel}</p>
      </header>

      {allTasks.isPending ? (
        <LoadingSkeleton />
      ) : allTasks.isError ? (
        <ErrorState
          message={allTasks.error.message}
          onRetry={() => void allTasks.refetch()}
        />
      ) : (
        <div className="space-y-6">
          {/* Statystyki */}
          <section aria-label="Statystyki zadań" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4 animate-slide-up">
            <StatCard
              label="Wszystkie zadania"
              value={stats.total}
              icon={<ListTodo className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden />}
              iconClassName="bg-indigo-50 dark:bg-indigo-500/10"
            />
            <StatCard
              label="Do zrobienia"
              value={stats.pending}
              icon={<CircleDashed className="h-5 w-5 text-slate-500 dark:text-slate-400" aria-hidden />}
              iconClassName="bg-slate-100 dark:bg-slate-800"
            />
            <StatCard
              label="W trakcie"
              value={stats.inProgress}
              icon={<PlayCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" aria-hidden />}
              iconClassName="bg-blue-50 dark:bg-blue-500/10"
            />
            <StatCard
              label="Zakończone"
              value={stats.done}
              icon={<CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400" aria-hidden />}
              iconClassName="bg-emerald-50 dark:bg-emerald-500/10"
            />
          </section>

          {/* Pasek postępu + ostrzeżenia */}
          <section className="grid gap-4 lg:grid-cols-3 animate-slide-up" aria-label="Podsumowanie">
            <div className="card p-5 lg:col-span-2">
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                  Postęp realizacji
                </h2>
                <p className="text-2xl font-bold tracking-tight text-indigo-600 tabular-nums dark:text-indigo-400">
                  {stats.completion}%
                </p>
              </div>
              <div
                className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
                role="progressbar"
                aria-valuenow={stats.completion}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Procent zakończonych zadań"
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
                  style={{ width: `${stats.completion}%` }}
                />
              </div>
              <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
                {stats.done} z {stats.total} zadań ukończonych
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              <StatCard
                label="Po terminie"
                value={stats.overdue}
                icon={<AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden />}
                iconClassName="bg-rose-50 dark:bg-rose-500/10"
              />
              <StatCard
                label="Wysoki priorytet"
                value={stats.highPriority}
                icon={<CalendarClock className="h-5 w-5 text-amber-600 dark:text-amber-400" aria-hidden />}
                iconClassName="bg-amber-50 dark:bg-amber-500/10"
              />
            </div>
          </section>

          {/* Listy */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card overflow-hidden animate-slide-up" aria-label="Nadchodzące terminy">
              <div className="border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
                <SectionHeader title="Najbliższe terminy" icon={<CalendarClock className="h-4 w-4" aria-hidden />} />
              </div>
              {upcoming.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                  Brak zaplanowanych terminów.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {upcoming.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </ul>
              )}
            </section>

            <section className="card overflow-hidden animate-slide-up" aria-label="Ostatnio utworzone">
              <div className="border-b border-slate-200/80 px-4 py-3 dark:border-slate-800">
                <SectionHeader title="Ostatnio dodane" icon={<ListTodo className="h-4 w-4" aria-hidden />} />
              </div>
              {allTasks.isFetching && recent.length > 0 && (
                <div className="flex justify-center border-b border-slate-100 py-1 dark:border-slate-800">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-slate-300 dark:text-slate-600" aria-hidden />
                </div>
              )}
              {recent.length === 0 ? (
                <p className="px-4 py-8 text-center text-sm text-slate-400 dark:text-slate-500">
                  Brak zadań — utwórz pierwsze przy pomocy przycisku „Nowe zadanie”.
                </p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                  {recent.map((task) => (
                    <TaskRow key={task.id} task={task} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}