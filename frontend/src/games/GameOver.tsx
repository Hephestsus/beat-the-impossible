import { Link } from "react-router-dom";
import type { GameSession } from "../api/types";
import { useAuth } from "../auth/AuthContext";

const HEADLINES: Record<string, string[]> = {
  WON: ["You beat the impossible! 🏆", "Unstoppable. 🏆"],
  LOST: ["Game over!", "Defeated!", "Ouch. Game over."],
  FINISHED: ["Game finished.", "That's a wrap."],
};

export default function GameOver({ session, onAgain }: { session: GameSession; onAgain: () => void }) {
  const { user } = useAuth();
  const lines = HEADLINES[session.status] ?? HEADLINES.FINISHED;
  const headline = lines[session.id.charCodeAt(session.id.length - 1) % lines.length];
  return (
    <div className="box my-4 border-black">
      <p className="text-lg font-bold">{headline}</p>
      <p>
        Final score: <b>{session.score}</b> in {session.turnCount} {session.turnCount === 1 ? "turn" : "turns"}.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="btn btn-primary" onClick={onAgain} autoFocus>
          Play again
        </button>
        <Link className="btn" to={`/games/${session.id}`}>
          View this game
        </Link>
        <Link className="btn" to="/modes">
          Other modes
        </Link>
      </div>
      {!user && (
        <p className="muted mt-3 text-sm">
          Playing as a guest. <Link to="/register">Create an account</Link> to save scores and get on the leaderboard.
        </p>
      )}
    </div>
  );
}
