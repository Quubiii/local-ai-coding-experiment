import { cn } from "@/lib/utils";
import { PRIORITY_LABELS, PRIORITY_STYLES, STATUS_DOT_STYLES, STATUS_LABELS, STATUS_STYLES } from "@/lib/utils";
import type { TaskPriority, TaskStatus } from "@/types";
import { Flag } from "lucide-react";

export function StatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        STATUS_STYLES[status],
        className,
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", STATUS_DOT_STYLES[status])} aria-hidden />
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({
  priority,
  className,
}: {
  priority: TaskPriority;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset",
        PRIORITY_STYLES[priority],
        className,
      )}
    >
      <Flag className="h-3 w-3" aria-hidden />
      {PRIORITY_LABELS[priority]}
    </span>
  );
}