import { useEffect, useMemo, useRef, useState } from "react";
import { ErrorText, Loading } from "../components/ui";
import { useGameSession } from "../hooks/useGameSession";
import { useModes } from "../hooks/useModes";
import GameHeader from "./GameHeader";
import GameOver from "./GameOver";

interface Element {
  name: string;
  emoji: string;
}

export default function CraftGame() {
  const g = useGameSession("craft");
  const { modes } = useModes();
  const info = modes.find((m) => m.slug === "craft");
  const [picked, setPicked] = useState<Element | null>(null);
  const [filter, setFilter] = useState("");
  const autoStarted = useRef(false);

  useEffect(() => {
    if (!g.loading && !g.session && !autoStarted.current) {
      autoStarted.current = true;
      g.start({ mode: "craft" });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [g.loading, g.session]);

  const inventory: Element[] = g.session?.state.inventory ?? [];
  const shown = useMemo(
    () => (filter ? inventory.filter((e) => e.name.toLowerCase().includes(filter.toLowerCase())) : inventory),
    [inventory, filter],
  );

  if (g.loading) return <Loading />;
  if (!g.session) return g.error ? <ErrorText error={g.error} /> : <Loading text="Gathering the elements..." />;

  const s = g.session;
  const over = s.status !== "ACTIVE";

  const pick = async (el: Element) => {
    if (g.busy || over) return;
    if (!picked) return setPicked(el);
    const first = picked;
    setPicked(null);
    await g.submit({ a: first.name, b: el.name });
  };

  const last = g.last;
  const crafts = [...s.answers].reverse().slice(0, 12);

  return (
    <div>
      <GameHeader
        title={info?.name ?? "Infinite Craft"}
        rules={info?.rules ?? ""}
        score={s.score}
        extra={<span className="muted">{inventory.length} elements</span>}
        onNew={over ? undefined : () => { g.reset(); autoStarted.current = false; }}
        busy={g.busy}
      />

      <div className="box mb-3 flex min-h-16 flex-wrap items-center justify-center gap-2 text-center">
        {g.busy ? (
          <span className="text-gray-500">Mixing...</span>
        ) : last ? (
          <span>
            {last.input} = <span className="text-2xl">{last.emoji}</span> <b>{last.data?.result}</b>
            {last.data?.worldFirst ? (
              <span className="ml-2 text-sm font-bold text-green-700">First discovery ever! +3</span>
            ) : last.data?.isNew ? (
              <span className="ml-2 text-sm text-green-700">New! +1</span>
            ) : (
              <span className="ml-2 text-sm text-gray-500">already have it</span>
            )}
            <br />
            <span className="text-sm text-gray-600">{last.explanation}</span>
          </span>
        ) : (
          <span className="text-gray-500">Click two elements to combine them.</span>
        )}
      </div>

      {!over && (
        <p className="mb-2 text-sm">
          {picked ? (
            <>
              <b>
                {picked.emoji} {picked.name}
              </b>{" "}
              + <span className="text-gray-500">pick another</span>{" "}
              <button className="cursor-pointer text-gray-500 underline" onClick={() => setPicked(null)}>
                cancel
              </button>
            </>
          ) : (
            <span className="text-gray-500">Pick the first element.</span>
          )}
        </p>
      )}
      <ErrorText error={g.error} />

      {inventory.length > 20 && (
        <input className="input mb-2 max-w-xs" placeholder="Search elements..." value={filter} onChange={(e) => setFilter(e.target.value)} />
      )}
      <div className="flex flex-wrap gap-1.5">
        {shown.map((el) => (
          <button
            key={el.name}
            onClick={() => pick(el)}
            disabled={g.busy || over}
            className={`btn btn-sm ${picked?.name === el.name ? "btn-primary" : ""}`}
          >
            {el.emoji} {el.name}
          </button>
        ))}
      </div>

      {!over ? (
        <div className="mt-4">
          <button className="btn" onClick={g.end} disabled={g.busy}>
            Finish and save score
          </button>
        </div>
      ) : (
        <GameOver session={s} onAgain={() => { g.reset(); autoStarted.current = false; }} />
      )}

      {crafts.length > 0 && (
        <div className="mt-6">
          <h2 className="mb-1 text-sm">Recent crafts</h2>
          <ul className="text-sm text-gray-700">
            {crafts.map((a) => (
              <li key={a.turn}>
                {a.input} = {a.emoji} {String(a.data?.result ?? "")}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
