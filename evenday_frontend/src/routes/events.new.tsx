import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Loader2, AlertCircle, ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/SiteHeader";
import { api, ApiError } from "@/lib/api";

export const Route = createFileRoute("/events/new")({
  component: NewEvent,
});

function NewEvent() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title: "",
    description: "",
    date: "",
    location: "",
    capacity: 50,
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setFieldErrors({});

    const errs: Record<string, string[]> = {};
    if (!form.title.trim()) errs.title = ["Le titre est requis."];
    if (form.title.length > 100) errs.title = ["100 caractères maximum."];
    if (!form.date) errs.date = ["La date est requise."];
    if (!form.location.trim()) errs.location = ["Le lieu est requis."];
    if (!form.capacity || form.capacity <= 0) errs.capacity = ["Doit être > 0."];
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await api.createEvent({
        ...form,
        date: new Date(form.date).toISOString(),
        capacity: Number(form.capacity),
      });
      navigate({ to: "/" });
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
        if (err.errors) setFieldErrors(err.errors);
      } else {
        setError("Une erreur est survenue.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-8">
        <button
          onClick={() => navigate({ to: "/" })}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-6"
        >
          <ArrowLeft className="h-4 w-4" /> Retour
        </button>

        <h1 className="font-display text-3xl sm:text-4xl font-bold">Nouvel évènement</h1>
        <p className="text-muted-foreground mt-2">Renseignez les informations ci-dessous.</p>

        <form onSubmit={submit} className="mt-8 space-y-5 card-event p-6">
          <Field label="Titre *" value={form.title} onChange={(v) => setForm({ ...form, title: v })} error={fieldErrors.title?.[0]} maxLength={100} />
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
              Description
            </label>
            <textarea
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={4}
              className="input-field resize-y"
            />
          </div>
          <Field label="Date *" type="datetime-local" value={form.date} onChange={(v) => setForm({ ...form, date: v })} error={fieldErrors.date?.[0]} />
          <Field label="Lieu *" value={form.location} onChange={(v) => setForm({ ...form, location: v })} error={fieldErrors.location?.[0]} />
          <Field
            label="Capacité *"
            type="number"
            value={String(form.capacity)}
            onChange={(v) => setForm({ ...form, capacity: Number(v) })}
            error={fieldErrors.capacity?.[0]}
          />

          {error && (
            <div className="flex items-start gap-2 p-3 rounded-md border border-destructive/40 bg-destructive/10 text-sm">
              <AlertCircle className="h-4 w-4 text-destructive mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="btn-primary w-full py-3 rounded-md font-semibold inline-flex items-center justify-center gap-2"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? "Création..." : "Créer l'évènement"}
          </button>
        </form>
      </div>
    </div>
  );
}

function Field({
  label, value, onChange, type = "text", error, maxLength,
}: { label: string; value: string; onChange: (v: string) => void; type?: string; error?: string; maxLength?: number }) {
  return (
    <div>
      <label className="block text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
        {label}
      </label>
      <input type={type} value={value} maxLength={maxLength} onChange={(e) => onChange(e.target.value)} className="input-field" />
      {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
    </div>
  );
}
