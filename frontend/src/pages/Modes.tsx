import { Link } from "react-router-dom";
import { ErrorText, Loading } from "../components/ui";
import { useModes } from "../hooks/useModes";

const EMOJI: Record<string, string> = { classic: "🪨", craft: "⚗️", scale: "📏", battle: "⚔️", chaos: "🌀", rpg: "🗺️" };

export default function Modes() {
  const { modes, loading, error } = useModes();
  if (loading) return <Loading />;
  return (
    <div>
      <h1 className="mb-4">Game Modes</h1>
      <ErrorText error={error} />
      <div className="divide-y divide-gray-300 border-y border-gray-300">
        {modes.map((m) => (
          <div key={m.slug} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
            <div className="flex-1">
              <h2>
                {EMOJI[m.slug]} {m.name}
              </h2>
              <p className="text-sm text-gray-700">{m.description}</p>
              <p className="mt-1 text-sm text-gray-500">{m.rules}</p>
            </div>
            <div className="flex gap-2">
              <Link to={`/play/${m.slug}`} className="btn btn-primary">
                Play
              </Link>
              <Link to={`/leaderboard?mode=${m.slug}`} className="btn">
                Top
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
