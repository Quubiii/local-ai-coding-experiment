import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Spinner({ className }: { className?: string }) {
  return (
    <Loader2
      className={cn("h-5 w-5 animate-spin text-indigo-500", className)}
      aria-label="Ładowanie"
      role="status"
    />
  );
}

/** Placeholder podczas ładowania danych (efekt koherencji układu). */
export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("animate-pulse-soft rounded-lg bg-slate-200/80 dark:bg-slate-800", className)}
      aria-hidden
    />
  );
}

export function SkeletonCard() {
  return (
    <div className="card space-y-3 p-4">
      <div className="flex items-center justify-between gap-3">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-3 w-1/3" />
      <Skeleton className="h-3 w-1/2" />
    </div>
  );
}