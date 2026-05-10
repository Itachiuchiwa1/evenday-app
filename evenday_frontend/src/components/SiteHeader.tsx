import { Link, useRouterState } from "@tanstack/react-router";
import { CalendarDays, Plus } from "lucide-react";

export function SiteHeader() {
  const path = useRouterState({ select: (s) => s.location.pathname });
  return (
    <header className="sticky top-0 z-40 backdrop-blur-md bg-background/70 border-b border-border">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 group">
          <div className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ background: "var(--gradient-primary)", boxShadow: "var(--shadow-red)" }}>
            <CalendarDays className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight">
            Even<span className="text-primary">Day</span>
          </span>
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            to="/"
            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${path === "/" ? "text-primary" : "text-muted-foreground hover:text-foreground"}`}
          >
            Évènements
          </Link>
          <Link
            to="/events/new"
            className="btn-primary inline-flex items-center gap-1.5 px-3 sm:px-4 py-2 rounded-md text-sm font-semibold"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">Créer</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
