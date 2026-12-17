import { useEffect, useRef, useState, type FormEvent } from "react";
import type { Answer, CustomGame } from "../api/types";
import { ErrorText, Hearts, Loading, ResultLabel } from "../components/ui";
import { useGameSession } from "../hooks/useGameSession";
import { useModes } from "../hooks/useModes";
import GameHeader from "./GameHeader";
import GameOver from "./GameOver";
import { formatSize } from "./format";

type ChainMode = "classic" | "scale" | "battle" | "chaos";

const THINKING: Record<ChainMode, string> = {
  classic: "The judge is thinking...",
  scale: "Measuring...",
  battle: "The fight is on...",
  chaos: "The judge is plotting...",
};

const PLACEHOLDER: Record<ChainMode, string> = {
  classic: "e.g. paper",
  scale: "something bigger...",
  battle: "a fictional character...",
  chaos: "your answer...",
};

export default function ChainGame({ mode, custom }: { mode: ChainMode; custom?: CustomGame }) {
  const slot = custom ? `custom_${custom.id}` : mode;
  const g = useGameSession(slot);
  const { modes, personalities } = useModes();
  const [text, setText] = useState("");
  const [personality, setPersonality] = useState("professor");
  const inputRef = useRef<HTMLInputElement>(null);
  const autoStarted = useRef(false);
  const info = modes.find((m) => m.slug === mode);
  const needsSetup = mode === "chaos";

  const startNew = () => g.start(custom ? { customGameId: custom.id } : { mode, options: mode === "chaos" ? { personality } : undefined });

  // Most modes start straight away; AI Chaos first asks for a judge.
  useEffect(() => {
    if (!g.loading && !g.session && !needsSetup && !autoStarted.current) {
      autoStarted.current = true;
      startNew();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.loading, g.session]);

  useEffect(() => {
    if (!g.busy) inputRef.current?.focus();
  }, [g.busy, g.session?.id]);

  if (g.loading) return <Loading />;

  if (!g.session) {
    if (!needsSetup) return g.error ? <ErrorText error={g.error} /> : <Loading text="Starting a new game..." />;
    return (
      <div>
        <h1>AI Chaos</h1>
        <p className="mt-1 text-sm text-gray-700">{info?.rules}</p>
        <h2 className="mt-4 mb-2">Choose your judge</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {personalities.map((p) => (
            <label key={p.id} className={`box flex cursor-pointer gap-2 ${personality === p.id ? "border-black" : ""}`}>
              <input type="radio" name="judge" checked={personality === p.id} onChange={() => setPersonality(p.id)} />
              <span>
                <b>
                  {p.emoji} {p.name}
                </b>
                <br />
                <span className="text-sm text-gray-600">{p.style.split(".")[0]}.</span>
              </span>
            </label>
          ))}
        </div>
        <button className="btn btn-primary mt-4" onClick={startNew} disabled={g.busy}>
          {g.busy ? "Starting..." : "Start duel"}
        </button>
        <ErrorText error={g.error} />
      </div>
    );
  }

  const s = g.session;
  const over = s.status !== "ACTIVE";
  const history = s.answers;
  const lastWin = [...history].reverse().find((a) => a.result === "WIN");
  const judge = personalities.find((p) => p.id === s.state.personality);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || g.busy) return;
    const ans = await g.submit({ text: text.trim() });
    if (ans && ans.result !== "INVALID") setText("");
  };

  let currentEmoji = "";
  if (mode === "chaos" && lastWin?.data?.counter) currentEmoji = lastWin.data.counter.emoji;
  else if (mode === "battle") currentEmoji = s.state.opponent?.emoji ?? "";
  else if (lastWin) currentEmoji = lastWin.emoji;
  else if (s.currentItem === "Rock") currentEmoji = "🪨";

  const extra =
    mode === "battle" || mode === "chaos" ? <Hearts lives={s.state.lives ?? 0} /> : mode === "classic" && !custom ? <span className="muted">chain {s.score}</span> : null;

  return (
    <div>
      <GameHeader
        title={custom ? custom.title : (info?.name ?? mode)}
        subtitle={custom ? `by ${custom.author.username}` : judge ? `judge: ${judge.emoji} ${judge.name}` : undefined}
        rules={custom ? `${info?.rules ?? ""}${custom.rule ? ` House rule: ${custom.rule}` : ""}` : (info?.rules ?? "")}
        score={s.score}
        extra={extra}
        onNew={over ? undefined : () => { g.reset(); autoStarted.current = false; }}
        busy={g.busy}
      />

      {custom?.rule && <p className="mb-3 text-sm">House rule: <b>{custom.rule}</b></p>}

      {mode === "chaos" && lastWin?.data?.counter && !over && (
        <p className="mb-2 text-sm">
          {judge?.emoji} <i>"{lastWin.data.counter.line}"</i>
        </p>
      )}

      <div className="py-4 text-center">
        <Prompt mode={mode} current={s.currentItem} emoji={currentEmoji} state={s.state} />
      </div>

      {!over && (
        <form onSubmit={onSubmit} className="mx-auto flex max-w-md gap-2">
          <input
            ref={inputRef}
            className="input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={60}
            placeholder={PLACEHOLDER[mode]}
            disabled={g.busy}
            aria-label="Your answer"
          />
          <button className="btn btn-primary" disabled={g.busy || !text.trim()}>
            Go
          </button>
        </form>
      )}
      <p className="mt-2 h-5 text-center text-sm text-gray-500">{g.busy ? THINKING[mode] : ""}</p>
      <div className="mx-auto max-w-md">
        <ErrorText error={g.error} />
      </div>

      {g.last && <LastResult answer={g.last} mode={mode} />}
      {over && <GameOver session={s} onAgain={() => { g.reset(); autoStarted.current = false; }} />}

      {history.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-1 text-sm">History</h2>
          <ol className="space-y-1 text-sm">
            {[...history].reverse().map((a) => (
              <li key={a.turn} className="flex gap-2 border-b border-gray-200 pb-1">
                <span className="w-6 shrink-0 text-gray-400">{a.turn}.</span>
                <span className="flex-1">
                  <b>{a.input}</b> {a.emoji} <span className="text-gray-500">vs {a.previous}</span> — <ResultLabel result={a.result} />
                  <br />
                  <span className="text-gray-600">{a.explanation}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}

function Prompt({ mode, current, emoji, state }: { mode: ChainMode; current: string; emoji: string; state: Record<string, any> }) {
  if (mode === "battle") {
    return (
      <>
        <p className="text-sm text-gray-500">Round {state.round} of 20 — who can defeat</p>
        <p className="mt-1 text-3xl font-bold">
          {emoji} {current}
        </p>
        <p className="text-sm text-gray-500">from {state.opponent?.universe}?</p>
      </>
    );
  }
  if (mode === "scale") {
    return (
      <>
        <p className="text-sm text-gray-500">What's bigger than</p>
        <p className="mt-1 text-3xl font-bold">
          {emoji} {current}?
        </p>
        <p className="text-sm text-gray-500">about {formatSize(state.currentSize)}</p>
      </>
    );
  }
  return (
    <>
      <p className="text-sm text-gray-500">What beats</p>
      <p className="mt-1 text-3xl font-bold">
        {emoji} {current}?
      </p>
    </>
  );
}

function LastResult({ answer, mode }: { answer: Answer; mode: ChainMode }) {
  return (
    <div className={`box mx-auto my-3 max-w-md ${answer.result === "WIN" ? "border-green-700" : answer.result === "LOSE" ? "border-red-700" : ""}`}>
      <div className="flex items-start gap-3">
        <span className="text-3xl leading-none">{answer.emoji}</span>
        <div>
          <p>
            <b>{answer.input}</b> <ResultLabel result={answer.result} />
            {mode === "chaos" && answer.result === "WIN" && <span className="ml-2 text-sm">+{answer.data?.stylePoints ?? 0} style</span>}
          </p>
          <p className="text-sm text-gray-700">{answer.explanation}</p>
          {mode === "chaos" && answer.data?.counter && (
            <p className="mt-1 text-sm">
              AI strikes back with <b>{answer.data.counter.emoji} {answer.data.counter.name}</b>!
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
