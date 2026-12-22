"use client";

import Link from "next/link";
import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, ChevronRight, CircleHelp, Flag, LockKeyhole, MessageCircle, Radio, Send, ShieldCheck, Sparkles } from "lucide-react";
import "./listening.css";

type RoomMessage = { id: string; alias: string; body: string; created_at: string };
const rooms = [
  { id: "after-hours", name: "AFTER HOURS", sub: "The thoughts that show up after midnight.", count: "OPEN ROOM", mark: "01", prompt: "What is something you have never had the right person to tell?" },
  { id: "overthinking-club", name: "OVERTHINKING CLUB", sub: "For people with 37 tabs open in their heads.", count: "OPEN ROOM", mark: "02", prompt: "What tiny thing have you been thinking about way too much?" },
  { id: "creative-chaos", name: "CREATIVE CHAOS", sub: "Unfinished ideas. Unreasonable ambitions.", count: "OPEN ROOM", mark: "03", prompt: "What would you make if you had a teammate and no fear of looking stupid?" },
  { id: "study-break", name: "THE STUDY BREAK", sub: "Academic pressure, side quests and survival.", count: "OPEN ROOM", mark: "04", prompt: "What is the most unserious thing keeping you sane this semester?" },
];

export default function ListeningRoomPage() {
  const [active, setActive] = useState(rooms[0].id);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [alias, setAlias] = useState("YOUR ALIAS");
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reported, setReported] = useState<string[]>([]);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("other");
  const [rulesOpen, setRulesOpen] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);
  const room = rooms.find(r => r.id === active)!;

  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try {
      const response = await fetch("/api/rooms/messages?room=" + active, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not enter this room.");
      setMessages(data.messages || []);
      setAlias(data.alias || "YOUR ALIAS");
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "The room is unavailable.");
    } finally {
      if (!quiet) setLoading(false);
    }
  }, [active]);

  useEffect(() => {
    void load();
    const timer = window.setInterval(() => void load(true), 5000);
    return () => window.clearInterval(timer);
  }, [load]);

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  async function send(event: FormEvent) {
    event.preventDefault();
    if (!draft.trim() || sending) return;
    setSending(true); setNotice(""); setError("");
    try {
      const response = await fetch("/api/rooms/messages", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room: active, message: draft.trim() }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Message could not be sent.");
      setDraft("");
      await load(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Message could not be sent.");
    } finally { setSending(false); }
  }

  async function report(messageId: string, reason: string) {
    const response = await fetch("/api/rooms/report", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messageId, reason }),
    });
    if (response.ok) { setReported(old => [...old, messageId]); setReportingId(null); setNotice("Report received. Thank you for helping protect the room."); }
    else { const data = await response.json(); setError(data.error || "Report could not be submitted."); }
  }

  return <main className="listening-page">
    <nav className="l-nav"><Link href="/universe" className="l-back"><ArrowLeft size={15}/> THE UNKNOWN NETWORK</Link><div className="l-wordmark">M/M <span>LISTENING ROOM</span></div><Link className="l-intro-link" href="/unknown-table">MEET A STRANGER <ArrowUpRight size={13}/></Link><button onClick={() => setRulesOpen(v => !v)}><CircleHelp size={15}/> ROOM CODE</button></nav>
    <header className="l-hero"><div className="l-hero-kicker"><Radio size={14}/> A PLACE TO SPEAK WITHOUT A PROFILE</div><div className="l-hero-grid"><div><h1>NO FACE.<br/>NO FOLLOWERS.<br/><em>JUST WORDS.</em></h1><p>Walk into a conversation as an alias. Talk about something that matters, something ridiculous, or something you cannot quite explain. Nobody in the room needs to know who you are outside it.</p><div className="l-hero-note"><LockKeyhole size={15}/> YOUR CAMPUS IDENTITY STAYS HIDDEN FROM OTHER PARTICIPANTS.</div></div><div className="l-hero-art"><div className="l-art-ring ring-a"/><div className="l-art-ring ring-b"/><div className="l-art-center"><MessageCircle size={30}/><span>LISTEN<br/>FIRST</span></div><div className="l-art-caption cap-a">A VOICE WITHOUT A FACE / 01</div><div className="l-art-caption cap-b">M/M — PRIVATE CIRCULATION</div></div></div><div className="l-hero-bottom"><span>ANONYMITY BETWEEN PARTICIPANTS</span><span>ACCOUNTABILITY BEHIND THE SCENES</span><span>LEAVE WHENEVER YOU WANT</span></div></header>
    <section className="l-rooms"><div className="l-section-top"><span>01 / CHOOSE YOUR ROOM</span><span>FOUR CONVERSATIONS / ONE CAMPUS</span></div><div className="l-rooms-layout"><div className="l-room-list">{rooms.map(r=><button key={r.id} className={active===r.id?"active":""} onClick={()=>{setActive(r.id);setDraft("");setNotice("");}}><span>{r.mark} / {r.count}</span><b>{r.name}</b><small>{r.sub}</small><ChevronRight size={17}/></button>)}</div><article className="l-chat"><div className="l-chat-head"><div><span>LIVE ROOM / {room.mark}</span><h2>{room.name}</h2><p>{room.sub}</p></div><div className="l-chat-status"><i/> CAMPUS ONLY</div></div><div className="l-chat-prompt"><Sparkles size={16}/><div><span>CONVERSATION STARTER</span><b>{room.prompt}</b></div></div><div className="l-chat-feed">{loading&&messages.length===0?<div className="l-empty">OPENING THE ROOM…</div>:messages.length===0?<div className="l-empty"><MessageCircle size={24}/><b>THE ROOM IS QUIET.</b><span>Be the first to leave a thought. Someone may answer.</span></div>:messages.map(m=><article key={m.id} className="l-message"><div className="l-message-top"><b>{m.alias}</b><time>{new Date(m.created_at).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"})}</time>{reported.includes(m.id)?<small>REPORTED</small>:<button aria-label={"Report message from "+m.alias} onClick={()=>{setReportingId(m.id);setReportReason("other")}}><Flag size={12}/></button>}</div><p>{m.body}</p>{reportingId===m.id&&<div className="l-report-box"><label>WHY ARE YOU REPORTING THIS?</label><select value={reportReason} onChange={e=>setReportReason(e.target.value)}><option value="harassment">Harassment or threats</option><option value="personal_information">Personal information</option><option value="sexual_content">Sexual content</option><option value="spam">Spam</option><option value="other">Something else</option></select><button onClick={()=>void report(m.id,reportReason)}>SUBMIT REPORT</button><button className="l-report-cancel" onClick={()=>setReportingId(null)}>CANCEL</button></div>}</article>)}<div ref={bottom}/></div>{error&&<p className="l-error">{error}</p>}{notice&&<p className="l-notice">{notice}</p>}<form className="l-compose" onSubmit={send}><div className="l-compose-alias"><span>YOU ARE SPEAKING AS</span><b>{alias}</b></div><textarea value={draft} onChange={e=>setDraft(e.target.value)} maxLength={600} placeholder="Add something to the conversation…" aria-label="Your anonymous message"/><div className="l-compose-foot"><small>{draft.length}/600 · BE HUMAN. BE DECENT.</small><button disabled={!draft.trim()||sending}>{sending?"SENDING…":<>SEND INTO THE ROOM <Send size={14}/></>}</button></div></form></article></div></section>
    {rulesOpen&&<div className="l-rules"><button onClick={()=>setRulesOpen(false)}>CLOSE ×</button><h2>THE ROOM CODE</h2><p>1. Your alias is visible; your real name, email and student ID are not shown to other participants.</p><p>2. Do not post personal contact details, threats, harassment, or identifying information about anyone.</p><p>3. Messages are visible to verified students at the same campus and may be reviewed if reported.</p><p>4. Anonymity is not immunity. The platform retains account-linked records for abuse prevention and safety response.</p><p>5. No one owes you a reply, a private chat, or an identity reveal.</p></div>}
    <footer className="l-footer"><div><ShieldCheck size={18}/> ANONYMOUS TO PEERS. ACCOUNTABLE TO SAFETY.</div><p>This is a campus conversation space, not an unmoderated confession dump. Report tools are available on every message. If a room feels wrong, leave it.</p><Link href="/universe">RETURN TO THE UNIVERSE <ArrowUpRight size={15}/></Link></footer>
  </main>;
}
