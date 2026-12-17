import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";

export default function LikeButton({ id, liked, count }: { id: string; liked: boolean; count: number }) {
  const { user } = useAuth();
  const nav = useNavigate();
  const [state, setState] = useState({ liked, count });
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    if (!user) return nav("/login");
    setBusy(true);
    try {
      const r = state.liked ? await api.delete(`/custom-games/${id}/like`) : await api.post(`/custom-games/${id}/like`);
      setState({ liked: r.data.liked, count: r.data.likesCount });
    } catch (e) {
      alert(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      onClick={toggle}
      disabled={busy}
      className={`btn btn-sm ${state.liked ? "border-red-700 text-red-700" : ""}`}
      title={user ? (state.liked ? "Unlike" : "Like") : "Login to like"}
      aria-pressed={state.liked}
    >
      {state.liked ? "♥" : "♡"} {state.count}
    </button>
  );
}
