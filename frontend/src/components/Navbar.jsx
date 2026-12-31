import { Menu } from "lucide-react";
import { Link } from "react-router-dom";

export default function Navbar({ title, breadcrumb, onOpenSidebar, action, user }) {
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-hairline bg-surface/95 px-5 backdrop-blur-sm lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
          className="rounded-lg p-2 text-ink-muted hover:bg-sidebar lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <Link to="/app" className="hidden text-ink-subtle hover:text-ink sm:inline whitespace-nowrap shrink-0">
            Workspace
          </Link>
          <span className="hidden text-ink-subtle sm:inline" aria-hidden="true">/</span>
          <span className="truncate font-display text-base font-semibold text-ink whitespace-nowrap">
            {breadcrumb || title}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-4 shrink-0">
        {user ? (
          <span className="hidden text-xs font-medium text-ink-subtle md:inline whitespace-nowrap">
            {user.accountType === "demo" ? "Demo Account" : user.displayName}
          </span>
        ) : null}
        {action || null}
      </div>
    </header>
  );
}
