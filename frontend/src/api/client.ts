import axios, { AxiosError } from "axios";

const TOKEN_KEY = "bti_token";

export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL ?? "/api", timeout: 45000 });

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/** Turns any API error into a short human message. */
export function errorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === "ECONNABORTED") return "The server took too long. Try again.";
    const data = err.response?.data as { error?: string; details?: Record<string, string[]> } | undefined;
    if (data?.details && typeof data.details === "object") {
      const first = Object.entries(data.details).find(([, v]) => Array.isArray(v) && v.length);
      if (first) return `${first[0]}: ${first[1][0]}`;
    }
    if (data?.error) return data.error;
    if (!err.response) return "Can't reach the server. Is it running?";
  }
  return "Something went wrong.";
}
