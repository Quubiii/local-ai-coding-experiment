import { useState } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Menu } from "lucide-react";
import { Sidebar } from "@/components/Sidebar";
import { DashboardPage } from "@/pages/Dashboard";
import { KanbanBoardPage } from "@/pages/KanbanBoard";
import { TaskListPage } from "@/pages/TaskList";

/** Szkielet aplikacji: panel boczny + obszar treści z routowaniem. */
export default function App() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <BrowserRouter>
      <div className="flex min-h-dvh">
        <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />

        <div className="min-w-0 flex-1">
          {/* Pasek mobile z przyciskiem menu (sidebar na desktopie jest stały) */}
          <div className="sticky top-0 z-20 flex items-center gap-3 border-b border-slate-200/80 bg-white/80 px-4 py-3 backdrop-blur lg:hidden dark:border-slate-800 dark:bg-slate-950/80">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Otwórz nawigację"
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Menu className="h-5 w-5" aria-hidden />
            </button>
            <span className="text-sm font-semibold tracking-tight">TaskFlow</span>
          </div>

          <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            <Routes>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/board" element={<KanbanBoardPage />} />
              <Route path="/list" element={<TaskListPage />} />
              <Route path="*" element={<DashboardPage />} />
            </Routes>
          </main>
        </div>
      </div>
    </BrowserRouter>
  );
}