"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <div className="wrap auth-wrap">
      <p className="eyebrow">Wavelength</p>
      <h1 className="title">Welcome back.</h1>
      <form className="card" onSubmit={handleSubmit}>
        <label className="field-label">Email</label>
        <input className="text-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="field-label">Password</label>
        <input
          className="text-input"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="state-msg">{error}</p>}
        <div className="nav-row">
          <a className="btn" href="/signup">
            Create account
          </a>
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}
