import { Link, NavLink } from "react-router-dom";
import {
  BarChart3,
  Bot,
  ClipboardCheck,
  Compass,
  Home,
  LayoutDashboard,
  LogOut,
  MessageSquare,
  Play,
  Settings,
  Users,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { to: "/app", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/app/agents", label: "Agents", icon: Bot },
  { to: "/app/personas", label: "Personas", icon: Users },
  { to: "/app/simulation", label: "Simulation", icon: Play },
  { to: "/app/conversations", label: "Conversations", icon: MessageSquare },
  { to: "/app/evaluation", label: "Evaluation", icon: ClipboardCheck },
  { to: "/app/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/app/settings", label: "Settings", icon: Settings },
];

export default function Sidebar({ open, onClose, sourceMode, user, onLogout, onOpenGuide }) {
  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="Close navigation overlay"
          onClick={onClose}
          className="fixed inset-0 z-30 bg-slate-900/25 lg:hidden"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-hairline bg-sidebar transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-hairline px-5">
          <Link
            to="/app"
            className="font-display text-base font-bold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            SDialog Studio
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-md p-1.5 text-ink-muted hover:bg-white lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors ${
                  isActive
                    ? "bg-white text-accent border border-hairline shadow-card"
                    : "text-ink-muted hover:bg-white/70 hover:text-ink border border-transparent"
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{label}</span>
            </NavLink>
          ))}

          {onOpenGuide ? (
            <div className="pt-3 mt-3 border-t border-hairline">
              <button
                type="button"
                onClick={() => {
                  onOpenGuide();
                  onClose();
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-accent hover:bg-white/80 whitespace-nowrap transition-colors"
              >
                <Compass className="h-4 w-4 shrink-0" />
                <span>Getting started guide</span>
              </button>
            </div>
          ) : null}
        </nav>

        <div className="space-y-3 border-t border-hairline px-4 py-4 text-xs">
          {user ? (
            <div className="px-1">
              <div className="truncate font-semibold text-ink">{user.displayName}</div>
              <div className="truncate text-ink-subtle">
                {user.accountType === "demo" ? "Demo Account (sample data)" : user.email}
              </div>
              <div className="mt-1 text-ink-subtle">
                {sourceMode === "sdialog" ? "Live SDialog connected" : "Using sample demo data"}
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-2 pt-1">
            <Link
              to="/"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-medium text-ink-muted hover:bg-white hover:text-ink"
            >
              <Home className="h-3.5 w-3.5" />
              Homepage
            </Link>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 font-medium text-ink-muted hover:bg-white hover:text-red-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
