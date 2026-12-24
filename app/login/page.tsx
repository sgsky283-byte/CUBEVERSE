"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/supabase/ensure-profile";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const cleanUsername = username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
          setMessage("Username must be 3–24 characters: letters, numbers, underscores.");
          return;
        }

        const { data: existing, error: lookupError } = await supabase
          .from("profiles")
          .select("id")
          .eq("username", cleanUsername)
          .maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) {
          setMessage("That username is already taken. Please choose another one.");
          return;
        }

        const { error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: { username: cleanUsername, display_name: username.trim() },
            emailRedirectTo: `${window.location.origin}/auth/callback`,
          },
        });
        if (error) throw error;
        setMessage("Account request received. Check your email to confirm your address.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;

        const { data: userData, error: userError } = await supabase.auth.getUser();
        if (userError) throw userError;
        if (userData.user) {
          const { error: profileError } = await ensureProfile(supabase, userData.user);
          if (profileError) throw profileError;
        }
        window.location.assign("/");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  return <main className="auth-shell">
    <div className="auth-orb"/>
    <Link href="/" className="auth-back"><ArrowLeft size={16}/> Back to CUBEVERSE</Link>
    <section className="auth-card">
      <div className="eyebrow"><ShieldCheck size={14}/> YOUR PLACE IN THE VERSE</div>
      <h1>{mode === "signup" ? "CREATE YOUR ACCOUNT." : "WELCOME BACK."}</h1>
      <p>Join cubers around the world. Your account keeps your profile and competition journey together.</p>
      <div className="auth-switch">
        <button type="button" className={mode === "signup" ? "selected" : ""} onClick={() => {setMode("signup");setMessage("");}}>Create account</button>
        <button type="button" className={mode === "signin" ? "selected" : ""} onClick={() => {setMode("signin");setMessage("");}}>Sign in</button>
      </div>
      <form onSubmit={submit}>
        {mode === "signup" && <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="cube_solver" minLength={3} maxLength={24} required autoComplete="username"/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required autoComplete={mode==="signup"?"new-password":"current-password"}/></label>
        {!configured && <div className="auth-notice">Backend setup is pending. This form will activate after the CUBEVERSE Supabase project is connected.</div>}
        {message && <div className="auth-message" role="status">{message}</div>}
        <button className="primary-btn auth-submit" type="submit" disabled={busy || !configured}>{busy?<LoaderCircle className="spin" size={16}/>:null}{mode==="signup"?"Create account":"Sign in"}</button>
      </form>
      <small className="auth-legal">By continuing, you agree to use CUBEVERSE respectfully. Do not submit another person&apos;s personal data or video without permission.</small>
    </section>
  </main>;
}
