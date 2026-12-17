import { Link } from "react-router-dom";
import { useModes } from "../hooks/useModes";

export default function Home() {
  const { modes } = useModes();
  return (
    <div>
      <div className="py-8 text-center">
        <p className="text-5xl">🪨 ✋ ✂️ 🔥 🌊 🐉 ?</p>
        <h1 className="mt-4 text-4xl">Beat The Impossible</h1>
        <p className="mt-2 text-gray-600">Rock is on the table. What beats it? And what beats <i>that</i>?</p>
        <p className="mt-1 text-gray-600">An AI judge decides — and it explains itself.</p>
        <Link to="/play/classic" className="btn btn-primary mt-6 px-8 py-2 text-lg">
          Play
        </Link>
        <p className="muted mt-2 text-sm">No account needed.</p>
      </div>

      <h2 className="mb-2">Or try another mode</h2>
      <ul className="space-y-1">
        {modes.map((m) => (
          <li key={m.slug}>
            <Link to={`/play/${m.slug}`}>{m.name}</Link> <span className="text-gray-600">— {m.description}</span>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-sm text-gray-600">
        Made your own twist? <Link to="/community">Community games</Link> let you set a starting thing and a house rule, then challenge others.
      </p>
    </div>
  );
}
