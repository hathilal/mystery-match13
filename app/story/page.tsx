"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowLeft, Brain, LockKeyhole, ShieldCheck, Sparkles } from "lucide-react";

export default function StoryPage() {
  const [story,setStory]=useState("");
  const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);
  const [submitted,setSubmitted]=useState(false);
  const [message,setMessage]=useState("");
  const [error,setError]=useState("");
  const [matches,setMatches]=useState<Array<{alias:string;score:number;explanation:{shared_signals?:string[];conversation_starters?:string[];caution?:string}}>>([]);
  const [analysing,setAnalysing]=useState(false);

  async function submitStory(){
    setBusy(true);setError("");setMessage("");
    try{
      const response=await fetch("/api/stories/submit",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({story,matchingConsent:consent})});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not submit story.");
      setSubmitted(true);setMessage(result.message);
    }catch(e){setError(e instanceof Error?e.message:"Submission failed.");}
    finally{setBusy(false);}
  }

  async function analyse(){
    setAnalysing(true);setError("");setMessage("");
    try{
      const response=await fetch("/api/matches/analyze",{method:"POST"});
      const result=await response.json();
      if(!response.ok)throw new Error(result.error||"Could not analyse stories.");
      setMatches(result.matches||[]);setMessage(result.message);
    }catch(e){setError(e instanceof Error?e.message:"Analysis failed.");}
    finally{setAnalysing(false);}
  }

  return <main className="onboard-page">
    <header className="onboard-nav"><Link href="/" className="brand"><span className="brand-mark">✳</span> MYSTERY<span className="brand-light">MATCH</span></Link><span className="onboard-step">YOUR STORY / PRIVATE FILE</span></header>
    <div className="onboard-wrap"><section className="onboard-panel">
      <div className="eyebrow"><Sparkles size={14}/> STORY-LED DISCOVERY / NOT A PROFILE CHECKLIST</div>
      {!submitted?<>
        <h1>Tell us your<br/><em>unwritten story.</em></h1>
        <p className="onboard-intro">Skip the perfect bio. Tell us what you enjoy, what you are curious about, what kind of people you want around, and the small things that make a good day.</p>
        <label className="field-label">YOUR STORY / 120–5,000 CHARACTERS</label>
        <textarea className="alias-input" style={{minHeight:220,resize:"vertical",lineHeight:1.65}} maxLength={5000} value={story} onChange={e=>setStory(e.target.value)} placeholder="A few things about me… I can lose hours talking about… Lately I want to try… A good connection for me feels like…"/>
        <div className="selection-count">{story.trim().length} / 5,000 characters · Avoid phone numbers, addresses, passwords and details you would not share with an AI service.</div>
        <label className="adult-gate"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>I understand my story will be processed by an external AI provider to compare it with other verified, opted-in campus stories. I can withdraw from matching later.</span></label>
        <div className="privacy-callout"><LockKeyhole size={17}/><span><b>Your full story is private.</b> Other students do not receive it. They only see a short match explanation and suggested conversation starters after analysis.</span></div>
        <button className="primary" disabled={busy||story.trim().length<120||!consent} onClick={submitStory}>{busy?"Saving privately…":"Submit story & join the queue"} <ArrowRight size={16}/></button>
      </>:<>
        <h1>Your story is<br/><em>in the signal pool.</em></h1>
        <p className="onboard-intro">Your story waits until other verified students submit stories and opt in. You can ask the matching engine to compare the currently eligible pool.</p>
        <div className="privacy-callout"><ShieldCheck size={17}/><span><b>Queue status:</b> waiting for eligible stories. No match is guaranteed, and your story is not public.</span></div>
        <button className="primary" disabled={analysing} onClick={analyse}>{analysing?"Analysing eligible stories…":"Analyse available matches"} <Brain size={16}/></button>
        {matches.map((m,i)=><article key={m.alias+i} className="identity-ticket" style={{marginTop:16}}><span>PRIVATE MATCH SUGGESTION / {m.score}% SIGNAL FIT</span><strong>{m.alias}</strong><small>{m.explanation.shared_signals?.join(" · ")||"Shared connection signals"}</small>{m.explanation.conversation_starters?.length?<p>{m.explanation.conversation_starters.join(" / ")}</p>:null}</article>)}
        <Link className="back-btn" href="/space"><ArrowLeft size={16}/> Return to mystery space</Link>
      </>}
      {message&&<p className="selection-count">{message}</p>}
      {error&&<p role="alert" className="selection-count" style={{color:"#b04436"}}>{error}</p>}
      <div className="onboard-foot"><span><Brain size={12}/> AI SUGGESTS / YOU DECIDE</span><span>{story.trim().length} CHARS</span></div>
    </section></div>
  </main>;
}
