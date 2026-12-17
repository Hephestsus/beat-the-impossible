import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorText } from "../components/ui";

export default function Register() {
  const { register } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ username: "", email: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await register(form.username, form.email, form.password);
      nav("/play");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xs space-y-3">
      <h1>Register</h1>
      <p className="text-sm text-gray-600">Save your scores, get a profile and make your own games.</p>
      <label className="block text-sm">
        Username
        <input className="input mt-1" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} minLength={3} maxLength={20} pattern="[A-Za-z0-9_]+" title="Letters, numbers and _" autoComplete="username" required />
      </label>
      <label className="block text-sm">
        Email
        <input className="input mt-1" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" required />
      </label>
      <label className="block text-sm">
        Password <span className="muted">(6+ characters)</span>
        <input className="input mt-1" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} minLength={6} autoComplete="new-password" required />
      </label>
      <ErrorText error={error} />
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Creating..." : "Create account"}
      </button>
      <p className="text-sm">
        Have an account? <Link to="/login">Login</Link>
      </p>
    </form>
  );
}
