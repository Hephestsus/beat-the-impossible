import { useEffect, useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import type { CustomGame } from "../api/types";
import { useAuth } from "../auth/AuthContext";
import LikeButton from "../components/LikeButton";
import { ErrorText, Loading } from "../components/ui";

const SORTS = [
  ["popular", "Most liked"],
  ["new", "Newest"],
  ["played", "Most played"],
] as const;

export default function Community() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort") ?? "popular";
  const q = params.get("q") ?? "";
  const page = Number(params.get("page") ?? 1);
  const [search, setSearch] = useState(q);
  const [data, setData] = useState<{ items: CustomGame[]; totalPages: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setData(null);
    api
      .get("/custom-games", { params: { sort, q: q || undefined, page } })
      .then((r) => setData(r.data))
      .catch((e) => setError(errorMessage(e)));
  }, [sort, q, page, user]);

  const update = (next: Record<string, string>) => setParams({ sort, ...(q ? { q } : {}), ...next });
  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setParams({ sort, ...(search.trim() ? { q: search.trim() } : {}) });
  };

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-baseline gap-3">
        <h1>Community games</h1>
        {user ? (
          <Link to="/community/new" className="btn btn-primary ml-auto">
            + Create a game
          </Link>
        ) : (
          <span className="ml-auto text-sm text-gray-600">
            <Link to="/login">Login</Link> to create and like games
          </span>
        )}
      </div>
      <p className="mb-3 text-sm text-gray-600">Classic rules with a twist: players pick the starting thing and a house rule the AI judge must enforce.</p>

      <div className="mb-3 flex flex-wrap items-center gap-3 text-sm">
        {SORTS.map(([key, label]) => (
          <button key={key} onClick={() => setParams({ sort: key, ...(q ? { q } : {}) })} className={`cursor-pointer ${sort === key ? "font-bold" : "underline underline-offset-2"}`}>
            {label}
          </button>
        ))}
        <form onSubmit={onSearch} className="ml-auto flex gap-1">
          <input className="input py-0.5" placeholder="search" value={search} onChange={(e) => setSearch(e.target.value)} />
          <button className="btn btn-sm">Find</button>
        </form>
      </div>

      <ErrorText error={error} />
      {!data && !error && <Loading />}
      {data && data.items.length === 0 && <p className="muted">No games found.</p>}
      {data && data.items.length > 0 && (
        <ul className="divide-y divide-gray-300 border-y border-gray-300">
          {data.items.map((g) => (
            <li key={g.id} className="flex items-start gap-3 py-2">
              <div className="flex-1">
                <Link to={`/community/${g.id}`} className="font-bold">
                  {g.title}
                </Link>{" "}
                <span className="text-sm text-gray-500">
                  by <Link to={`/u/${g.author.username}`}>{g.author.username}</Link> · {g.playsCount} {g.playsCount === 1 ? "play" : "plays"}
                </span>
                {g.description && <p className="text-sm text-gray-700">{g.description}</p>}
                <p className="text-xs text-gray-500">
                  starts with “{g.startItem}”{g.rule && <> · rule: {g.rule}</>}
                </p>
              </div>
              <LikeButton id={g.id} liked={g.likedByMe} count={g.likesCount} />
              <Link to={`/play/custom/${g.id}`} className="btn btn-sm btn-primary">
                Play
              </Link>
            </li>
          ))}
        </ul>
      )}
      {data && data.totalPages > 1 && (
        <div className="mt-3 flex gap-2 text-sm">
          <button className="btn btn-sm" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
            ← prev
          </button>
          <span>
            page {page} / {data.totalPages}
          </span>
          <button className="btn btn-sm" disabled={page >= data.totalPages} onClick={() => update({ page: String(page + 1) })}>
            next →
          </button>
        </div>
      )}
    </div>
  );
}
