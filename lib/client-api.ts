export class ClientApiError extends Error {
  status: number;
  code?: string;
  details?: unknown;
  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message); this.name = "ClientApiError"; this.status = status; this.code = code; this.details = details;
  }
}

export async function apiRequest<T>(url: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
  });
  const body = await response.json().catch(() => ({})) as { data?: T; error?: string; code?: string; details?: unknown };
  if (!response.ok) throw new ClientApiError(body.error || `Request failed (${response.status})`, response.status, body.code, body.details);
  return (body.data ?? body) as T;
}
