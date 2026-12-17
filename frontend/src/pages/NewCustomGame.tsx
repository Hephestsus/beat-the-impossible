import { useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { api, errorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorText, Loading } from "../components/ui";

export default function NewCustomGame() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ title: "", description: "", startItem: "", rule: "", isPublic: true });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const r = await api.post("/custom-games", form);
      nav(`/community/${r.data.game.id}`);
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-3">
      <p className="text-sm">
        <Link to="/community">← community</Link>
      </p>
      <h1>Create a game</h1>
      <p className="text-sm text-gray-600">Uses Classic rules: players must beat the previous answer. You choose where it starts and add one house rule.</p>
      <label className="block text-sm">
        Title
        <input className="input mt-1" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} minLength={3} maxLength={60} required placeholder="Kitchen Wars" />
      </label>
      <label className="block text-sm">
        Description <span className="muted">(optional)</span>
        <textarea className="input mt-1" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} maxLength={300} />
      </label>
      <label className="block text-sm">
        Starting thing
        <input className="input mt-1" value={form.startItem} onChange={(e) => setForm({ ...form, startItem: e.target.value })} maxLength={60} required placeholder="Broccoli" />
      </label>
      <label className="block text-sm">
        House rule <span className="muted">(optional, the AI judge enforces it)</span>
        <input className="input mt-1" value={form.rule} onChange={(e) => setForm({ ...form, rule: e.target.value })} maxLength={200} placeholder="Only food allowed." />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.isPublic} onChange={(e) => setForm({ ...form, isPublic: e.target.checked })} />
        Show in community list
      </label>
      <ErrorText error={error} />
      <button className="btn btn-primary" disabled={busy}>
        {busy ? "Creating..." : "Create game"}
      </button>
    </form>
  );
}
