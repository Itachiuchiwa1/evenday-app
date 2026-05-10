import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Search, Loader2, AlertCircle, CalendarDays } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { EventCard } from "@/components/EventCard";
import { api, unwrap, type EventItem } from "@/lib/api";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "EvenDay — Découvrez et inscrivez-vous aux évènements" },
      { name: "description", content: "Plateforme moderne de gestion d'évènements : recherchez, consultez et inscrivez-vous en quelques secondes." },
    ],
  }),
  component: Index,
});

function Index() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    const t = setTimeout(() => {
      api
        .listEvents(search ? { search } : undefined)
        .then((res) => {
          if (cancelled) return;
          setEvents(unwrap(res) as EventItem[]);
        })
        .catch((e) => {
          if (!cancelled) setError(e.message || "Impossible de charger les évènements.");
        })
        .finally(() => !cancelled && setLoading(false));
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [search]);

  return (
    <div className="min-h-screen">
      <SiteHeader />

      <section className="relative overflow-hidden border-b border-border" style={{ background: "var(--gradient-hero)" }}>
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-16 sm:py-24">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/30 text-primary text-xs font-semibold uppercase tracking-wider">
              <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
              En direct
            </span>
            <h1 className="mt-5 font-display text-4xl sm:text-6xl font-bold leading-[1.05]">
              Vivez les évènements{" "}
              <span className="text-primary">qui comptent</span>.
            </h1>
            <p className="mt-5 text-lg text-muted-foreground max-w-xl">
              Réservez votre place en un clic. Gérez vos inscriptions. Suivez la disponibilité
              en temps réel.
            </p>

            <div className="mt-8 relative max-w-xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher un évènement..."
                className="input-field pl-12 h-12 text-base"
              />
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-display text-2xl font-bold">
            {search ? `Résultats : "${search}"` : "Prochains évènements"}
          </h2>
          {!loading && <span className="text-sm text-muted-foreground">{events.length} résultat{events.length > 1 ? "s" : ""}</span>}
        </div>

        {loading && (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" /> Chargement...
          </div>
        )}

        {error && !loading && (
          <div className="flex items-start gap-3 p-4 rounded-lg border border-destructive/40 bg-destructive/10 text-destructive-foreground">
            <AlertCircle className="h-5 w-5 mt-0.5 text-destructive" />
            <div>
              <p className="font-semibold">Erreur de chargement</p>
              <p className="text-sm text-muted-foreground mt-1">{error}</p>
              <p className="text-xs text-muted-foreground mt-2">
                Vérifiez que votre API Laravel est lancée sur l'URL configurée (VITE_API_URL).
              </p>
            </div>
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="text-center py-20 border border-dashed border-border rounded-xl">
            <CalendarDays className="h-10 w-10 mx-auto text-muted-foreground" />
            <p className="mt-3 text-muted-foreground">Aucun évènement à afficher.</p>
          </div>
        )}

        {!loading && !error && events.length > 0 && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
