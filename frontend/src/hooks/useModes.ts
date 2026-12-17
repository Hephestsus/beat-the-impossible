import { useEffect, useState } from "react";
import { api, errorMessage } from "../api/client";
import type { GameMode, Personality } from "../api/types";

let cache: { modes: GameMode[]; personalities: Personality[] } | null = null;

export function useModes() {
  const [data, setData] = useState(cache);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (cache) return;
    api
      .get("/modes")
      .then((r) => {
        cache = r.data;
        setData(r.data);
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);
  return { modes: data?.modes ?? [], personalities: data?.personalities ?? [], loading: !data && !error, error };
}
