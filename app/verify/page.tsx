"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, ShieldCheck, Mail, LockKeyhole } from "lucide-react";

export default function VerifyPage() {
  const [email, setEmail] = useState("");
  const [alias, setAlias] = useState("");
  const [token, setToken] = useState("");
  const [stage, setStage] = useState<"details" | "code" | "done">("details");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function start() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/verification/start", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, alias }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not start verification.");
      setMessage(result.message); setStage("code");
    } catch (e) { setError(e instanceof Error ? e.message : "Verification failed."); }
    finally { setBusy(false); }
  }

  async function confirm() {
    setBusy(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/verification/confirm", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Could not verify email.");
      setMessage(result.message); setStage("done");
    } catch (e) { setError(e instanceof Error ? e.message : "Verification failed."); }
    finally { setBusy(false); }
  }

  return <main className="onboard-page">
    <header className="onboard-nav"><Link href="/" className="brand"><span className="brand-mark">✳</span> MYSTERY<span className="brand-light">MATCH</span></Link><span className="onboard-step">CAMPUS / VERIFICATION</span></header>
    <div className="onboard-wrap"><section className="onboard-panel">
      <div className="eyebrow"><ShieldCheck size={14}/> VERIFIED CAMPUS NETWORK</div>
      {stage === "details" && <>
        <h1>Prove your<br/><em>campus signal.</em></h1>
        <p className="onboard-intro">Use an institution-approved email address. We send a one-time code to confirm you control that mailbox.</p>
        <label className="field-label">CAMPUS EMAIL</label>
        <input className="alias-input" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@students.yourcollege.edu"/>
        <label className="field-label">YOUR MYSTERY ALIAS</label>
        <input className="alias-input" maxLength={24} value={alias} onChange={e=>setAlias(e.target.value.replace(/[^a-zA-Z0-9_]/g,""))} placeholder="e.g. MoonlitFox"/>
        <div className="privacy-callout"><Mail size={17}/><span><b>Your real email is not a public identity.</b> Other students see your alias, not your mailbox.</span></div>
        <button className="primary" disabled={busy || !email.trim() || alias.trim().length<2} onClick={start}>{busy?"Sending code…":"Send verification code"} <ArrowRight size={16}/></button>
      </>}
      {stage === "code" && <>
        <h1>Check your<br/><em>inbox.</em></h1>
        <p className="onboard-intro">Enter the six-digit one-time code sent to <b>{email}</b>.</p>
        <label className="field-label">ONE-TIME CODE</label>
        <input className="alias-input" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={token} onChange={e=>setToken(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000"/>
        <button className="primary" disabled={busy || token.length!==6} onClick={confirm}>{busy?"Verifying…":"Verify campus email"} <ShieldCheck size={16}/></button>
        <button className="back-btn" onClick={()=>{setStage("details");setToken("");setMessage("")}}><ArrowLeft size={16}/> Change email</button>
      </>}
      {stage === "done" && <>
        <h1>Mailbox<br/><em>verified.</em></h1>
        <p className="onboard-intro">Your approved campus email is verified. Next, complete your story and explicitly opt in to AI matching.</p>
        <Link className="primary" href="/story">Write your story <ArrowRight size={16}/></Link>
      </>}
      {message && <p className="selection-count">{message}</p>}
      {error && <p role="alert" className="selection-count" style={{color:"#b04436"}}>{error}</p>}
      <div className="onboard-foot"><span>MAILBOX CONTROL ≠ ENROLLMENT PROOF</span><span><LockKeyhole size={12}/> PRIVATE</span></div>
    </section></div>
  </main>;
}
