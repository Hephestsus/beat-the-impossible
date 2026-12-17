import { useEffect, useRef, useState, type FormEvent } from "react";
import { ErrorText, Loading } from "../components/ui";
import { useGameSession } from "../hooks/useGameSession";
import { useModes } from "../hooks/useModes";
import GameHeader from "./GameHeader";
import GameOver from "./GameOver";

export default function RpgGame() {
  const g = useGameSession("rpg");
  const { modes } = useModes();
  const info = modes.find((m) => m.slug === "rpg");
  const [text, setText] = useState("");
  const autoStarted = useRef(false);
  const logEnd = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!g.loading && !g.session && !autoStarted.current) {
      autoStarted.current = true;
      g.start({ mode: "rpg" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.loading, g.session]);

  useEffect(() => {
    logEnd.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [g.session?.answers.length]);

  if (g.loading) return <Loading />;
  if (!g.session) return g.error ? <ErrorText error={g.error} /> : <Loading text="The game master is preparing the world..." />;

  const s = g.session;
  const st = s.state;
  const over = s.status !== "ACTIVE";

  const act = async (action: string) => {
    if (!action.trim() || g.busy) return;
    const ans = await g.submit({ text: action.trim() });
    if (ans) setText("");
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    act(text);
  };

  const hpBlocks = Array.from({ length: st.maxHp }, (_, i) => (i < st.hp ? "■" : "□")).join("");

  return (
    <div>
      <GameHeader
        title={info?.name ?? "WBR RPG"}
        rules={info?.rules ?? ""}
        score={s.score}
        onNew={over ? undefined : () => { g.reset(); autoStarted.current = false; }}
        busy={g.busy}
      />

      <div className="box mb-3 grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
        <span>
          HP <span className={st.hp <= 3 ? "text-red-700" : ""}>{hpBlocks}</span> {st.hp}/{st.maxHp}
        </span>
        <span>Gold: {st.gold} 🪙</span>
        <span>
          Turn {st.turn}/{st.maxTurns}
        </span>
        <span>📍 {st.location}</span>
        <span className="col-span-full text-gray-600">Items: {st.inventory.length ? st.inventory.join(", ") : "nothing yet"}</span>
      </div>

      <div className="space-y-3">
        {s.answers.map((a) => (
          <div key={a.turn}>
            {a.turn > 0 && <p className="text-sm text-gray-500">&gt; {a.input}</p>}
            <p>
              <span className="mr-1">{a.emoji}</span>
              {a.explanation}
            </p>
            {a.data && <Changes data={a.data} />}
          </div>
        ))}
        <div ref={logEnd} />
      </div>

      {!over ? (
        <div className="mt-4">
          <div className="mb-2 flex flex-wrap gap-2">
            {(st.choices as string[]).map((c) => (
              <button key={c} className="btn btn-sm" onClick={() => act(c)} disabled={g.busy}>
                {c}
              </button>
            ))}
          </div>
          <form onSubmit={onSubmit} className="flex gap-2">
            <input
              className="input"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={200}
              placeholder="Or type what you do..."
              disabled={g.busy}
              aria-label="Your action"
            />
            <button className="btn btn-primary" disabled={g.busy || !text.trim()}>
              Do it
            </button>
          </form>
          <p className="mt-2 h-5 text-sm text-gray-500">{g.busy ? "The game master is rolling dice..." : ""}</p>
          <ErrorText error={g.error} />
        </div>
      ) : (
        <GameOver session={s} onAgain={() => { g.reset(); autoStarted.current = false; }} />
      )}
    </div>
  );
}

function Changes({ data }: { data: Record<string, any> }) {
  const parts: string[] = [];
  if (data.hpChange) parts.push(`${data.hpChange > 0 ? "+" : ""}${data.hpChange} HP`);
  if (data.goldChange) parts.push(`${data.goldChange > 0 ? "+" : ""}${data.goldChange} gold`);
  if (data.itemsGained?.length) parts.push(`got ${data.itemsGained.join(", ")}`);
  if (data.itemsLost?.length) parts.push(`lost ${data.itemsLost.join(", ")}`);
  if (!parts.length) return null;
  return <p className="text-xs text-gray-500">{parts.join(" · ")}</p>;
}
