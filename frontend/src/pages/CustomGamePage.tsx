import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import type { CustomGame } from "../api/types";
import LikeButton from "../components/LikeButton";
import { ErrorText, Loading, formatDate } from "../components/ui";

interface Top {
  sessionId: string;
  score: number;
  username: string;
  endedAt: string;
}

export default function CustomGamePage() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState<{ game: CustomGame; topScores: Top[] } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get(`/custom-games/${id}`)
      .then((r) => setData(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  const remove = async () => {
    if (!confirm("Delete this game for everyone?")) return;
    try {
      await api.delete(`/custom-games/${id}`);
      nav("/community");
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  if (error) return <ErrorText error={error} />;
  if (!data) return <Loading />;
  const g = data.game;

  return (
    <div>
      <p className="mb-2 text-sm">
        <Link to="/community">← community</Link>
      </p>
      <h1>{g.title}</h1>
      <p className="text-sm text-gray-500">
        by <Link to={`/u/${g.author.username}`}>{g.author.username}</Link> · {formatDate(g.createdAt)} · {g.playsCount} {g.playsCount === 1 ? "play" : "plays"}
        {!g.isPublic && " · private"}
      </p>
      {g.description && <p className="mt-2">{g.description}</p>}
      <div className="box mt-3 text-sm">
        <p>
          Start: <b>{g.startItem}</b>
        </p>
        <p>House rule: {g.rule ? <b>{g.rule}</b> : <span className="muted">none (classic rules)</span>}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <Link to={`/play/custom/${g.id}`} className="btn btn-primary">
          Play
        </Link>
        <LikeButton id={g.id} liked={g.likedByMe} count={g.likesCount} />
        {g.isMine && (
          <button className="btn ml-auto text-red-700" onClick={remove}>
            Delete
          </button>
        )}
      </div>

      <h2 className="mt-6 mb-1">Top scores</h2>
      {data.topScores.length === 0 ? (
        <p className="muted text-sm">No finished games yet.</p>
      ) : (
        <ol className="list-inside list-decimal text-sm">
          {data.topScores.map((t) => (
            <li key={t.sessionId}>
              <b>{t.score}</b> — {t.username === "guest" ? "guest" : <Link to={`/u/${t.username}`}>{t.username}</Link>}{" "}
              <Link to={`/games/${t.sessionId}`} className="text-gray-500">
                view
              </Link>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
