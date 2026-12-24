"use client";

import { useMemo, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Atom, Check, Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, Mail, ShieldCheck, Sparkles, UserRound, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { ensureProfile } from "@/lib/supabase/ensure-profile";

export default function LoginPage() {
  const [mode, setMode] = useState<"signin" | "signup">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [username, setUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"success" | "error">("success");
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++;
    if (/\d/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);
  const configured = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);

  function switchMode(next: "signin" | "signup") {
    setMode(next); setMessage(""); setPassword(""); setShowPassword(false);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setMessage(""); setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "signup") {
        const cleanUsername = username.trim().toLowerCase();
        if (!/^[a-z0-9_]{3,24}$/.test(cleanUsername)) {
          setMessageType("error"); setMessage("نام کاربری باید ۳ تا ۲۴ حرف انگلیسی، عدد یا زیرخط باشد."); return;
        }
        if (strength < 2) {
          setMessageType("error"); setMessage("برای امنیت بیشتر، رمز عبور قوی‌تری انتخاب کن."); return;
        }
        const { data: existing, error: lookupError } = await supabase.from("profiles").select("id").eq("username", cleanUsername).maybeSingle();
        if (lookupError) throw lookupError;
        if (existing) { setMessageType("error"); setMessage("این نام کاربری قبلاً انتخاب شده است."); return; }

        const { error } = await supabase.auth.signUp({
          email: email.trim(), password,
          options: { data: { username: cleanUsername, display_name: username.trim() }, emailRedirectTo: `${window.location.origin}/auth/callback` },
        });
        if (error) throw error;
        setMessageType("success"); setMessage("درخواست ساخت حساب ثبت شد. ایمیلت را باز کن و لینک تأیید را بزن تا وارد CUBEVERSE شوی.");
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
      setMessageType("error"); setMessage(error instanceof Error ? error.message : "مشکلی پیش آمد. دوباره تلاش کن.");
    } finally { setBusy(false); }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessageType("error"); setMessage("اول ایمیلت را وارد کن تا لینک بازیابی را بفرستیم."); return; }
    setResetBusy(true); setMessage("");
    try {
      const { error } = await createClient().auth.resetPasswordForEmail(email.trim(), { redirectTo: `${window.location.origin}/auth/callback` });
      if (error) throw error;
      setMessageType("success"); setMessage("اگر این ایمیل حسابی داشته باشد، لینک بازیابی برایش ارسال می‌شود.");
    } catch (error) { setMessageType("error"); setMessage(error instanceof Error ? error.message : "ارسال لینک بازیابی انجام نشد."); }
    finally { setResetBusy(false); }
  }

  return <main className="auth-universe">
    <div className="auth-stars"/><div className="auth-nebula auth-nebula-a"/><div className="auth-nebula auth-nebula-b"/>
    <Link href="/" className="auth-back-new"><ArrowLeft size={16}/> <span>BACK TO CUBEVERSE</span></Link>
    <div className="auth-layout">
      <section className="auth-showcase">
        <div className="auth-brandline"><span className="auth-brand-icon"><Atom size={21}/></span><span>CUBE<span>VERSE</span></span><i>THE CUBING UNIVERSE</i></div>
        <div className="auth-kicker"><span/> YOUR NEXT MOVE STARTS HERE</div>
        <h1>ENTER THE<br/><em>UNIVERSE.</em></h1>
        <p className="auth-intro">یک حساب بساز، رکوردهایت را ثبت کن، پیشرفتت را دنبال کن و وارد رقابت جهانی کیوبرها شو.</p>
        <div className="auth-cube-scene" aria-hidden="true">
          <div className="auth-orbit auth-orbit-one"/><div className="auth-orbit auth-orbit-two"/><div className="auth-orbit auth-orbit-three"/>
          <div className="auth-cube"><div className="auth-cube-face auth-cube-front">{Array.from({length:9},(_,i)=><i key={i}/>)}</div><div className="auth-cube-face auth-cube-side">{Array.from({length:9},(_,i)=><i key={i}/>)}</div><div className="auth-cube-face auth-cube-top">{Array.from({length:9},(_,i)=><i key={i}/>)}</div></div>
          <span className="auth-cube-caption">YOUR JOURNEY. YOUR RECORD.</span>
          <span className="auth-cube-coordinate">35° 41' 00.0&quot; N · CUBING SPACE</span>
        </div>
        <div className="auth-perks"><div><Zap size={16}/><span><b>COMPETE</b><small>Challenge your limits</small></span></div><div><Sparkles size={16}/><span><b>PROGRESS</b><small>Track every milestone</small></span></div><div><ShieldCheck size={16}/><span><b>YOUR PROFILE</b><small>One home for your cubing</small></span></div></div>
      </section>

      <section className="auth-panel-wrap">
        <div className="auth-panel">
          <div className="auth-panel-top"><div className="auth-status"><span/> SYSTEM ONLINE</div><span className="auth-panel-code">CV / ACCESS 01</span></div>
          <div className="auth-panel-heading"><div className="auth-panel-symbol"><LockKeyhole size={20}/></div><div><div className="eyebrow">WELCOME TO THE VERSE</div><h2>{mode === "signup" ? "Create your account" : "Welcome back"}</h2></div></div>
          <p className="auth-panel-sub">{mode === "signup" ? "پروفایل کیوبینگ خودت را بساز و شروع کن." : "برای ادامه مسیرت وارد حساب شو."}</p>
          <div className="auth-mode-switch">
            <button type="button" className={mode === "signup" ? "active" : ""} onClick={() => switchMode("signup")}>ساخت حساب <ArrowRight size={14}/></button>
            <button type="button" className={mode === "signin" ? "active" : ""} onClick={() => switchMode("signin")}>ورود</button>
          </div>
          <form className="auth-form-new" onSubmit={submit}>
            {mode === "signup" && <label><span>نام کاربری <small>USERNAME</small></span><div className="auth-input-wrap"><UserRound size={17}/><input dir="ltr" value={username} onChange={e=>setUsername(e.target.value)} placeholder="cube_solver" minLength={3} maxLength={24} required autoComplete="username"/></div><small className="auth-field-hint">۳ تا ۲۴ کاراکتر؛ فقط حروف انگلیسی، عدد و _</small></label>}
            <label><span>ایمیل <small>EMAIL ADDRESS</small></span><div className="auth-input-wrap"><Mail size={17}/><input dir="ltr" type="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com" required autoComplete="email"/></div></label>
            <label><span>رمز عبور <small>PASSWORD</small></span><div className="auth-input-wrap"><KeyRound size={17}/><input dir="ltr" type={showPassword?"text":"password"} value={password} onChange={e=>setPassword(e.target.value)} placeholder="حداقل ۸ کاراکتر" minLength={8} required autoComplete={mode==="signup"?"new-password":"current-password"}/><button type="button" className="auth-eye" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword?"Hide password":"Show password"}>{showPassword?<EyeOff size={17}/>:<Eye size={17}/>}</button></div>
              {mode==="signup" && <div className="auth-strength"><div className="auth-strength-bars">{[0,1,2,3].map(i=><i key={i} className={strength>i?"filled":""}/>)}</div><small>{password.length===0?"قدرت رمز عبور":strength<2?"نیاز به رمز قوی‌تر":strength<4?"رمز قابل قبول":"رمز قوی"}</small></div>}
            </label>
            {mode==="signin" && <button type="button" className="auth-forgot" onClick={resetPassword} disabled={resetBusy}>{resetBusy?<LoaderCircle size={13} className="auth-spin"/>:"رمز عبورت را فراموش کردی؟"}</button>}
            {!configured && <div className="auth-alert error">اتصال سرویس حساب کاربری هنوز کامل نیست.</div>}
            {message && <div className={`auth-alert ${messageType}`} role="status">{messageType==="success"?<Check size={16}/>:<ShieldCheck size={16}/>}<span>{message}</span></div>}
            <button className="auth-submit-new" type="submit" disabled={busy || !configured}>{busy?<LoaderCircle size={18} className="auth-spin"/>:<>{mode==="signup"?"ساخت حساب و ورود به جهان":"ورود به CUBEVERSE"}<ArrowRight size={17}/></>}</button>
          </form>
          <div className="auth-secure-note"><ShieldCheck size={14}/><span>اتصال امن · اطلاعات حساب فقط برای مدیریت پروفایل استفاده می‌شود</span></div>
          <div className="auth-panel-footer"><span>POWERED BY CUBEVERSE</span><span>01 — 04</span></div>
        </div>
        <p className="auth-legal-new">با ساخت حساب، متعهد می‌شوی اطلاعات و ویدئوهای ارسالی متعلق به خودت یا با اجازه صاحب آن‌ها باشند.</p>
      </section>
    </div>
  </main>;
}
