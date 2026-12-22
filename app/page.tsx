"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowDownRight, ArrowRight, Binary, Eye, Fingerprint, ScanLine, LockKeyhole, Radio, Shield, Orbit, Zap } from "lucide-react";

const files = [
  { id: "01", code: "SUBJECT / 014", title: "The midnight thinker", clue: "Has a playlist for a situation that hasn't happened yet.", tags: ["2 AM theories", "Indie", "Stargazing"], color: "acid" },
  { id: "02", code: "SUBJECT / 027", title: "The chaos curator", clue: "Can turn a cancelled plan into the best story of the week.", tags: ["Bad ideas", "Photography", "Memes"], color: "blue" },
  { id: "03", code: "SUBJECT / 031", title: "The quiet menace", clue: "Says they're 'not competitive'. Keeps score anyway.", tags: ["Chess", "Sci-fi", "Night games"], color: "pink" },
];
const transmissions = [
  "A stranger on campus knows the exact song you need today.",
  "Somewhere, someone is also avoiding a deadline.",
  "Your future favourite teammate is currently a total unknown.",
];

export default function Home() {
  const [file, setFile] = useState(0);
  const [clue, setClue] = useState(false);
  const [transmission, setTransmission] = useState(0);
  const [frequency, setFrequency] = useState(false);
  const active = files[file];
  const enter = () => location.assign("/enter");

  return <main className="signal-home">
    <nav className="signal-nav">
      <a className="signal-brand" href="#"><span className="signal-brand-icon"><Orbit size={19}/></span><span>M/M<span className="brand-slash">_</span></span><small>THE CAMPUS EXPERIMENT</small></a>
      <div className="signal-nav-links"><a href="#protocol">THE PROTOCOL</a><a href="/universe">THE UNIVERSE ↗</a><a href="/listening-room">LISTENING ROOM ↗</a><a href="#privacy">PRIVACY FIRST</a></div>
      <button className="signal-enter" onClick={enter}>GET ACCESS <ArrowRight size={15}/></button>
    </nav>

    <section className="signal-hero">
      <div className="hero-grid-lines"/>
      <div className="hero-index"><span>INDEPENDENT CAMPUS NETWORK</span><span>ISSUE Nº 001 — 2026</span></div>
      <div className="hero-main">
        <div className="hero-copy-new">
          <div className="signal-live"><i/> FREQUENCY DETECTED / YOU'RE EARLY</div>
          <h1>THE<br/><span>UNKNOWN</span><br/>IS <em>INTERESTING.</em></h1>
          <p className="hero-description">A social experiment for people who are tired of predictable introductions. No glossy profiles. No swipe treadmill. Just clues, strange little missions and people worth discovering.</p>
          <div className="hero-cta-row"><button className="signal-primary" onClick={enter}>ENTER THE EXPERIMENT <ArrowDownRight size={18}/></button><Link href="/universe" className="universe-hero-link">EXPLORE THE UNIVERSE ↗</Link><span>01—04 / READ THE RULES</span></div>
          <div className="hero-footnote"><Binary size={15}/> YOUR FACE IS NOT YOUR INTRODUCTION.</div>
        </div>
        <div className="scanner-stage editorial-stage">
          <div className="editorial-stage-top"><span>FIELD NOTES / MM—001</span><span>PRIVATE CIRCULATION</span></div>
          <div className="editorial-paper paper-back"><span>THE CAMPUS<br/>IS FULL OF<br/>UNWRITTEN<br/>STORIES.</span><i>01—04</i></div>
          <div className="editorial-paper paper-front">
            <div className="editorial-card-head"><span>SUBJECT FILE</span><b>NO. 014</b></div>
            <div className="editorial-portrait"><div className="portrait-disc"/><div className="portrait-cutout">?</div><span>IDENTITY<br/>WITHHELD</span></div>
            <div className="editorial-card-foot"><div><small>KNOWN AS</small><strong>Velvet<br/>Comet</strong></div><div><small>LAST SEEN</small><b>NEAR THE<br/>LIBRARY</b></div></div>
            <div className="editorial-card-stamp">UN<br/>KNOWN</div>
          </div>
          <div className="editorial-note"><span>CLUE / 01</span><b>Has a playlist for a moment that hasn't happened yet.</b><i>↗</i></div>
          <div className="editorial-side-index">NOT A PROFILE.<br/>A FIRST IMPRESSION.</div>
          <div className="editorial-stage-bottom"><span>FIG. 01 — ANONYMOUS BY DESIGN</span><span>31° / 76°</span></div>
        </div>
      </div>
      <div className="hero-bottomline"><span>SCROLL TO DECODE <ArrowDownRight size={13}/></span><span>CONNECTIONS WITHOUT THE PERFORMANCE.</span><span>MM—001</span></div>
    </section>

    <section className="transmission-strip">
      <span className="transmission-tag"><Radio size={14}/> INCOMING TRANSMISSION</span>
      <p>“{transmissions[transmission]}”</p>
      <button onClick={()=>setTransmission(t=>(t+1)%transmissions.length)} aria-label="Next transmission"><ArrowRight size={17}/></button>
    </section>

    <section className="protocol-section" id="protocol">
      <div className="section-meta"><span>01 / THE PROTOCOL</span><span>THREE STEPS. NO SCRIPT.</span></div>
      <div className="protocol-heading"><h2>BE A PERSON.<br/><em>NOT A PROFILE.</em></h2><p>We turned meeting people into a low-stakes campus adventure. Curiosity does the heavy lifting. You keep control of the reveal.</p></div>
      <div className="protocol-grid">
        <article><span className="protocol-number">A—01</span><div className="protocol-icon"><Fingerprint/></div><h3>Choose your cover.</h3><p>Pick an alias and build a tiny personality signal. Your real name stays out of the room.</p><span className="protocol-foot">ALIAS FIRST / ALWAYS</span></article>
        <article><span className="protocol-number">A—02</span><div className="protocol-icon"><ScanLine/></div><h3>Follow the signal.</h3><p>Find people through odd questions, shared interests and campus quests—not a face-rating contest.</p><span className="protocol-foot">VIBES OVER VISUALS</span></article>
        <article><span className="protocol-number">A—03</span><div className="protocol-icon"><LockKeyhole/></div><h3>Unlock together.</h3><p>A mutual signal opens the next step. Real identities are revealed only when both people agree.</p><span className="protocol-foot">TWO YESSES / ONE REVEAL</span></article>
      </div>
    </section>

    <section className="archive-section" id="archive">
      <div className="archive-top"><div><span className="section-meta">02 / THE ANONYMOUS ARCHIVE</span><h2>THREE FILES.<br/><em>ZERO CONTEXT.</em></h2></div><p>These are fictional sample identities. Tap through the files. The clue is all you get.</p></div>
      <div className="archive-layout">
        <div className="archive-list">{files.map((f,i)=><button key={f.id} className={file===i?"archive-tab active":"archive-tab"} onClick={()=>{setFile(i);setClue(false)}}><span>{f.id}</span><b>{f.code}</b><span>{file===i?"OPEN ↗":"SEALED"}</span></button>)}</div>
        <article className={"dossier-card dossier-"+active.color}>
          <div className="dossier-top"><span>PERSONA DOSSIER / {active.code}</span><span>REDACTED COPY</span></div>
          <div className="dossier-visual"><div className="dossier-orbit"/><div className="dossier-symbol">{["✳","⌁","◈"][file]}</div><div className="dossier-redaction">[ IDENTITY<br/>REDACTED ]</div><span className="dossier-watermark">M/M</span></div>
          <div className="dossier-info"><span className="dossier-kicker">CURRENTLY UNIDENTIFIED</span><h3>{active.title}</h3><div className="dossier-tags">{active.tags.map(t=><span key={t}>#{t.replaceAll(" ","")}</span>)}</div></div>
          <div className="dossier-bottom"><button onClick={()=>setClue(v=>!v)}><Eye size={15}/> {clue?"HIDE EVIDENCE":"REVEAL ONE CLUE"}</button><span>{clue?active.clue:"••• ••• ••• •••"}</span></div>
        </article>
      </div>
    </section>

    <section className="side-quest-section">
      <div className="quest-orbit"><div className="quest-orbit-inner">?</div><span>QUEST / 001</span></div>
      <div className="quest-copy"><span className="section-meta">03 / SIDE QUESTS</span><h2>YOUR CAMPUS<br/>HAS <em>LORE.</em></h2><p>Not everything starts with a chat. Decode a clue. Find a hidden campus landmark. Answer a ridiculous question. Collect little moments with people who match your energy.</p><div className="quest-pills"><span>◉ CAMPUS QUESTS</span><span>✳ MINI GAMES</span><span>↗ SECRET ROOMS</span></div><button className="quest-preview" onClick={()=>setFrequency(v=>!v)}>{frequency?"SIGNAL LOCKED — DEMO PREVIEW":"TRY A 5-SECOND VIBE CHECK"} <Zap size={15}/></button>{frequency&&<div className="frequency-result">TRANSMISSION: Would you rather get lost in a new city or find a secret room in your own campus?</div>}</div>
    </section>

    <section className="network-section" id="network">
      <div className="section-meta"><span>04 / INSIDE THE NETWORK</span><span>MORE THAN A MATCH</span></div>
      <div className="network-heading"><h2>A WORLD OF<br/><em>WAYS TO CONNECT.</em></h2><p>Not every connection begins with a profile. Sometimes it begins with a question, a strange mission or a thought you thought was yours alone.</p></div>
      <div className="universe-invitation"><div><span>THE NEXT DIMENSION / MM—001</span><b>THE CAMPUS IS NOT A PLACE. IT IS A UNIVERSE OF PEOPLE.</b></div><Link href="/universe">ENTER THE FULL UNIVERSE <ArrowRight size={16}/></Link></div><div className="network-feature-grid">
        <article className="network-feature feature-map"><span>01 / DISCOVERY</span><b>✳</b><h3>The Signal Map</h3><p>Explore a constellation of shared interests and unexpected people.</p><Link href="/enter">ENTER THE MAP ↗</Link></article>
        <article className="network-feature feature-time"><span>02 / RITUAL</span><b>11:11</b><h3>The daily transmission</h3><p>One question. A campus full of different answers.</p><Link href="/enter">CATCH THE SIGNAL ↗</Link></article>
        <article className="network-feature feature-notes"><span>03 / EXPRESSION</span><b>✎</b><h3>The Observatory</h3><p>Anonymous thoughts, creative invitations and small truths.</p><Link href="/enter">READ THE NOTES ↗</Link></article>
        <article className="network-feature feature-pulse"><span>04 / COMMUNITY</span><b>↗</b><h3>Campus Pulse</h3><p>See what the community is curious about this week.</p><Link href="/enter">FEEL THE PULSE ↗</Link></article>
        <article className="network-feature feature-reveal"><span>05 / CONSENT</span><b>02</b><h3>The Reveal Room</h3><p>Two independent yeses. One deliberate next step.</p><Link href="/enter">UNDERSTAND THE RULES ↗</Link></article><article className="network-feature feature-listening"><span>06 / CONVERSATION</span><b>◌</b><h3>The Listening Room</h3><p>Enter as an alias. Talk without exchanging identities.</p><Link href="/listening-room">ENTER A ROOM ↗</Link></article>
      </div>
    </section>

    <section className="privacy-section" id="privacy">
      <div className="privacy-heading"><Shield size={22}/><span>05 / THE NON-NEGOTIABLES</span></div><h2>MYSTERY IS A GAME.<br/><em>CONSENT IS NOT.</em></h2>
      <div className="privacy-grid"><div><b>01</b><h3>Alias by default.</h3><p>Your real identity is not public profile material.</p></div><div><b>02</b><h3>Mutual means mutual.</h3><p>No one-sided signal unlocks a private conversation.</p></div><div><b>03</b><h3>Reveal by choice.</h3><p>Both people must explicitly agree before identity reveal.</p></div><div><b>04</b><h3>Exit is always open.</h3><p>Block, report or leave. Safety beats engagement metrics.</p></div></div>
    </section>

    <section className="final-transmission"><div className="final-noise">M/M—001</div><span>END OF TRANSMISSION / BEGINNING OF SOMETHING</span><h2>DON'T BE<br/>A STRANGER<br/><em>FOREVER.</em></h2><button className="signal-primary" onClick={enter}>REQUEST ACCESS <ArrowRight size={17}/></button><p>FRONTEND PREVIEW · LOCAL DEMO · NO REAL MATCHING YET</p></section>
    <footer className="signal-footer"><a className="signal-brand" href="#"><span className="signal-brand-icon"><Orbit size={18}/></span><span>M/M<span className="brand-slash">_</span></span></a><span>MADE FOR THE CURIOUS. BUILT AROUND CONSENT.</span><span>© MYSTERY MATCH / 2026</span></footer>
  </main>;
}
