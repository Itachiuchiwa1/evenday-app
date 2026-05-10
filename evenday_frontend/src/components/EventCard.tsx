import { Link } from "@tanstack/react-router";
import { CalendarDays, MapPin, Users } from "lucide-react";
import type { EventItem } from "@/lib/api";

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("fr-FR", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  } catch {
    return iso;
  }
}

export function EventCard({ event }: { event: EventItem }) {
  const remaining =
    event.remaining ??
    Math.max(0, event.capacity - (event.registrationsCount ?? 0));
  const full = remaining <= 0;

  return (
    <Link
      to="/events/$eventId"
      params={{ eventId: String(event.id) }}
      className="card-event block p-5 group relative overflow-hidden"
    >
      <div className="absolute -right-12 -top-12 h-32 w-32 rounded-full opacity-20 blur-2xl group-hover:opacity-40 transition-opacity" style={{ background: "var(--gradient-primary)" }} />
      <div className="flex items-start justify-between gap-3 relative">
        <h3 className="font-display text-lg font-semibold leading-tight line-clamp-2">
          {event.title}
        </h3>
        {full ? (
          <span className="shrink-0 text-xs font-bold uppercase tracking-wider bg-destructive text-destructive-foreground px-2 py-1 rounded">
            Complet
          </span>
        ) : (
          <span className="shrink-0 text-xs font-semibold bg-primary/15 text-primary px-2 py-1 rounded border border-primary/30">
            {remaining} place{remaining > 1 ? "s" : ""}
          </span>
        )}
      </div>
      <div className="mt-4 space-y-2 text-sm text-muted-foreground relative">
        <div className="flex items-center gap-2">
          <CalendarDays className="h-4 w-4 text-primary" />
          <span>{formatDate(event.date)}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-primary" />
          <span className="truncate">{event.location}</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-primary" />
          <span>Capacité : {event.capacity}</span>
        </div>
      </div>
    </Link>
  );
}
