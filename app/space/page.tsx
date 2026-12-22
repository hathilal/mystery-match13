"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowRight, ArrowLeft, AudioLines, Brain, Check, ChevronRight,
  Compass, Eye, Fingerprint, Gamepad2, Heart, LockKeyhole, MessageCircle,
  Orbit, Radio, RefreshCw, ScanLine, Send, ShieldCheck, Sparkles, Swords,
  Users, X, Zap
} from "lucide-react";

type Person = {
  id: string; alias: string; archetype: string; bio: string; interests: string[];
  intentions: string[]; energy: string; humour: string; social: string; clue: string;
  symbol: string; color: string;
};
const PEOPLE: Person[] = [
  {id:"MM-021",alias:"VelvetComet",archetype:"The midnight thinker",bio:"Collects tiny moments, big questions and songs that sound like 2 AM.",interests:["Music","Books","Photography","Travel"],intentions:["Make friends","Deep conversations","Explore campus"],energy:"Night owl",humour:"Dry & witty",social:"Small circles",clue:"Has a playlist for a situation that hasn't happened yet.",symbol:"☾",color:"mint"},
  {id:"MM-034",alias:"PixelGhost",archetype:"The chaos curator",bio:"Will absolutely send a meme instead of a normal greeting.",interests:["Gaming","Memes","Movies & series","Tech"],intentions:["Make friends","Gaming buddy","Explore campus"],energy:"Flexible",humour:"Chaotic",social:"Big groups",clue:"Can turn a cancelled plan into the best story of the week.",symbol:"✳",color:"blue"},
  {id:"MM-018",alias:"QuietOrbit",archetype:"The quiet competitor",bio:"Low-key competitive. High-key invested in good conversations.",interests:["Gaming","Books","Tech","Movies & series"],intentions:["Study partner","Gaming buddy","Deep conversations"],energy:"Night owl",humour:"Dry & witty",social:"Small circles",clue:"Says they're not competitive. Keeps score anyway.",symbol:"◇",color:"pink"},
  {id:"MM-052",alias:"SolarStatic",archetype:"The curious explorer",bio:"Always has 17 tabs open and a plan to try something new.",interests:["Travel","Photography","Food","Music"],intentions:["Make friends","Explore campus","Deep conversations"],energy:"Early bird",humour:"Playful",social:"One-on-one",clue:"Keeps a list of places to visit after exams.",symbol:"✧",color:"amber"},
  {id:"MM-063",alias:"PaperSatellite",archetype:"The creative soul",bio:"Sketchbook in the bag, five unfinished playlists, zero regrets.",interests:["Art","Music","Books","Photography"],intentions:["Make friends","Deep conversations","Study partner"],energy:"Flexible",humour:"Playful",social:"One-on-one",clue:"Draws tiny aliens in the margins of serious notes.",symbol:"✎",color:"violet"}
];
const QUESTIONS = [
  {q:"A free evening appears. Your instinct?",opts:["Disappear into a book or playlist","Find friends and make a spontaneous plan","Build, learn or experiment with something","Go somewhere new, even without a plan"],key:"energy"},
  {q:"Your humour is closest to…",opts:["Dry, clever and slightly sarcastic","Chaotic memes and ridiculous bits","Warm, playful and silly","It depends on the company"],key:"humour"},
  {q:"A great conversation feels like…",opts:["Two people going unexpectedly deep","Laughing until the topic makes no sense","Trading ideas and learning something","Easy silence with no pressure"],key:"conversation"},
  {q:"Your ideal social setting?",opts:["A small circle with real conversation","A lively group doing something fun","One-on-one, no audience","A mix, depending on the day"],key:"social"}
];
const GAME_PROMPTS = [
  {q:"Pick a portal: where are we going?",a:["A midnight rooftop","A hidden arcade","An unexplored mountain trail"],truth:"There is no wrong portal. Explain your choice to your imaginary teammate."},
  {q:"Your co-op teammate makes a terrible plan. You…",a:["Commit to the chaos","Quietly make a better plan","Roast them, then help"],truth:"Your teamwork style says more than your score."},
  {q:"Choose your campus side quest.",a:["Find the best sunset spot","Start a spontaneous game","Exchange a book or playlist"],truth:"A tiny shared mission can be a better introduction than a bio."}
];

function overlap(a:string[],b:string[]){return a.filter(x=>b.includes(x)).length;}
function scorePerson(p:Person, interests:string[], intentions:string[], vibe:string, answers:Record<string,string>){
  const interest = interests.length ? overlap(interests,p.interests)/Math.max(interests.length,1) : .45;
  const intent = intentions.length ? overlap(intentions,p.intentions)/Math.max(intentions.length,1) : .5;
  const vibeMap:Record<string,string[]> = {
    "The quiet observer":["Small circles","One-on-one"],"The chaotic good":["Chaotic","Big groups"],
    "The midnight thinker":["Night owl","Dry & witty"],"The curious explorer":["Early bird","Flexible"],
    "The meme machine":["Chaotic","Playful"],"The low-key romantic":["One-on-one","Small circles"],
    "The competitive one":["Gaming","Dry & witty"],"The creative soul":["Playful","One-on-one"]
  };
  const vibeFit = vibeMap[vibe] ? (vibeMap[vibe].some(v=>[p.energy,p.humour,p.social].includes(v))?1:.48) : .55;
  const answerTargets:Record<string,string[]> = {
    energy:["Night owl","Big groups","Flexible","Early bird"],
    humour:["Dry & witty","Chaotic","Playful","Flexible"],
    conversation:["Deep conversations","Big groups","Tech","One-on-one"],
    social:["Small circles","Big groups","One-on-one","Flexible"]
  };
  const answerEntries=Object.entries(answers);
  const answerFit=answerEntries.length ? answerEntries.reduce((total,[key,value])=>{
    const q=QUESTIONS.find(item=>item.key===key);
    const optionIndex=q?.opts.indexOf(value) ?? -1;
    const target=answerTargets[key]?.[optionIndex];
    const profileSignals=[p.energy,p.humour,p.social,...p.intentions];
    return total+(target&&profileSignals.includes(target)?1:0);
  },0)/answerEntries.length : .5;
  return Math.round(interest*30 + intent*25 + vibeFit*20 + answerFit*25);
}

export default function Space(){
  const [tab,setTab]=useState("Radar");
  const [alias,setAlias]=useState("MoonlitFox");
  const [vibe,setVibe]=useState("");
  const [interests,setInterests]=useState<string[]>(["Music","Gaming"]);
  const [intentions,setIntentions]=useState<string[]>(["Make friends"]);
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [qIndex,setQIndex]=useState(0);
  const [signals,setSignals]=useState<string[]>([]);
  const [mutuals,setMutuals]=useState<string[]>([]);
  const [blindStep,setBlindStep]=useState(0);
  const [blindAccepted,setBlindAccepted]=useState(false);
  const [gameIndex,setGameIndex]=useState(0);
  const [gameChoice,setGameChoice]=useState("");
  const [menu,setMenu]=useState(false);
  const [showClue,setShowClue]=useState(false);
  const [loaded,setLoaded]=useState(false);

  useEffect(()=>{
    try{
      const a=localStorage.getItem("mm_alias");if(a)setAlias(a);
      const v=localStorage.getItem("mm_vibe");if(v)setVibe(v);
      const i=localStorage.getItem("mm_interests");if(i)setInterests(JSON.parse(i));
      const n=localStorage.getItem("mm_intentions");if(n)setIntentions(JSON.parse(n));
      const s=localStorage.getItem("mm_signals");if(s)setSignals(JSON.parse(s));
      const m=localStorage.getItem("mm_mutuals");if(m)setMutuals(JSON.parse(m));
      const ans=localStorage.getItem("mm_answers");if(ans)setAnswers(JSON.parse(ans));
    }catch{} finally{setLoaded(true);}
  },[]);
  useEffect(()=>{if(loaded){localStorage.setItem("mm_signals",JSON.stringify(signals));localStorage.setItem("mm_mutuals",JSON.stringify(mutuals));localStorage.setItem("mm_answers",JSON.stringify(answers));}},[signals,mutuals,answers,loaded]);

  const ranked=useMemo(()=>PEOPLE.map(p=>({...p,score:scorePerson(p,interests,intentions,vibe,answers)})).sort((a,b)=>b.score-a.score),[interests,intentions,vibe,answers]);
  const nav=[{name:"Radar",icon:Compass},{name:"Match lab",icon:Brain},{name:"Blind link",icon:ScanLine},{name:"Side quests",icon:Gamepad2},{name:"Your signals",icon:Heart},{name:"Connections",icon:MessageCircle}];
  const setAnswer=(key:string,value:string)=>setAnswers(old=>({...old,[key]:value}));
  const sendSignal=(id:string)=>setSignals(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  const previewMutual=(id:string)=>{if(!mutuals.includes(id))setMutuals(old=>[...old,id]);};
  const current=ranked[0];
  const go=(name:string)=>{setTab(name);setMenu(false);};
  const headings:Record<string,string>={Radar:"The radar", "Match lab":"Tune your signal","Blind link":"The blind connection","Side quests":"Play your way","Your signals":"Signals in the dark",Connections:"Your connections"};
  return <main className="space-shell mm-engine">
    <aside className={menu?"sidebar open":"sidebar"}>
      <Link href="/" className="brand"><span className="brand-mark"><Orbit size={18}/></span>MYSTERY<span className="brand-light">MATCH</span></Link>
      <div className="side-label">THE EXPERIMENT / 001</div>
      <div className="side-nav">{nav.map(n=><button key={n.name} className={tab===n.name?"side-link current":"side-link"} onClick={()=>go(n.name)}><n.icon size={16}/>{n.name}{n.name==="Your signals"&&signals.length>0&&<small>{signals.length}</small>}{n.name==="Connections"&&mutuals.length>0&&<small>{mutuals.length}</small>}</button>)}</div>
      <div className="side-divider"/>
      <div className="side-label">YOUR CLASSIFIED ID</div>
      <div className="alias-card"><div className="alias-avatar">✳</div><div><b>{alias}</b><span>IDENTITY / SEALED</span></div><ShieldCheck size={16}/></div>
      <div className="side-bottom"><div className="privacy-mini"><LockKeyhole size={16}/><span><b>Consent is the key.</b><br/>No reveal without two yeses.</span></div><Link href="/" className="side-link"><ArrowLeft size={16}/>Exit experiment</Link></div>
    </aside>
    <section className="space-main">
      <header className="space-topbar"><button className="mobile-menu" onClick={()=>setMenu(!menu)}><Orbit/></button><div><span className="top-kicker">CAMPUS NETWORK / LOCAL PREVIEW</span><h1>{headings[tab]}</h1></div><div className="top-right"><span className="online-status"/> DEMO ENVIRONMENT <span className="top-avatar">M</span></div></header>
      <div className="space-content">
        {tab==="Radar"&&<div className="engine-page">
          <div className="engine-welcome"><div><div className="engine-eyebrow"><Radio size={14}/> SIGNAL FOUND / YOUR ORBIT IS ACTIVE</div><h2>People are not<br/><em>puzzle pieces.</em></h2><p>They are whole universes. Start with shared signals, then discover what makes someone unexpectedly interesting.</p></div><div className="radar-graphic"><div className="radar-circle r1"/><div className="radar-circle r2"/><div className="radar-circle r3"/><div className="radar-sweep"/><span>SCAN / 360°</span><i>✳</i></div></div>
          <div className="engine-section-head"><div><span>01 / COMPATIBILITY RADAR</span><h3>Your strongest signals</h3></div><span>DEMO PROFILES · {ranked.length} FILES</span></div>
          <div className="match-grid">{ranked.slice(0,3).map((p,i)=><article className="match-tile" key={p.id}><div className={"match-art match-"+p.color}><span className="match-art-index">FILE / {p.id}</span><b>{p.symbol}</b><span className="match-art-seal">IDENTITY<br/>SEALED</span></div><div className="match-tile-body"><div className="match-tile-top"><span>COMPATIBILITY INDICATOR</span><b>{p.score}%</b></div><div className="match-meter"><i style={{width:p.score+"%"}}/></div><span className="match-archetype">{p.archetype}</span><h3>{p.alias}</h3><p>{p.bio}</p><div className="match-tags">{p.interests.slice(0,3).map(t=><span key={t}>{t}</span>)}</div><div className="match-clue"><Sparkles size={14}/>{p.clue}</div><div className="match-actions"><button className="engine-secondary" onClick={()=>{setShowClue(!showClue)}}><Eye size={14}/> {showClue?"Close clue":"Inspect clue"}</button><button className={signals.includes(p.id)?"engine-sent":"engine-primary"} onClick={()=>sendSignal(p.id)}>{signals.includes(p.id)?"Signal sent":"Send signal"} <Heart size={14}/></button></div>{showClue&&<div className="clue-expanded">FILE NOTE: {p.clue} / This profile is fictional demo content.</div>}</div></article>)}</div>
          <div className="engine-note"><ShieldCheck size={17}/><span><b>How this works:</b> Scores are illustrative demo recommendations from your onboarding choices and Match Lab answers. They are not scientific predictions. Real student profiles and mutual signals require the backend.</span></div>
        </div>}

        {tab==="Match lab"&&<div className="engine-page lab-page"><div className="engine-eyebrow"><Brain size={14}/> PERSONALITY CALIBRATION / 04 QUESTIONS</div><h2>Make your signal<br/><em>more you.</em></h2><p className="engine-lead">Four quick scenarios help the demo engine rank profiles. There are no correct answers. You can change them whenever you want.</p><div className="lab-progress"><span style={{width:(Object.keys(answers).length/QUESTIONS.length*100)+"%"}}/></div><div className="lab-card"><div className="lab-card-top"><span>QUESTION {String(qIndex+1).padStart(2,"0")} / 04</span><span>{Object.keys(answers).length} ANSWERED</span></div><h3>{QUESTIONS[qIndex].q}</h3><div className="lab-options">{QUESTIONS[qIndex].opts.map((opt,i)=><button key={opt} className={answers[QUESTIONS[qIndex].key]===opt?"lab-option chosen":"lab-option"} onClick={()=>setAnswer(QUESTIONS[qIndex].key,opt)}><span>0{i+1}</span>{opt}{answers[QUESTIONS[qIndex].key]===opt&&<Check size={16}/>}</button>)}</div><div className="lab-controls"><button className="engine-secondary" disabled={qIndex===0} onClick={()=>setQIndex(x=>Math.max(0,x-1))}><ArrowLeft size={14}/> Previous</button><button className="engine-primary" onClick={()=>setQIndex(x=>(x+1)%QUESTIONS.length)}>{qIndex===QUESTIONS.length-1?"Review again":"Next question"} <ArrowRight size={14}/></button></div></div><div className="engine-note"><Zap size={16}/><span>Your answers are saved in this browser only. They change the recommendation order; no server matching happens in this preview.</span></div><button className="engine-text-button" onClick={()=>go("Radar")}>View updated radar <ArrowRight size={14}/></button></div>}

        {tab==="Blind link"&&<div className="engine-page blind-page"><div className="engine-eyebrow"><LockKeyhole size={14}/> BLIND CONNECTION PROTOCOL / 001</div><h2>A connection<br/>without the <em>cover.</em></h2><p className="engine-lead">A guided, anonymous introduction. In the real product, both people must independently opt in before a room is created. This preview walks through a fictional scenario.</p><div className="blind-room"><div className="blind-room-top"><span>ROOM / NO FACE NO NAME</span><span>● SIMULATED</span></div><div className="blind-stage"><div className="blind-avatar">?</div><div className="blind-link-line"><span/><Orbit size={22}/><span/></div><div className="blind-avatar">✳</div></div>{blindStep===0&&<><span className="blind-kicker">AN INVITATION FROM THE UNKNOWN</span><h3>Someone's answers overlap with yours.</h3><p>They chose a similar social pace and share a few interests. Their identity remains sealed. Want to try a five-question room?</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>setBlindStep(3)}>Not now</button><button className="engine-primary" onClick={()=>{setBlindAccepted(true);setBlindStep(1)}}>Accept the room <ArrowRight size={15}/></button></div></>}{blindStep===1&&<><span className="blind-kicker">ROOM OPEN / QUESTION 01</span><h3>What's a tiny thing you could talk about for 20 minutes?</h3><p>In a live version, both participants answer independently and choose what to share.</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>setBlindStep(3)}>Leave room</button><button className="engine-primary" onClick={()=>setBlindStep(2)}>Continue preview <ArrowRight size={15}/></button></div></>}{blindStep===2&&<><span className="blind-kicker">ROOM COMPLETE / DEMO</span><h3>Conversation potential detected.</h3><p>This is where a real service would offer both people the choice to continue anonymously. No identity is revealed automatically.</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>{setBlindStep(0);setBlindAccepted(false)}}>Restart</button><button className="engine-primary" onClick={()=>go("Radar")}>Explore people <ArrowRight size={15}/></button></div></>}{blindStep===3&&<><span className="blind-kicker">ROOM CLOSED</span><h3>No pressure. Your orbit is still yours.</h3><p>You can return to discovery whenever you want.</p><button className="engine-primary" onClick={()=>setBlindStep(0)}>Try again</button></>}</div><div className="engine-note"><ShieldCheck size={17}/><span>Real blind rooms must require two verified, independent opt-ins, block/report controls, and an immediate exit. This preview does not connect two students.</span></div></div>}

        {tab==="Side quests"&&<div className="engine-page quest-page"><div className="engine-eyebrow"><Gamepad2 size={14}/> SIDE QUESTS / CO-OP MODE</div><h2>Do something<br/><em>unexpected.</em></h2><p className="engine-lead">Shared activities create a natural reason to interact. Choose a tiny quest and see the conversation prompt it unlocks.</p><div className="quest-card"><div className="quest-card-top"><span>MINI QUEST / {String(gameIndex+1).padStart(2,"0")}</span><span>SOLO PREVIEW</span></div><div className="quest-symbol">{["⌁","✳","◈"][gameIndex]}</div><h3>{GAME_PROMPTS[gameIndex].q}</h3><div className="quest-choices">{GAME_PROMPTS[gameIndex].a.map((a,i)=><button className={gameChoice===a?"quest-choice picked":"quest-choice"} key={a} onClick={()=>setGameChoice(a)}><span>0{i+1}</span>{a}{gameChoice===a&&<Check size={15}/>}</button>)}</div>{gameChoice&&<div className="quest-result"><Sparkles size={16}/><span>{GAME_PROMPTS[gameIndex].truth}</span></div>}<div className="quest-controls"><button className="engine-secondary" onClick={()=>{setGameIndex(i=>(i+1)%GAME_PROMPTS.length);setGameChoice("")}}><RefreshCw size={14}/> New quest</button><span>XP IS FOR FUN / NO LEADERBOARD YET</span></div></div><div className="quest-types"><div><Users size={17}/><b>CO-OP</b><span>Two-person challenges</span></div><div><Radio size={17}/><b>TRANSMISSIONS</b><span>Anonymous prompt swaps</span></div><div><Zap size={17}/><b>HIDDEN TASKS</b><span>Campus mini missions</span></div></div><div className="engine-note"><LockKeyhole size={17}/><span>These are solo frontend previews. Multiplayer rooms, location-aware quests and moderation will be built with the backend.</span></div></div>}

        {tab==="Your signals"&&<div className="engine-page"><div className="engine-eyebrow"><Heart size={14}/> OUTGOING SIGNALS / PRIVATE TO YOU</div><h2>You made the<br/><em>first move.</em></h2><p className="engine-lead">These are the mystery files you've signalled. A one-sided signal never opens a conversation.</p><div className="signal-stack">{ranked.filter(p=>signals.includes(p.id)).map(p=><div className="signal-row" key={p.id}><div className={"signal-symbol signal-"+p.color}>{p.symbol}</div><div><b>{p.alias}</b><span>{p.archetype} / {p.id}</span></div><span className="signal-status">WAITING FOR MUTUAL SIGNAL</span><button onClick={()=>sendSignal(p.id)} aria-label="Withdraw signal"><X size={16}/></button></div>)}{signals.length===0&&<div className="engine-empty"><Heart size={24}/><b>No outgoing signals.</b><span>Browse the radar and follow a signal when it feels right.</span><button className="engine-primary" onClick={()=>go("Radar")}>Open radar <ArrowRight size={14}/></button></div>}</div><div className="engine-note"><ShieldCheck size={17}/><span>Signals are saved locally in this demo. No other student receives them.</span></div></div>}

        {tab==="Connections"&&<div className="engine-page"><div className="engine-eyebrow"><MessageCircle size={14}/> MUTUAL CONNECTIONS / LOCKED SPACE</div><h2>Two signals.<br/><em>One possibility.</em></h2><p className="engine-lead">Only mutual interest belongs here. For this frontend preview, you can simulate a mutual response to inspect the match-reveal experience.</p><div className="connection-list">{mutuals.map(id=>{const p=PEOPLE.find(x=>x.id===id)!;return <article className="connection-card" key={id}><div className={"signal-symbol signal-"+p.color}>{p.symbol}</div><div className="connection-copy"><span>MUTUAL SIGNAL / DEMO</span><b>{p.alias}</b><small>{p.archetype}</small></div><span className="mutual-pill"><Check size={12}/> MUTUAL</span><button className="engine-secondary" onClick={()=>alert("Demo only: private chat will be connected after Supabase authentication, authorization and real mutual matching are implemented.")}>Preview chat <MessageCircle size={14}/></button></article>})}{mutuals.length===0&&<div className="engine-empty"><LockKeyhole size={24}/><b>No mutual connections yet.</b><span>In a real deployment, this list only fills after both students independently send a signal.</span><button className="engine-primary" onClick={()=>go("Radar")}>Discover people <ArrowRight size={14}/></button></div>}</div><div className="demo-sim-panel"><div><span>DEVELOPER PREVIEW TOOL</span><b>Simulate a mutual response</b><small>This is not a real match or notification.</small></div><select value="" onChange={e=>e.target.value&&previewMutual(e.target.value)}><option value="">Choose a demo profile…</option>{PEOPLE.filter(p=>!mutuals.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.alias}</option>)}</select></div><div className="engine-note"><ShieldCheck size={17}/><span>Real matching requires server-side mutual-signal checks. This demo switch is for previewing UI only and must not ship as a live matching feature.</span></div></div>}
      </div>
      <footer className="space-footer"><span>✳ M/M — CAMPUS MYSTERY EXPERIMENT</span><span>LOCAL FRONTEND DEMO / NOT LIVE MATCHING</span></footer>
    </section>
  </main>;
}
