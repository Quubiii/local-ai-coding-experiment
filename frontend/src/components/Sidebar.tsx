import { NavLink } from "react-router-dom";
import {
  CheckSquare2,
  LayoutDashboard,
  ListTodo,
  Moon,
  SquareKanban,
  Sun,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toggleTheme, useTheme } from "@/lib/theme";
import { useHealth } from "@/hooks/useTasks";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/board", label: "Tablica", icon: SquareKanban, end: false },
  { to: "/list", label: "Lista zadań", icon: ListTodo, end: false },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

/** Panel boczny nawigacji — stały na desktopie, szuflada na mobile. */
export function Sidebar({ mobileOpen, onCloseMobile }: SidebarProps) {
  const theme = useTheme();
  const health = useHealth();

  const apiOnline = health.data?.status === "ok";

  return (
    <>
      {/* Przyćmienie tła na mobile */}
      <div
        className={cn(
          "fixed inset-0 z-30 bg-slate-950/40 backdrop-blur-sm transition-opacity duration-300 lg:hidden",
          mobileOpen ? "opacity-100" : "pointer-events-none opacity-0",
        )}
        onClick={onCloseMobile}
        aria-hidden
      />

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-slate-200/80 bg-white transition-transform duration-300 ease-in-out dark:border-slate-800 dark:bg-slate-900 lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
        aria-label="Nawigacja główna"
      >
        {/* Logo */}
        <div className="flex items-center gap-3 px-5 pt-6 pb-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-md shadow-indigo-500/25">
            <CheckSquare2 className="h-5 w-5 text-white" aria-hidden />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] leading-tight font-bold tracking-tight">TaskFlow</p>
            <p className="text-xs text-slate-400 dark:text-slate-500">Zarządzanie zadaniami</p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Zamknij menu"
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600 lg:hidden dark:hover:bg-slate-800 dark:hover:text-slate-300"
          >
            <X className="h-5 w-5" aria-hidden />
          </button>
        </div>

        {/* Nawigacja */}
        <nav className="flex-1 space-y-1 px-3">
          <p className="px-2 pb-1.5 text-[11px] font-semibold tracking-wider text-slate-400 uppercase dark:text-slate-500">
            Nawigacja
          </p>
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onCloseMobile}
              className={({ isActive }) =>
                cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-all duration-150",
                  isActive
                    ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-500/10 dark:text-indigo-300"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100",
                )
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={cn(
                      "h-[18px] w-[18px] transition-colors",
                      isActive
                        ? "text-indigo-600 dark:text-indigo-400"
                        : "text-slate-400 group-hover:text-slate-600 dark:group-hover:text-slate-300",
                    )}
                    aria-hidden
                  />
                  {label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Stopka: status API + motyw */}
        <div className="space-y-3 border-t border-slate-200/80 px-4 py-4 dark:border-slate-800">
          <div
            className="flex items-center gap-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs dark:bg-slate-800/60"
            title={apiOnline ? "Backend odpowiada" : "Backend nie odpowiada"}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                health.isPending
                  ? "animate-pulse-soft bg-amber-400"
                  : apiOnline
                    ? "bg-emerald-500"
                    : "bg-rose-500",
              )}
              aria-hidden
            />
            <span className="font-medium text-slate-500 dark:text-slate-400">
              {health.isPending
                ? "Łączenie z API…"
                : apiOnline
                  ? "API online"
                  : "API offline"}
            </span>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100"
          >
            {theme === "dark" ? (
              <>
                <Sun className="h-[18px] w-[18px] text-slate-400" aria-hidden />
                Motyw jasny
              </>
            ) : (
              <>
                <Moon className="h-[18px] w-[18px] text-slate-400" aria-hidden />
                Motyw ciemny
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}