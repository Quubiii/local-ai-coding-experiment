import type { ReactNode } from "react";
import { AlertTriangle } from "lucide-react";
import { Modal } from "./Modal";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** Dialog potwierdzenia akcji nieodwracalnej (np. usunięcia zadania). */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = "Usuń",
  cancelLabel = "Anuluj",
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={busy ? () => undefined : onCancel} title={title}>
      <div className="flex gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-100 dark:bg-rose-500/15">
          <AlertTriangle className="h-5 w-5 text-rose-600 dark:text-rose-400" aria-hidden />
        </div>
        <div className="min-w-0 pt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
          {message}
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-2.5">
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          {cancelLabel}
        </button>
        <button
          type="button"
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition-all duration-150 hover:bg-rose-500 focus:ring-2 focus:ring-rose-500/40 focus:outline-none active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Usuwanie…" : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}