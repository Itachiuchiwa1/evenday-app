// Client API pour l'application Laravel.
// Configurez VITE_API_URL dans .env (ex: VITE_API_URL=http://localhost:8000/api)
const BASE_URL =
  (import.meta as any).env?.VITE_API_URL?.replace(/\/$/, "") ||
  "http://localhost:8000/api";

export type EventItem = {
  id: string | number;
  title: string;
  description?: string;
  date: string;
  location: string;
  capacity: number;
  registrationsCount?: number;
  remaining?: number;
  createdAt?: string;
};

export type Registration = {
  id: string | number;
  eventId: string | number;
  firstName: string;
  lastName: string;
  email: string;
  registeredAt: string;
};

export class ApiError extends Error {
  status: number;
  code?: string;
  errors?: Record<string, string[]>;
  constructor(status: number, message: string, code?: string, errors?: any) {
    super(message);
    this.status = status;
    this.code = code;
    this.errors = errors;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) {
    throw new ApiError(
      res.status,
      data?.message || `Erreur ${res.status}`,
      data?.error,
      data?.errors,
    );
  }
  return data as T;
}

export const api = {
  listEvents: (params?: { search?: string; date?: string }) => {
    const q = new URLSearchParams();
    if (params?.search) q.set("search", params.search);
    if (params?.date) q.set("date", params.date);
    const qs = q.toString();
    return request<EventItem[] | { data: EventItem[] }>(`/events${qs ? `?${qs}` : ""}`);
  },
  getEvent: (id: string) => request<EventItem | { data: EventItem }>(`/events/${id}`),
  createEvent: (body: Omit<EventItem, "id" | "createdAt">) =>
    request<EventItem>(`/events`, { method: "POST", body: JSON.stringify(body) }),
  register: (eventId: string, body: { firstName: string; lastName: string; email: string }) =>
    request<Registration>(`/events/${eventId}/register`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
  listRegistrations: (eventId: string) =>
    request<Registration[] | { data: Registration[] }>(`/events/${eventId}/registrations`),
};

export function unwrap<T>(payload: T | { data: T }): T {
  return (payload as any)?.data ?? (payload as T);
}
