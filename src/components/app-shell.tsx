import {routes} from '@/routes';
import { NavLink, Outlet, useLocation } from "react-router-dom";
import { motion } from "motion/react";
import { Toaster } from "@/components/ui/sonner";

// Minimal app shell — provides only the layout frame: it owns the single
// `min-h-screen`, mounts the <Toaster/>, and plays a subtle entrance on each
// route. It deliberately ships NO navigation chrome. Decide per app what fits:
//   • a top navbar  → add a sticky <header> above <main> with <Link>s,
//   • a sidebar     → replace <main> with `SidebarInset`; never render both,
//   • or nothing    → single-screen / focused apps often need no nav at all.
// When you add nav, map over `routes` from `@/routes` so route + nav stay in sync.
// Pages fill <main flex-1> with `h-full`; never add `min-h-screen` inside a page.
export function AppShell() {
  const { pathname } = useLocation();
  return (
    <div className="flex min-h-screen flex-col">
      <a className="sr-only focus:not-sr-only" href="#schedule">Skip to content</a>
      <header className="flex flex-wrap items-center gap-3 bg-slate-900 px-5 py-4 text-white sm:px-9"><span className="grid size-8 grid-cols-2 gap-1 rounded-md bg-white/10 p-1.5" aria-hidden="true"><i className="rounded-sm bg-white"/><i className="rounded-sm bg-white/50"/><i className="col-span-2 rounded-sm bg-white"/></span><span className="font-semibold tracking-tight">Staffing Planner</span><span className="border-l border-white/30 pl-3 text-sm text-slate-200">Installation planning</span><nav aria-label="App pages" className="ml-auto flex flex-wrap gap-3 text-sm">{routes.filter(r=>r.label).map(r=><NavLink end key={r.path} to={r.path} className={({isActive})=>isActive?'font-semibold underline underline-offset-4':''}>{r.label}</NavLink>)}</nav></header>
      <main id="schedule" tabIndex={-1} className="flex min-w-0 flex-1 flex-col bg-muted/50">
        {/* key on pathname → each route re-mounts and replays the entrance.
            Entrance-only (no AnimatePresence/exit): an exit animation around
            <Outlet/> would animate the NEXT route's content, not the leaving one. */}
        <motion.div
          key={pathname}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15, ease: "easeOut" }}
          className="flex-1"
        >
          <Outlet />
        </motion.div>
      </main>
      <Toaster />
    </div>
  );
}

export default AppShell;
