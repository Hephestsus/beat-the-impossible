import { useState, type ReactNode } from "react";

export default function GameHeader(props: { title: string; subtitle?: string; rules: string; score: number; extra?: ReactNode; onNew?: () => void; busy?: boolean }) {
  const [showRules, setShowRules] = useState(false);
  return (
    <div className="mb-4">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h1>{props.title}</h1>
        {props.subtitle && <span className="muted text-sm">{props.subtitle}</span>}
        <span className="ml-auto text-sm">
          Score: <b>{props.score}</b>
          {props.extra && <span className="ml-3">{props.extra}</span>}
        </span>
      </div>
      <div className="mt-1 flex gap-3 text-sm">
        <button className="cursor-pointer underline underline-offset-2" onClick={() => setShowRules((v) => !v)}>
          {showRules ? "hide rules" : "how to play"}
        </button>
        {props.onNew && (
          <button className="cursor-pointer text-gray-500 underline underline-offset-2" onClick={props.onNew} disabled={props.busy}>
            restart
          </button>
        )}
      </div>
      {showRules && <p className="mt-2 border-l-2 border-gray-300 pl-2 text-sm text-gray-700">{props.rules}</p>}
    </div>
  );
}
