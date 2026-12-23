"use client";

import { useState } from "react";\nimport type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, LoaderCircle, ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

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
        const { error } = await supabase.auth.signUp({\n          email: email.trim(),\n          password,\n          options: { data: { username: cleanUsername, display_name: username.trim() } },\n        });
        if (error) throw error;
        if (data.user && data.session) {
          const { error: profileError } = await supabase.from("profiles").insert({
            id: data.user.id,
            username: cleanUsername,
            display_name: username.trim(),
          });
          if (profileError) throw profileError;
        }
        setMessage("Account request received. Check your email to confirm your address.");
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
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
        <button className={mode === "signup" ? "selected" : ""} onClick={() => {setMode("signup");setMessage("");}}>Create account</button>
        <button className={mode === "signin" ? "selected" : ""} onClick={() => {setMode("signin");setMessage("");}}>Sign in</button>
      </div>
      <form onSubmit={submit}>
        {mode === "signup" && <label>Username<input value={username} onChange={e=>setUsername(e.target.value)} placeholder="cube_solver" minLength={3} maxLength={24} required autoComplete="username"/></label>}
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters" minLength={8} required autoComplete={mode==="signup"?"new-password":"current-password"}/></label>
        {!configured && <div className="auth-notice">Backend setup is pending. This form will activate after the CUBEVERSE Supabase project is connected.</div>}
        {message && <div className="auth-message" role="status">{message}</div>}
        <button className="primary-btn auth-submit" type="submit" disabled={busy || !configured}>{busy?<LoaderCircle className="spin" size={16}/>:null}{mode==="signup"?"Create account":"Sign in"}</button>
      </form>
      <small className="auth-legal">By continuing, you agree to use CUBEVERSE respectfully. Do not submit another person's personal data or video without permission.</small>
    </section>
  </main>;
}