"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { Session, SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";
import { DashboardShell } from "@/components/dashboard-shell";

export function AuthGate() {
  const [client, setClient] = useState<SupabaseClient | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    let unsubscribe = () => {};
    void getSupabaseBrowserClient().then((supabase) => {
      if (!active) return;
      setClient(supabase);
      if (!supabase) {
        setReady(true);
        return;
      }
      const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
        setSession(nextSession);
        setReady(true);
      });
      unsubscribe = () => listener.subscription.unsubscribe();
      void supabase.auth.getSession().then(({ data, error: sessionError }) => {
        if (!active) return;
        if (sessionError) setError(sessionError.message);
        setSession(data.session);
        setReady(true);
      });
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      if (mode === "signup") {
        const { data, error: authError } = await client.auth.signUp({ email: email.trim(), password });
        if (authError) throw authError;
        if (data.session) setMessage("Account created. You are signed in.");
        else setMessage("Account created. Check your email to confirm your address, then sign in.");
      } else {
        const { error: authError } = await client.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  if (!ready) return <main className="auth-screen"><p>Connecting to AureaBagsFlow…</p></main>;

  if (!client) {
    return <main className="auth-screen"><section className="auth-card">
      <div className="auth-brand"><span className="brand-mark">B</span> AureaBagsFlow</div>
      <h1>Connect your workspace</h1>
      <p>AureaBagsFlow cannot read the Supabase settings from the running service. Check the Render environment variables and redeploy.</p>
      <p className="auth-help">Required names: <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code>.</p>
    </section></main>;
  }

  if (session?.user) {
    return <DashboardShell
      userId={session.user.id}
      userEmail={session.user.email ?? ""}
      supabase={client}
      onSignOut={() => { void client.auth.signOut(); }}
    />;
  }

  return <main className="auth-screen"><section className="auth-card">
    <div className="auth-brand"><span className="brand-mark">B</span> AureaBagsFlow</div>
    <h1>{mode === "signin" ? "Welcome back" : "Create your account"}</h1>
    <p>{mode === "signin" ? "Sign in to access your orders from any device." : "Create your private AureaBagsFlow workspace."}</p>
    <form className="auth-form" onSubmit={(event) => void handleSubmit(event)}>
      <label>Email address<input required type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" /></label>
      <label>Password<input required type="password" minLength={8} autoComplete={mode === "signin" ? "current-password" : "new-password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder="At least 8 characters" /></label>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {message && <p className="auth-message" role="status">{message}</p>}
      <button className="primary-button active-button auth-submit" type="submit" disabled={busy}>{busy ? "Please wait…" : mode === "signin" ? "Sign in" : "Create account"}</button>
    </form>
    <p className="auth-switch">{mode === "signin" ? "New to AureaBagsFlow?" : "Already have an account?"}{" "}
      <button type="button" onClick={() => { setMode(mode === "signin" ? "signup" : "signin"); setError(""); setMessage(""); }}>
        {mode === "signin" ? "Create an account" : "Sign in"}
      </button>
    </p>
    <p className="auth-security">Your orders are private to your signed-in account.</p>
  </section></main>;
}
