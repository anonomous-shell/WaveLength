"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";

export default function SignupPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/confirm` },
    });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    // If your Supabase project has email confirmation ON (default), there's
    // no session yet — the user has to click the emailed link first, which
    // hits app/auth/confirm/route.js and then lands them on /onboarding.
    // If confirmation is OFF, data.session is already set — just go there.
    if (data.session) {
      router.push("/onboarding");
      router.refresh();
    } else {
      setCheckEmail(true);
    }
  }

  if (checkEmail) {
    return (
      <div className="wrap auth-wrap">
        <p className="eyebrow">Wavelength</p>
        <h1 className="title">Check your email</h1>
        <p className="lede">We sent a confirmation link to {email}. Click it to finish signing up.</p>
      </div>
    );
  }

  return (
    <div className="wrap auth-wrap">
      <p className="eyebrow">Wavelength</p>
      <h1 className="title">Create your account.</h1>
      <form className="card" onSubmit={handleSubmit}>
        <label className="field-label">Email</label>
        <input className="text-input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <label className="field-label">Password</label>
        <input
          className="text-input"
          type="password"
          required
          minLength={6}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        {error && <p className="state-msg">{error}</p>}
        <div className="nav-row">
          <a className="btn" href="/login">
            Sign in instead
          </a>
          <button className="btn primary" type="submit" disabled={loading}>
            {loading ? "Creating…" : "Create account"}
          </button>
        </div>
      </form>
    </div>
  );
}
