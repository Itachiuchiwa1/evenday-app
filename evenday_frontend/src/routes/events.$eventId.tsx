import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  MapPin,
  Users,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { api, unwrap, ApiError, type EventItem } from "@/lib/api";

export const Route = createFileRoute("/events/$eventId")({
  component: EventDetail,
});

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString("fr-FR", { dateStyle: "full", timeStyle: "short" });
  } catch {
    return iso;
  }
}

function EventDetail() {
  const { eventId } = Route.useParams();
  const router = useRouter();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({ firstName: "", lastName: "", email: "" });
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .getEvent(eventId)
      .then((res) => setEvent(unwrap(res) as EventItem))
      .catch((e) => setError(e.message || "Évènement introuvable."))
      .finally(() => setLoading(false));
  };

  useEffect(load, [eventId]);

  const remaining = event
    ? event.remaining ?? Math.max(0, event.capacity - (event.registrationsCount ?? 0))
    : 0;
  const full = event ? remaining <= 0 : false;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    setFieldErrors({});
    setSuccess(false);
    try {
      await api.register(eventId, form);
      setSuccess(true);
      setForm({ firstName: "", lastName: "", email: "" });
      load();
    } catch (err) {
      if (err instanceof ApiError) {
        setFormError(err.message);
        if (err.errors) setFieldErrors(err.errors);
      } else {
        setFormError("Une erreur est survenue.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-4xl px-4 sm:px-6 py-8">
        <button
          onClick={() => router.history.back()}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Retour
        </button>

        {loading && (
          <div className="flex items-center justify-center py-20 text-muted-foreground">
            <Loader2 className="h-6 w-6 animate-spin mr-2" /> Chargement...
          </div>
        )}

        {error && !loading && (
          <div className="p-6 rounded-xl border border-destructive/40 bg-destructive/10">
            <div className="flex items-center gap-2 text-destructive font-semibold">
              <AlertCircle className="h-5 w-5" /> {error}
            </div>
            <Link to="/" className="text-sm text-primary mt-3 inline-block">← Retour à la liste</Link>
          </div>
        )}

        {event && !loading && (
          <div className="grid lg:grid-cols-5 gap-8">
            <div className="lg:col-span-3 space-y-6">
              <div>
                {full && (
                  <span className="inline-block text-xs font-bold uppercase tracking-wider bg-destructive text-destructive-foreground px-2.5 py-1 rounded mb-3">
                    Complet
                  </span>
                )}
                <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight">
                  {event.title}
                </h1>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                <InfoTile icon={<CalendarDays className="h-4 w-4" />} label="Date" value={formatDate(event.date)} />
                <InfoTile icon={<MapPin className="h-4 w-4" />} label="Lieu" value={event.location} />
                <InfoTile
                  icon={<Users className="h-4 w-4" />}
                  label="Places"
                  value={`${remaining} / ${event.capacity}`}
                  highlight={full}
                />
              </div>

              {event.description && (
                <div className="prose prose-invert max-w-none">
                  <h2 className="font-display text-xl font-semibold mb-2">À propos</h2>
                  <p className="text-muted-foreground whitespace-pre-line leading-relaxed">
                    {event.description}
                  </p>
                </div>
              )}
            </div>

            <aside className="lg:col-span-2">
              <div className="card-event p-6 sticky top-24">
                <h2 className="font-display text-xl font-bold">Inscription</h2>
                <p className="text-sm text-muted-foreground mt-1">
                  {full ? "Cet évènement est complet." : `${remaining} place${remaining > 1 ? "s" : ""} disponible${remaining > 1 ? "s" : ""}.`}
                </p>

                {full ? (
                  <div className="mt-6 p-4 rounded-lg border border-destructive/40 bg-destructive/10 text-sm">
                    Les inscriptions sont fermées pour cet évènement.
                  </div>
                ) : (
                  <form onSubmit={submit} className="mt-6 space-y-4">
                    <Field
                      label="Prénom"
                      value={form.firstName}
                      onChange={(v) => setForm({ ...form, firstName: v })}
                      error={fieldErrors.firstName?.[0]}
                      required
                    />
                    <Field
                      label="Nom"
                      value={form.lastName}
                      onChange={(v) => setForm({ ...form, lastName: v })}
                      error={fieldErrors.lastName?.[0]}
                      required
                    />
                    <Field
                      label="Email"
                      type="email"
                      value={form.email}
                      onChange={(v) => setForm({ ...form, email: v })}
                      error={fieldErrors.email?.[0]}
                      required
                    />

                    {formError && (
                      <div className="flex items-start gap-2 p-3 rounded-md border border-destructive/40 bg-destructive/10 text-sm">
                        <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
                        <span>{formError}</span>
                      </div>
                    )}
                    {success && (
                      <div className="flex items-start gap-2 p-3 rounded-md border border-success/40 bg-success/10 text-sm">
                        <CheckCircle2 className="h-4 w-4 text-success mt-0.5 shrink-0" />
                        <span>Inscription confirmée. À bientôt !</span>
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={submitting}
                      className="btn-primary w-full py-3 rounded-md font-semibold inline-flex items-center justify-center gap-2"
                    >
                      {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                      {submitting ? "Inscription..." : "Je m'inscris"}
                    </button>
                  </form>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

function InfoTile({ icon, label, value, highlight }: { icon: React.ReactNode; label: string; value: string; highlight?: boolean }) {
  return (
    <div className={`p-4 rounded-lg border ${highlight ? "border-destructive/50 bg-destructive/10" : "border-border bg-card"}`}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
        {icon}
        {label}
      </div>
      <p className="mt-1.5 font-semibold text-sm">{value}</p>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  error,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  error?: string;
  required?: boolean;
}) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </label>
      <input
        type={type}
        required={required}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input-field"
      />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
