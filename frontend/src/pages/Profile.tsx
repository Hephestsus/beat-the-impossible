import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import type { HistoryItem, Profile as ProfileT } from "../api/types";
import { ErrorText, Loading, StatusText, formatDate } from "../components/ui";

export default function Profile() {
  const { username } = useParams();
  const [profile, setProfile] = useState<ProfileT | null>(null);
  const [history, setHistory] = useState<{ items: HistoryItem[]; page: number; totalPages: number } | null>(null);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [bio, setBio] = useState("");

  useEffect(() => {
    setProfile(null);
    setPage(1);
    api
      .get(`/users/${username}`)
      .then((r) => {
        setProfile(r.data.user);
        setBio(r.data.user.bio);
      })
      .catch((e) => setError(errorMessage(e)));
  }, [username]);

  useEffect(() => {
    api
      .get(`/users/${username}/history`, { params: { page } })
      .then((r) => setHistory(r.data))
      .catch(() => setHistory({ items: [], page: 1, totalPages: 1 }));
  }, [username, page]);

  const saveBio = async () => {
    try {
      const r = await api.patch("/users/me", { bio });
      setProfile((p) => (p ? { ...p, bio: r.data.user.bio } : p));
      setEditing(false);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (error && !profile) return <ErrorText error={error} />;
  if (!profile) return <Loading />;
  const st = profile.statistics;

  return (
    <div>
      <h1>{profile.username}</h1>
      <p className="text-sm text-gray-500">playing since {new Date(profile.createdAt).toLocaleDateString()}</p>
      {editing ? (
        <div className="mt-2 flex max-w-md gap-2">
          <input className="input" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} placeholder="A few words about you" />
          <button className="btn btn-sm" onClick={saveBio}>
            Save
          </button>
        </div>
      ) : (
        <p className="mt-2">
          {profile.bio || <span className="muted">No bio yet.</span>}{" "}
          {profile.isMe && (
            <button className="cursor-pointer text-sm text-gray-500 underline" onClick={() => setEditing(true)}>
              edit
            </button>
          )}
        </p>
      )}
      <ErrorText error={error} />

      <p className="mt-4 text-sm">
        Games: <b>{st?.gamesPlayed ?? 0}</b> · Won: <b>{st?.gamesWon ?? 0}</b> · Best score: <b>{st?.bestScore ?? 0}</b> · Total points: <b>{st?.totalScore ?? 0}</b> · Answers: <b>{st?.totalAnswers ?? 0}</b>
      </p>

      <h2 className="mt-5 mb-1">By mode</h2>
      <table className="text-sm">
        <tbody>
          {profile.perMode.map((m) => (
            <tr key={m.slug}>
              <td className="pr-4">{m.name}</td>
              <td className="pr-4 text-gray-600">{m.games} games</td>
              <td>best {m.best}</td>
            </tr>
          ))}
        </tbody>
      </table>

      {profile.customGames.length > 0 && (
        <>
          <h2 className="mt-5 mb-1">Created games</h2>
          <ul className="text-sm">
            {profile.customGames.map((g) => (
              <li key={g.id}>
                <Link to={`/community/${g.id}`}>{g.title}</Link> <span className="text-gray-500">♥ {g.likesCount} · {g.playsCount} plays</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <h2 className="mt-5 mb-1">Game history</h2>
      {!history && <Loading />}
      {history && history.items.length === 0 && (
        <p className="muted text-sm">
          No finished games yet. {profile.isMe && <Link to="/play">Play one!</Link>}
        </p>
      )}
      {history && history.items.length > 0 && (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-black text-left">
                <th className="py-1">Mode</th>
                <th>Result</th>
                <th className="text-right">Score</th>
                <th className="hidden sm:table-cell">Reached</th>
                <th className="hidden text-right sm:table-cell">Date</th>
              </tr>
            </thead>
            <tbody>
              {history.items.map((h) => (
                <tr key={h.id} className="border-b border-gray-200">
                  <td className="py-1">
                    <Link to={`/games/${h.id}`}>{h.customGame ? h.customGame.title : h.mode.name}</Link>
                  </td>
                  <td>
                    <StatusText status={h.status} />
                  </td>
                  <td className="text-right font-bold">{h.score}</td>
                  <td className="hidden max-w-40 truncate text-gray-600 sm:table-cell">{h.currentItem}</td>
                  <td className="hidden text-right text-gray-500 sm:table-cell">{formatDate(h.startedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {history.totalPages > 1 && (
            <div className="mt-2 flex gap-2 text-sm">
              <button className="btn btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                ← newer
              </button>
              <span>
                {page} / {history.totalPages}
              </span>
              <button className="btn btn-sm" disabled={page >= history.totalPages} onClick={() => setPage(page + 1)}>
                older →
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
