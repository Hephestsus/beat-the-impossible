import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { errorMessage } from "../api/client";
import { useAuth } from "../auth/AuthContext";
import { ErrorText } from "../components/ui";

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const [form, setForm] = useState({ login: "", password: "" });
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(form.login, form.password);
      nav("/play");
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} className="mx-auto max-w-xs space-y-3">
      <h1>Login</h1>
      <label className="block text-sm">
        Username or email
        <input className="input mt-1" value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })} autoComplete="username" required />
      </label>
      <label className="block text-sm">
        Password
        <input className="input mt-1" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} autoComplete="current-password" required />
      </label>
      <ErrorText error={error} />
      <button className="btn btn-primary w-full" disabled={busy}>
        {busy ? "Logging in..." : "Login"}
      </button>
      <p className="text-sm">
        No account? <Link to="/register">Register</Link>
      </p>
    </form>
  );
}
