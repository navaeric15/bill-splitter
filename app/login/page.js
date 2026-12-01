"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, useSession, SETUP_MESSAGE } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const { session } = useSession();
  const [mode, setMode] = useState("login"); // "login" | "signup"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Already logged in? Go to the splitter.
  useEffect(() => {
    if (session) router.replace("/");
  }, [session, router]);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!supabase) return;
    setError("");
    setBusy(true);

    const credentials = { email: email.trim(), password };
    const { data, error } =
      mode === "login"
        ? await supabase.auth.signInWithPassword(credentials)
        : await supabase.auth.signUp(credentials);

    setBusy(false);
    if (error) {
      setError(error.message);
    } else if (!data.session) {
      // Happens only if "Confirm email" is still on in the Supabase dashboard.
      setError(
        "Account created, but Supabase is asking for email confirmation. Turn off Authentication → Sign In / Providers → Email → Confirm email, then log in."
      );
    } else {
      router.replace("/");
    }
  }

  function switchMode() {
    setMode(mode === "login" ? "signup" : "login");
    setError("");
  }

  return (
    <div className="card card-narrow">
      <header className="header">
        <div>
          <h1>{mode === "login" ? "Log in" : "Create account"}</h1>
          <p>Log in to save your splits and see your history.</p>
        </div>
      </header>

      {!supabase && <p className="notice notice-error">{SETUP_MESSAGE}</p>}

      <form className="section" onSubmit={handleSubmit}>
        <label className="field">
          <span>Email</span>
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={6}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && <p className="notice notice-error">{error}</p>}

        <button type="submit" className="primary" disabled={busy || !supabase}>
          {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
        </button>
      </form>

      <p className="switch-mode">
        {mode === "login" ? "No account yet?" : "Already have an account?"}{" "}
        <button type="button" className="link-btn" onClick={switchMode}>
          {mode === "login" ? "Create one" : "Log in"}
        </button>
      </p>
    </div>
  );
}
