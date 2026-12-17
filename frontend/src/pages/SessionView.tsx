import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import type { GameSession } from "../api/types";
import { ErrorText, Loading, ResultLabel, StatusText, formatDate } from "../components/ui";

export default function SessionView() {
  const { id } = useParams();
  const [session, setSession] = useState<GameSession | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .get(`/sessions/${id}`)
      .then((r) => setSession(r.data.session))
      .catch((e) => setError(errorMessage(e)));
  }, [id]);

  if (error) return <ErrorText error={error} />;
  if (!session) return <Loading />;
  const playAgain = session.customGame ? `/play/custom/${session.customGame.id}` : `/play/${session.mode.slug}`;

  return (
    <div>
      <h1>{session.customGame ? session.customGame.title : session.mode.name}</h1>
      <p className="text-sm text-gray-600">
        {session.user ? <Link to={`/u/${session.user.username}`}>{session.user.username}</Link> : "guest"} · <StatusText status={session.status} /> · score{" "}
        <b>{session.score}</b> · {formatDate(session.startedAt)}
      </p>
      <p className="mt-2 text-sm">
        Started with <b>{session.startItem}</b>
        {session.state.personality && <> · judge: {session.state.personality}</>}
      </p>

      <ol className="mt-4 space-y-2">
        {session.answers.map((a) => (
          <li key={a.turn} className="border-b border-gray-200 pb-2 text-sm">
            <span className="mr-2 text-gray-400">{a.turn}.</span>
            {a.result === "STORY" ? (
              <>
                {a.turn > 0 && <span className="text-gray-500">&gt; {a.input} — </span>}
                {a.emoji} {a.explanation}
              </>
            ) : a.result === "CRAFT" ? (
              <>
                {a.input} = {a.emoji} <b>{String(a.data?.result ?? "")}</b> <span className="text-gray-600">— {a.explanation}</span>
              </>
            ) : (
              <>
                <b>{a.input}</b> {a.emoji} vs {a.previous} — <ResultLabel result={a.result} />
                <br />
                <span className="text-gray-600">{a.explanation}</span>
                {a.data?.counter && (
                  <span className="block">
                    AI answered: {a.data.counter.emoji} {a.data.counter.name}
                  </span>
                )}
              </>
            )}
          </li>
        ))}
      </ol>
      <Link to={playAgain} className="btn btn-primary mt-4">
        Play this mode
      </Link>
    </div>
  );
}
