import type { AnswerResult, SessionStatus } from "../api/types";

export function Loading({ text = "Loading..." }: { text?: string }) {
  return <p className="muted">{text}</p>;
}

export function ErrorText({ error }: { error?: string | null }) {
  if (!error) return null;
  return <p className="err" role="alert">{error}</p>;
}

const RESULT_LABEL: Record<AnswerResult, string> = {
  WIN: "✔ beats it",
  LOSE: "✘ loses",
  INVALID: "✋ not accepted",
  CRAFT: "⚗ crafted",
  STORY: "📜",
};

const RESULT_COLOR: Record<AnswerResult, string> = {
  WIN: "text-green-700",
  LOSE: "text-red-700",
  INVALID: "text-amber-700",
  CRAFT: "text-gray-700",
  STORY: "text-gray-700",
};

export function ResultLabel({ result }: { result: AnswerResult }) {
  return <span className={`text-sm font-bold ${RESULT_COLOR[result]}`}>{RESULT_LABEL[result]}</span>;
}

export function StatusText({ status }: { status: SessionStatus }) {
  const map: Record<SessionStatus, string> = { ACTIVE: "in progress", LOST: "lost", WON: "won 🏆", FINISHED: "finished" };
  return <span>{map[status]}</span>;
}

export function Hearts({ lives, max = 3 }: { lives: number; max?: number }) {
  return (
    <span title={`${lives} lives left`} aria-label={`${lives} lives left`}>
      {"♥".repeat(Math.max(0, lives))}
      <span className="text-gray-300">{"♥".repeat(Math.max(0, max - lives))}</span>
    </span>
  );
}

export function formatDate(s: string | null) {
  if (!s) return "";
  return new Date(s).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
