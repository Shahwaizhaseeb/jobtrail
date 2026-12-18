/** Typed browser client for the JobTrail API. Every method throws ApiError on failure. */
import type {
  Application,
  CreateApplicationInput,
  ExtractedJob,
  UpdateApplicationInput,
} from "./schemas";

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(res.status, body.error ?? `Request failed (${res.status})`);
  }
  return (res.status === 204 ? undefined : await res.json()) as T;
}

const json = (method: string, body: unknown): RequestInit => ({
  method,
  body: JSON.stringify(body),
});

export interface AuthState {
  owner: boolean;
  authEnabled: boolean;
}

export const api = {
  auth: {
    me: () => request<AuthState>("/api/auth"),
    signIn: (password: string) => request<AuthState>("/api/auth", json("POST", { password })),
    signOut: () => request<AuthState>("/api/auth", { method: "DELETE" }),
  },
  applications: {
    list: () => request<Application[]>("/api/applications"),
    create: (input: CreateApplicationInput) =>
      request<Application>("/api/applications", json("POST", input)),
    update: (id: number, input: UpdateApplicationInput) =>
      request<Application>(`/api/applications/${id}`, json("PATCH", input)),
    remove: (id: number) => request<void>(`/api/applications/${id}`, { method: "DELETE" }),
  },
  resume: {
    get: () => request<{ resume: string }>("/api/profile"),
    save: (resume: string) => request<{ resume: string }>("/api/profile", json("PUT", { resume })),
  },
  ai: {
    analyze: (id: number) => request<Application>("/api/ai/analyze", json("POST", { id })),
    importJob: (input: string) =>
      request<ExtractedJob & { url: string }>("/api/ai/import", json("POST", { input })),
    /** Streams the cover letter, calling onText with the text so far. Resolves with the full letter. */
    async coverLetter(id: number, onText: (soFar: string) => void): Promise<string> {
      const res = await fetch("/api/ai/cover-letter", json("POST", { id }));
      if (!res.ok || !res.body) {
        const body = await res.json().catch(() => ({}));
        throw new ApiError(res.status, body.error ?? "Couldn't draft the letter");
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let letter = "";
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          letter += value;
          onText(letter);
        }
      } catch {
        throw new ApiError(502, "The letter stopped mid-way. Try again.");
      }
      return letter.trim();
    },
  },
};
