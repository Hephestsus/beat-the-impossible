import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { ErrorText, Loading, formatDate } from "../components/ui";
import { useModes } from "../hooks/useModes";

interface Entry {
  rank: number;
  username: string;
  score: number;
  sessionId: string;
  achievedAt: string;
}

export default function Leaderboard() {
  const { modes } = useModes();
  const [params, setParams] = useSearchParams();
  const mode = params.get("mode") ?? "classic";
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEntries(null);
    setError(null);
    api
      .get(`/leaderboard`, { params: { mode } })
      .then((r) => setEntries(r.data.entries))
      .catch((e) => setError(errorMessage(e)));
  }, [mode]);

  return (
    <div>
      <h1 className="mb-3">Leaderboard</h1>
      <div className="mb-4 flex flex-wrap gap-x-3 gap-y-1 text-sm">
        {modes.map((m) => (
          <button
            key={m.slug}
            onClick={() => setParams({ mode: m.slug })}
            className={`cursor-pointer ${m.slug === mode ? "font-bold" : "underline underline-offset-2"}`}
          >
            {m.name}
          </button>
        ))}
      </div>
      <ErrorText error={error} />
      {!entries && !error && <Loading />}
      {entries && entries.length === 0 && (
        <p className="muted">
          Nobody here yet. <Link to={`/play/${mode}`}>Be the first!</Link>
        </p>
      )}
      {entries && entries.length > 0 && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-black text-left">
              <th className="w-10 py-1">#</th>
              <th>Player</th>
              <th className="text-right">Best</th>
              <th className="hidden text-right sm:table-cell">When</th>
              <th className="w-16"></th>
            </tr>
          </thead>
          <tbody>
            {entries.map((e) => (
              <tr key={e.sessionId} className="border-b border-gray-200">
                <td className="py-1">{e.rank === 1 ? "🥇" : e.rank === 2 ? "🥈" : e.rank === 3 ? "🥉" : e.rank}</td>
                <td>
                  <Link to={`/u/${e.username}`}>{e.username}</Link>
                </td>
                <td className="text-right font-bold">{e.score}</td>
                <td className="hidden text-right text-gray-500 sm:table-cell">{formatDate(e.achievedAt)}</td>
                <td className="text-right">
                  <Link to={`/games/${e.sessionId}`} className="text-gray-500">
                    view
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
