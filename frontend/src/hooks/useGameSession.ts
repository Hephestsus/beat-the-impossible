import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "../api/client";
import type { Answer, GameSession } from "../api/types";

interface Saved {
  id: string;
  accessKey: string;
}

const storageKey = (slot: string) => `bti_game_${slot}`;

/**
 * Manages one game session for a "slot" (a mode slug or custom game id).
 * Unfinished games are resumed after a page reload.
 */
export function useGameSession(slot: string) {
  const [session, setSession] = useState<GameSession | null>(null);
  const [accessKey, setAccessKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [last, setLast] = useState<Answer | null>(null);
  const busyRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    setSession(null);
    setLast(null);
    setError(null);
    setLoading(true);
    const raw = localStorage.getItem(storageKey(slot));
    const saved: Saved | null = raw ? JSON.parse(raw) : null;
    if (!saved) {
      setLoading(false);
      return;
    }
    api
      .get<{ session: GameSession }>(`/sessions/${saved.id}`, { headers: { "x-session-key": saved.accessKey } })
      .then((r) => {
        if (cancelled) return;
        if (r.data.session.status === "ACTIVE") {
          setSession(r.data.session);
          setAccessKey(saved.accessKey);
        } else localStorage.removeItem(storageKey(slot));
      })
      .catch(() => localStorage.removeItem(storageKey(slot)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [slot]);

  const start = useCallback(
    async (body: { mode?: string; customGameId?: string; options?: Record<string, unknown> }) => {
      setBusy(true);
      setError(null);
      setLast(null);
      try {
        const r = await api.post<{ session: GameSession; accessKey: string }>("/sessions", body);
        setSession(r.data.session);
        setAccessKey(r.data.accessKey);
        localStorage.setItem(storageKey(slot), JSON.stringify({ id: r.data.session.id, accessKey: r.data.accessKey }));
      } catch (e) {
        setError(errorMessage(e));
      } finally {
        setBusy(false);
      }
    },
    [slot],
  );

  const submit = useCallback(
    async (body: { text?: string; a?: string; b?: string }): Promise<Answer | null> => {
      if (!session || !accessKey || busyRef.current) return null;
      busyRef.current = true;
      setBusy(true);
      setError(null);
      try {
        const r = await api.post<{ answer: Answer; session: Partial<GameSession> }>(`/sessions/${session.id}/answers`, body, {
          headers: { "x-session-key": accessKey },
        });
        const { answer, session: upd } = r.data;
        setSession((s) => (s ? { ...s, ...upd, answers: [...s.answers, answer] } : s));
        setLast(answer);
        if (upd.status && upd.status !== "ACTIVE") localStorage.removeItem(storageKey(slot));
        return answer;
      } catch (e) {
        setError(errorMessage(e));
        return null;
      } finally {
        busyRef.current = false;
        setBusy(false);
      }
    },
    [session, accessKey, slot],
  );

  const end = useCallback(async () => {
    if (!session || !accessKey) return;
    setBusy(true);
    try {
      const r = await api.post(`/sessions/${session.id}/end`, {}, { headers: { "x-session-key": accessKey } });
      setSession((s) => (s ? { ...s, ...r.data.session } : s));
      localStorage.removeItem(storageKey(slot));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }, [session, accessKey, slot]);

  const reset = useCallback(() => {
    localStorage.removeItem(storageKey(slot));
    setSession(null);
    setLast(null);
    setError(null);
  }, [slot]);

  return { session, loading, busy, error, last, start, submit, end, reset };
}
