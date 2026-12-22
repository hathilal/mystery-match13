"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Activity, ArrowRight, ArrowLeft, AudioLines, Brain, Check, ChevronRight,
  Compass, Eye, Fingerprint, Gamepad2, Heart, LockKeyhole, MessageCircle,
  Orbit, Radio, RefreshCw, ScanLine, Send, ShieldCheck, Sparkles, Swords,
  Users, X, Zap, Map, Clock3, SlidersHorizontal, CheckCircle2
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
  const [blockedProfiles,setBlockedProfiles]=useState<string[]>([]);
  const [reportedProfiles,setReportedProfiles]=useState<string[]>([]);
  const [mutuals,setMutuals]=useState<string[]>([]);
  const [blindStep,setBlindStep]=useState(0);
  const [blindAccepted,setBlindAccepted]=useState(false);
  const [gameIndex,setGameIndex]=useState(0);
  const [gameChoice,setGameChoice]=useState("");
  const [menu,setMenu]=useState(false);
  const [expandedClue,setExpandedClue]=useState<string|null>(null);
  const [loaded,setLoaded]=useState(false);
  const [selectedSignal,setSelectedSignal]=useState("MM-021");
  const [mapFilter,setMapFilter]=useState("Everyone");
  const [mapSort,setMapSort]=useState("closest");
  const [showMapLabels,setShowMapLabels]=useState(true);
  const [transmissionAnswer,setTransmissionAnswer]=useState("");
  const [transmissionSent,setTransmissionSent]=useState(false);
  const [transmissionPrompt,setTransmissionPrompt]=useState(0);
  const [transmissionHistory,setTransmissionHistory]=useState<string[]>([]);
  const [confession,setConfession]=useState("");
  const [confessions,setConfessions]=useState([
    {id:"C-01",text:"I wish there were more people who wanted to make things just for the joy of it.",tag:"CREATIVE LONELINESS",replies:12},
    {id:"C-02",text:"Looking for a teammate who takes silly side quests way too seriously.",tag:"OPEN INVITATION",replies:8},
    {id:"C-03",text:"Sometimes the best part of a day is a conversation you didn't plan.",tag:"SMALL MOMENT",replies:19}
  ]);
  const [revealPersonId,setRevealPersonId]=useState("MM-021");
  const [revealSelfConsent,setRevealSelfConsent]=useState(false);
  const [revealOtherConsent,setRevealOtherConsent]=useState(false);
  const [pulseCategory,setPulseCategory]=useState("All signals");
  const [missionId,setMissionId]=useState(0);
  const [missionPhase,setMissionPhase]=useState(0);
  const [missionChoice,setMissionChoice]=useState("");
  const [missionPartnerChoice,setMissionPartnerChoice]=useState("");
  const [missionComplete,setMissionComplete]=useState(false);

  useEffect(()=>{
    try{
      const a=localStorage.getItem("mm_alias");if(a)setAlias(a);
      const v=localStorage.getItem("mm_vibe");if(v)setVibe(v);
      const i=localStorage.getItem("mm_interests");if(i)setInterests(JSON.parse(i));
      const n=localStorage.getItem("mm_intentions");if(n)setIntentions(JSON.parse(n));
      const s=localStorage.getItem("mm_signals");if(s)setSignals(JSON.parse(s));
      const m=localStorage.getItem("mm_mutuals");if(m)setMutuals(JSON.parse(m));
      const b=localStorage.getItem("mm_blocked");if(b)setBlockedProfiles(JSON.parse(b));
      const ans=localStorage.getItem("mm_answers");if(ans)setAnswers(JSON.parse(ans));
    }catch{} finally{setLoaded(true);}
  },[]);
  useEffect(()=>{if(loaded){localStorage.setItem("mm_signals",JSON.stringify(signals));localStorage.setItem("mm_mutuals",JSON.stringify(mutuals));localStorage.setItem("mm_answers",JSON.stringify(answers));localStorage.setItem("mm_blocked",JSON.stringify(blockedProfiles));}},[signals,mutuals,answers,blockedProfiles,loaded]);

  const ranked=useMemo(()=>PEOPLE.filter(p=>!blockedProfiles.includes(p.id)).map(p=>({...p,score:scorePerson(p,interests,intentions,vibe,answers)})).sort((a,b)=>b.score-a.score),[interests,intentions,vibe,answers,blockedProfiles]);
  const nav=[
    {name:"Signal map",icon:Map},{name:"Radar",icon:Compass},{name:"Match lab",icon:Brain},
    {name:"11:11 transmission",icon:Clock3},{name:"Mystery missions",icon:Gamepad2},
    {name:"Confession observatory",icon:Eye},{name:"Campus pulse",icon:Activity},
    {name:"Blind link",icon:ScanLine},{name:"Your signals",icon:Heart},
    {name:"Reveal room",icon:Fingerprint},{name:"Connections",icon:MessageCircle}
  ];
  const setAnswer=(key:string,value:string)=>setAnswers(old=>({...old,[key]:value}));
  const sendSignal=(id:string)=>setSignals(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id]);
  const blockProfile=(id:string)=>{setBlockedProfiles(old=>old.includes(id)?old:[...old,id]);setSignals(old=>old.filter(x=>x!==id));};
  const reportProfile=(id:string)=>setReportedProfiles(old=>old.includes(id)?old:[...old,id]);
  const previewMutual=(id:string)=>{if(!mutuals.includes(id))setMutuals(old=>[...old,id]);};
  const current=ranked[0];
  const go=(name:string)=>{setTab(name);setMenu(false);};
  const headings:Record<string,string>={
    "Signal map":"The signal map",Radar:"The radar","Match lab":"Tune your signal",
    "11:11 transmission":"The 11:11 transmission","Mystery missions":"Your next side quest",
    "Confession observatory":"The confession observatory","Campus pulse":"The campus pulse",
    "Blind link":"The blind connection","Your signals":"Signals in the dark",
    "Reveal room":"The identity reveal","Connections":"Your connections"
  };
  const selectedPerson=ranked.find(p=>p.id===selectedSignal)??{...PEOPLE[0],score:0};
  const mapPeople=useMemo(()=>{
    const filtered=ranked.filter(p=>mapFilter==="Everyone"||p.interests.includes(mapFilter)||p.intentions.includes(mapFilter));
    return mapSort==="closest"?[...filtered].sort((a,b)=>b.score-a.score):[...filtered].sort((a,b)=>a.alias.localeCompare(b.alias));
  },[ranked,mapFilter,mapSort]);
  const transmissionPrompts=[
    "What is one thing you wish people understood about you without having to explain it?",
    "What tiny moment from this week would you replay if you could?",
    "What is something you want to learn, but have not found the right person to learn it with?",
    "What is an opinion you hold that sounds strange until you explain it?"
  ];
  const missions=[
    {name:"THE ROOFTOP THEORY",type:"TWO-MIND CHALLENGE",time:"8 MIN",brief:"Build the most convincing argument for a ridiculous theory.",steps:["Choose a ridiculous theory","Each teammate adds evidence","Agree on a final 20-second pitch"],choices:["The moon is a giant night-light","Pigeons are campus administrators","Exams are a social experiment"],partner:["Add a plot twist","Find a fake scientific fact","Deliver the dramatic conclusion"]},
    {name:"THE SOUNDTRACK SWAP",type:"CREATIVE CO-OP",time:"6 MIN",brief:"Pick a song for a moment that has not happened yet.",steps:["Choose a future moment","Pick a soundtrack mood","Create a one-line movie title"],choices:["First day in a new city","Unexpected victory","A perfect ordinary evening"],partner:["Choose the opening scene","Name the film","Write the closing line"]},
    {name:"THE CAMPUS DETECTIVES",type:"CLUE COLLABORATION",time:"10 MIN",brief:"Solve a fictional campus mystery by combining two clues.",steps:["Read the first clue","Combine two interpretations","Reveal your team theory"],choices:["A missing library bookmark","A mysterious chalk symbol","A playlist left in the lab"],partner:["Question the obvious answer","Connect an unlikely clue","Make the final deduction"]}
  ];
  const revealPerson=PEOPLE.find(p=>p.id===revealPersonId)??PEOPLE[0];
  const submitConfession=()=>{
    const clean=confession.trim().replace(/\s+/g," ");
    if(!clean)return;
    setConfessions(old=>[{id:"LOCAL-"+String(old.length+1),text:clean,tag:"YOUR LOCAL NOTE",replies:0},...old]);
    setConfession("");
  };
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
        {tab==="Signal map"&&<div className="engine-page signal-map-page">
          <div className="engine-eyebrow"><Map size={14}/> THE CAMPUS CONSTELLATION / ABSTRACT DISCOVERY</div>
          <h2>Find your kind<br/>of <em>orbit.</em></h2>
          <p className="engine-lead">Explore a constellation of fictional demo identities. This is an abstract interest map, not a live campus map and never a location tracker.</p>
          <div className="map-control-deck">
            <div><span><SlidersHorizontal size={13}/> FILTER THE CONSTELLATION</span><div className="map-filter-row">{["Everyone","Music","Gaming","Photography","Tech","Deep conversations","Make friends"].map(x=><button key={x} className={mapFilter===x?"active":""} onClick={()=>setMapFilter(x)}>{x}</button>)}</div></div>
            <label>ORDER <select value={mapSort} onChange={e=>setMapSort(e.target.value)}><option value="closest">Closest signal fit</option><option value="alpha">Alias A–Z</option></select></label>
            <button className="map-label-toggle" onClick={()=>setShowMapLabels(x=>!x)}>{showMapLabels?"Hide":"Show"} node labels</button>
          </div>
          <div className="constellation-layout">
            <div className="constellation-board" aria-label="Interactive constellation of fictional profiles">
              <div className="constellation-grid"/><div className="constellation-orbit orbit-a"/><div className="constellation-orbit orbit-b"/>
              <span className="constellation-label label-nw">CURIOSITY CLUSTER</span><span className="constellation-label label-se">SOCIAL FREQUENCY</span>
              <svg className="constellation-links" viewBox="0 0 600 470" preserveAspectRatio="none" aria-hidden="true"><path d="M110 130 L300 235 L490 120 M300 235 L100 360 M300 235 L500 355 M110 130 L500 355"/><path d="M490 120 L100 360" className="secondary-link"/></svg>
              {mapPeople.map(p=>{const i=PEOPLE.findIndex(x=>x.id===p.id);return <button key={p.id} className={"constellation-node node-"+i+(selectedSignal===p.id?" selected":"")} onClick={()=>setSelectedSignal(p.id)} aria-label={"Inspect "+p.alias}><span>{p.symbol}</span>{showMapLabels&&<small>{p.alias}</small>}</button>;})}
              <div className="constellation-center">M/M<br/><small>YOUR ORBIT</small></div>
              <div className="constellation-board-footer">{mapPeople.length} SIGNALS IN VIEW / {mapFilter.toUpperCase()}</div>
            </div>
            <article className="constellation-dossier"><span className="dossier-label">SIGNAL SELECTED / {selectedPerson.id}</span><div className={"constellation-emblem signal-"+selectedPerson.color}>{selectedPerson.symbol}</div><span className="match-archetype">{selectedPerson.archetype}</span><h3>{selectedPerson.alias}</h3><p>{selectedPerson.bio}</p><div className="match-tags">{selectedPerson.interests.map(x=><span key={x}>{x}</span>)}</div><div className="constellation-clue">CLUE / {selectedPerson.clue}</div><div className="map-why"><b>WHY THIS SIGNAL?</b><span>{overlap(interests,selectedPerson.interests)} shared interests · {overlap(intentions,selectedPerson.intentions)} shared intentions · {selectedPerson.score}% illustrative fit</span></div><div className="constellation-actions"><button className="engine-primary" onClick={()=>sendSignal(selectedPerson.id)}>{signals.includes(selectedPerson.id)?"Withdraw signal":"Send a quiet signal"} <Heart size={14}/></button><button className="engine-secondary" onClick={()=>blockProfile(selectedPerson.id)}>Hide profile</button><button className="engine-secondary" onClick={()=>reportProfile(selectedPerson.id)}>{reportedProfiles.includes(selectedPerson.id)?"Report preview noted":"Report preview"}</button></div><small>FICTIONAL PROFILE · FRONTEND DEMO · {reportedProfiles.includes(selectedPerson.id)?"LOCAL REPORT FLAGGED":""}</small></article>
          </div>
          <div className="engine-note"><ShieldCheck size={17}/><span>Future live maps will visualise shared interests and community clusters only. They will not expose anyone's physical position or movement.</span></div>
        </div>}

        {tab==="11:11 transmission"&&<div className="engine-page transmission-page">
          <div className="engine-eyebrow"><Clock3 size={14}/> A SHARED MOMENT / THE DAILY TRANSMISSION</div>
          <div className="transmission-clock">11<span>:</span>11 <i>PM</i></div>
          <h2>One question.<br/><em>Many universes.</em></h2>
          <p className="engine-lead">A daily campus ritual: one thoughtful prompt, answered anonymously. The real version can open opt-in introductions around interesting overlaps.</p>
          <article className="daily-question"><div className="transmission-question-top"><span>TRANSMISSION {String(transmissionPrompt+1).padStart(3,"0")} / PROMPT ARCHIVE</span><button onClick={()=>{setTransmissionPrompt(x=>(x+1)%transmissionPrompts.length);setTransmissionAnswer("");setTransmissionSent(false)}}><RefreshCw size={13}/> Another question</button></div><h3>{transmissionPrompts[transmissionPrompt]}</h3><textarea maxLength={280} value={transmissionAnswer} onChange={e=>{setTransmissionAnswer(e.target.value);setTransmissionSent(false)}} placeholder="Send a thought into the signal…"/><div><small>{transmissionAnswer.length}/280 · PRIVATE LOCAL PREVIEW</small><button className="engine-primary" disabled={!transmissionAnswer.trim()} onClick={()=>{setTransmissionHistory(old=>[transmissionAnswer.trim(),...old].slice(0,5));setTransmissionSent(true);setTransmissionAnswer("")}}>Transmit anonymously <Radio size={14}/></button></div>{transmissionSent&&<div className="transmission-confirm"><CheckCircle2 size={16}/> Your response is in your local transmission log. It has not been sent to other students.</div>}</article><div className="transmission-archive"><div><span>YOUR PRIVATE TRANSMISSION LOG</span><b>{transmissionHistory.length} saved locally</b></div>{transmissionHistory.length?transmissionHistory.map((a,i)=><p key={i}><span>NOTE / {String(i+1).padStart(2,"0")}</span>{a}</p>):<small>No transmissions saved in this session yet.</small>}</div>
          <div className="transmission-ritual"><span>THE RITUAL</span><b>01 / Read the question</b><b>02 / Answer honestly, or pass</b><b>03 / Discover shared themes</b><b>04 / Choose whether to connect</b></div>
          <div className="engine-note"><LockKeyhole size={17}/><span>This is a local interaction preview. A live transmission needs moderation, abuse prevention, retention limits and privacy-preserving aggregation.</span></div>
        </div>}

        {tab==="Confession observatory"&&<div className="engine-page observatory-page">
          <div className="engine-eyebrow"><Eye size={14}/> ANONYMOUS THOUGHTS / HUMAN SIGNALS</div>
          <h2>Things we<br/>don't always <em>say.</em></h2>
          <p className="engine-lead">A moderated space for small truths, creative invitations and thoughts that deserve a little company. No names. No targeting. No pile-ons.</p>
          <div className="confession-compose"><label htmlFor="confession-note">DROP A NOTE INTO THE OBSERVATORY</label><textarea id="confession-note" maxLength={240} value={confession} onChange={e=>setConfession(e.target.value)} placeholder="Something you wish someone on campus knew…"/><div><small>{confession.length}/240 · LOCAL PREVIEW ONLY</small><button className="engine-primary" disabled={!confession.trim()} onClick={submitConfession}>Add to local wall <ArrowRight size={14}/></button></div></div>
          <div className="observatory-feed">{confessions.map((c,i)=><article className="confession-card" key={c.id}><div><span>ANONYMOUS NOTE / {c.id}</span><span>{c.tag}</span></div><p>“{c.text}”</p><footer><span>✳ {String(c.replies).padStart(2,"0")} thoughtful reactions</span><button onClick={()=>setConfessions(old=>old.map(x=>x.id===c.id?{...x,replies:x.replies+1}:x))}>Leave a kind signal <Heart size={13}/></button></footer></article>)}</div>
          <div className="engine-note"><ShieldCheck size={17}/><span>Public anonymous posting must not launch without reporting, blocking, human moderation, spam controls and a clear appeals process. Demo notes stay in this page session.</span></div>
        </div>}

        {tab==="Campus pulse"&&<div className="engine-page pulse-page">
          <div className="engine-eyebrow"><Activity size={14}/> THE CAMPUS, IN COLLECTIVE MOTION</div>
          <h2>A campus is<br/>more than <em>buildings.</em></h2>
          <p className="engine-lead">A privacy-preserving snapshot of shared interests and activities. These numbers are illustrative placeholders, not real campus analytics.</p>
          <div className="pulse-banner"><span>THIS WEEK / DEMO EDITION</span><strong>Curiosity is having a moment.</strong><p>Students are exploring new hobbies, looking for collaborators and trading ideas.</p></div>
          <div className="pulse-filters">{["All signals","Create","Play","Learn","Explore"].map(x=><button key={x} className={pulseCategory===x?"active":""} onClick={()=>setPulseCategory(x)}>{x}</button>)}</div>
          <div className="pulse-grid">{[{name:"Creative energy",count:"28",desc:"People looking to make something",cat:"Create",icon:"✳"},{name:"Game night energy",count:"16",desc:"People looking for a teammate",cat:"Play",icon:"⌁"},{name:"Curious minds",count:"34",desc:"People up for a deep dive",cat:"Learn",icon:"◇"},{name:"Campus explorers",count:"21",desc:"People keen on small adventures",cat:"Explore",icon:"↗"}].filter(x=>pulseCategory==="All signals"||x.cat===pulseCategory).map(x=><article key={x.name}><span>{x.cat.toUpperCase()} / COMMUNITY SIGNAL</span><b>{x.icon}</b><strong>{x.count}</strong><h3>{x.name}</h3><p>{x.desc}</p></article>)}</div>
          <div className="engine-note"><ShieldCheck size={17}/><span>Real Campus Pulse will only display sufficiently large, aggregated groups. No individual activity, exact location or small-group identity will be exposed.</span></div>
        </div>}

        {tab==="Reveal room"&&<div className="engine-page reveal-page">
          <div className="engine-eyebrow"><Fingerprint size={14}/> MUTUAL REVEAL PROTOCOL / TWO YESSES</div>
          <h2>The mystery<br/>ends <em>together.</em></h2>
          <p className="engine-lead">A reveal is never a reward for persistence. It is a separate choice, made freely by both people after a mutual connection.</p>
          <div className="reveal-console"><div className="reveal-console-head"><span>IDENTITY EXCHANGE / SANDBOX</span><span>DEMO ONLY</span></div><label>SELECT A FICTIONAL CONNECTION</label><select value={revealPersonId} onChange={e=>{setRevealPersonId(e.target.value);setRevealSelfConsent(false);setRevealOtherConsent(false)}}>{PEOPLE.map(p=><option value={p.id} key={p.id}>{p.alias}</option>)}</select><div className="reveal-two-consents"><button className={revealSelfConsent?"consent-selected":""} onClick={()=>setRevealSelfConsent(x=>!x)}><span>01 / YOUR CONSENT</span><b>{revealSelfConsent?"YES — I CHOOSE TO REVEAL":"NOT YET — MY CHOICE"}</b><small>Toggle your simulated decision</small></button><button className={revealOtherConsent?"consent-selected":""} onClick={()=>setRevealOtherConsent(x=>!x)}><span>02 / OTHER PERSON'S CONSENT</span><b>{revealOtherConsent?"YES — THEY CHOOSE TO REVEAL":"NOT YET — THEIR CHOICE"}</b><small>Simulated counterpart only</small></button></div><div className={"reveal-outcome "+(revealSelfConsent&&revealOtherConsent?"unlocked":"")}>{revealSelfConsent&&revealOtherConsent?<><span>BOTH YES / DEMO REVEAL</span><strong>{revealPerson.alias}</strong><p>{revealPerson.bio}</p><small>This fictional profile has no real name or contact details. A live reveal would only expose fields explicitly approved by both people.</small></>:<><LockKeyhole size={22}/><b>IDENTITY REMAINS SEALED</b><span>Two independent yeses are required. Either person can change their mind.</span></>}</div></div>
          <div className="engine-note"><ShieldCheck size={17}/><span>Both consent states are simulated in this browser. Real identity reveal must be enforced by server-side authorization, immutable consent records and revocation rules.</span></div>
        </div>}

        {tab==="Radar"&&<div className="engine-page">
          <div className="engine-welcome"><div><div className="engine-eyebrow"><Radio size={14}/> SIGNAL FOUND / YOUR ORBIT IS ACTIVE</div><h2>People are not<br/><em>puzzle pieces.</em></h2><p>They are whole universes. Start with shared signals, then discover what makes someone unexpectedly interesting.</p></div><div className="radar-graphic"><div className="radar-circle r1"/><div className="radar-circle r2"/><div className="radar-circle r3"/><div className="radar-sweep"/><span>SCAN / 360°</span><i>✳</i></div></div>
          <div className="engine-section-head"><div><span>01 / COMPATIBILITY RADAR</span><h3>Your strongest signals</h3></div><span>DEMO PROFILES · {ranked.length} FILES</span></div>
          <div className="match-grid">{ranked.slice(0,3).map((p,i)=><article className="match-tile" key={p.id}><div className={"match-art match-"+p.color}><span className="match-art-index">FILE / {p.id}</span><b>{p.symbol}</b><span className="match-art-seal">IDENTITY<br/>SEALED</span></div><div className="match-tile-body"><div className="match-tile-top"><span>COMPATIBILITY INDICATOR</span><b>{p.score}%</b></div><div className="match-meter"><i style={{width:p.score+"%"}}/></div><span className="match-archetype">{p.archetype}</span><h3>{p.alias}</h3><p>{p.bio}</p><div className="match-tags">{p.interests.slice(0,3).map(t=><span key={t}>{t}</span>)}</div><div className="match-clue"><Sparkles size={14}/>{p.clue}</div><div className="match-actions"><button className="engine-secondary" onClick={()=>setExpandedClue(expandedClue===p.id?null:p.id)}><Eye size={14}/> {expandedClue===p.id?"Close clue":"Inspect clue"}</button><button className={signals.includes(p.id)?"engine-sent":"engine-primary"} onClick={()=>sendSignal(p.id)}>{signals.includes(p.id)?"Signal sent":"Send signal"} <Heart size={14}/></button><button className="engine-text-button" onClick={()=>blockProfile(p.id)}>Hide</button><button className="engine-text-button" onClick={()=>reportProfile(p.id)}>{reportedProfiles.includes(p.id)?"Reported locally":"Report"}</button></div>{expandedClue===p.id&&<div className="clue-expanded">FILE NOTE: {p.clue} / This profile is fictional demo content.</div>}</div></article>)}</div>
          <div className="engine-note"><ShieldCheck size={17}/><span><b>How this works:</b> Scores are illustrative demo recommendations from your onboarding choices and Match Lab answers. They are not scientific predictions. Real student profiles and mutual signals require the backend.</span></div>
        </div>}

        {tab==="Match lab"&&<div className="engine-page lab-page"><div className="engine-eyebrow"><Brain size={14}/> PERSONALITY CALIBRATION / 04 QUESTIONS</div><h2>Make your signal<br/><em>more you.</em></h2><p className="engine-lead">Four quick scenarios help the demo engine rank profiles. There are no correct answers. You can change them whenever you want.</p><div className="lab-progress"><span style={{width:(Object.keys(answers).length/QUESTIONS.length*100)+"%"}}/></div><div className="lab-card"><div className="lab-card-top"><span>QUESTION {String(qIndex+1).padStart(2,"0")} / 04</span><span>{Object.keys(answers).length} ANSWERED</span></div><h3>{QUESTIONS[qIndex].q}</h3><div className="lab-options">{QUESTIONS[qIndex].opts.map((opt,i)=><button key={opt} className={answers[QUESTIONS[qIndex].key]===opt?"lab-option chosen":"lab-option"} onClick={()=>setAnswer(QUESTIONS[qIndex].key,opt)}><span>0{i+1}</span>{opt}{answers[QUESTIONS[qIndex].key]===opt&&<Check size={16}/>}</button>)}</div><div className="lab-controls"><button className="engine-secondary" disabled={qIndex===0} onClick={()=>setQIndex(x=>Math.max(0,x-1))}><ArrowLeft size={14}/> Previous</button><button className="engine-primary" onClick={()=>setQIndex(x=>(x+1)%QUESTIONS.length)}>{qIndex===QUESTIONS.length-1?"Review again":"Next question"} <ArrowRight size={14}/></button></div></div><div className="engine-note"><Zap size={16}/><span>Your answers are saved in this browser only. They change the recommendation order; no server matching happens in this preview.</span></div><button className="engine-text-button" onClick={()=>go("Radar")}>View updated radar <ArrowRight size={14}/></button></div>}

        {tab==="Blind link"&&<div className="engine-page blind-page"><div className="engine-eyebrow"><LockKeyhole size={14}/> BLIND CONNECTION PROTOCOL / 001</div><h2>A connection<br/>without the <em>cover.</em></h2><p className="engine-lead">A guided, anonymous introduction. In the real product, both people must independently opt in before a room is created. This preview walks through a fictional scenario.</p><div className="blind-room"><div className="blind-room-top"><span>ROOM / NO FACE NO NAME</span><span>● SIMULATED</span></div><div className="blind-stage"><div className="blind-avatar">?</div><div className="blind-link-line"><span/><Orbit size={22}/><span/></div><div className="blind-avatar">✳</div></div>{blindStep===0&&<><span className="blind-kicker">AN INVITATION FROM THE UNKNOWN</span><h3>Someone's answers overlap with yours.</h3><p>They chose a similar social pace and share a few interests. Their identity remains sealed. Want to try a five-question room?</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>setBlindStep(3)}>Not now</button><button className="engine-primary" onClick={()=>{setBlindAccepted(true);setBlindStep(1)}}>Accept the room <ArrowRight size={15}/></button></div></>}{blindStep===1&&<><span className="blind-kicker">ROOM OPEN / QUESTION 01</span><h3>What's a tiny thing you could talk about for 20 minutes?</h3><p>In a live version, both participants answer independently and choose what to share.</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>setBlindStep(3)}>Leave room</button><button className="engine-primary" onClick={()=>setBlindStep(2)}>Continue preview <ArrowRight size={15}/></button></div></>}{blindStep===2&&<><span className="blind-kicker">ROOM COMPLETE / DEMO</span><h3>Conversation potential detected.</h3><p>This is where a real service would offer both people the choice to continue anonymously. No identity is revealed automatically.</p><div className="blind-actions"><button className="engine-secondary" onClick={()=>{setBlindStep(0);setBlindAccepted(false)}}>Restart</button><button className="engine-primary" onClick={()=>go("Radar")}>Explore people <ArrowRight size={15}/></button></div></>}{blindStep===3&&<><span className="blind-kicker">ROOM CLOSED</span><h3>No pressure. Your orbit is still yours.</h3><p>You can return to discovery whenever you want.</p><button className="engine-primary" onClick={()=>setBlindStep(0)}>Try again</button></>}</div><div className="engine-note"><ShieldCheck size={17}/><span>Real blind rooms must require two verified, independent opt-ins, block/report controls, and an immediate exit. This preview does not connect two students.</span></div></div>}

        {tab==="Mystery missions"&&<div className="engine-page quest-page"><div className="engine-eyebrow"><Gamepad2 size={14}/> MYSTERY MISSIONS / CO-OP LAB</div><h2>Make a little<br/><em>legend.</em></h2><p className="engine-lead">Choose a mission, build a two-person plan and move through its stages. This is a local co-op simulation: no invite is sent and no second student is connected.</p><div className="mission-selector">{missions.map((m,i)=><button key={m.name} className={missionId===i?"selected":""} onClick={()=>{setMissionId(i);setMissionPhase(0);setMissionChoice("");setMissionPartnerChoice("");setMissionComplete(false)}}><span>MISSION / 0{i+1}</span><b>{m.name}</b><small>{m.type} · {m.time}</small></button>)}</div><div className="mission-room"><div className="mission-room-top"><span>PRIVATE ROOM / SANDBOX</span><span>TWO-SLOT PREVIEW</span></div><div className="mission-room-intro"><div><span>{missions[missionId].type}</span><h3>{missions[missionId].name}</h3><p>{missions[missionId].brief}</p></div><div className="mission-timer">{missions[missionId].time}<small>EST. DURATION</small></div></div><div className="mission-team"><div><span>PLAYER 01 / YOU</span><b>{alias}</b><small>READY TO CONTRIBUTE</small></div><div className="mission-team-link">✳</div><div><span>PLAYER 02 / LOCAL SIMULATION</span><b>UnknownSignal</b><small>SIMULATED PARTNER · NOT CONNECTED</small></div></div><div className="mission-stage-head"><span>STEP 0{missionPhase+1} / 03</span><div>{missions[missionId].steps.map((_,i)=><i key={i} className={i<=missionPhase?"done":""}/>)}</div></div><h4>{missions[missionId].steps[missionPhase]}</h4>{missionPhase===0&&<div className="mission-choice-grid">{missions[missionId].choices.map((choice,i)=><button key={choice} className={missionChoice===choice?"picked":""} onClick={()=>setMissionChoice(choice)}><span>0{i+1}</span>{choice}{missionChoice===choice&&<Check size={15}/>}</button>)}</div>}{missionPhase===1&&<div className="mission-choice-grid">{missions[missionId].partner.map((choice,i)=><button key={choice} className={missionPartnerChoice===choice?"picked":""} onClick={()=>setMissionPartnerChoice(choice)}><span>0{i+1}</span>{choice}{missionPartnerChoice===choice&&<Check size={15}/>}</button>)}</div>}{missionPhase===2&&<div className="mission-final-note"><span>YOUR TEAM CREATIVE BRIEF</span><b>{missionChoice||"A spontaneous idea"}</b><span>PARTNER CONTRIBUTION</span><b>{missionPartnerChoice||"A surprise twist"}</b><p>In a real co-op room, both participants would contribute before the mission can be marked complete.</p></div>}<div className="mission-controls"><button className="engine-secondary" disabled={missionPhase===0} onClick={()=>{setMissionPhase(x=>Math.max(0,x-1));setMissionComplete(false)}}><ArrowLeft size={14}/> Previous step</button>{missionPhase<2?<button className="engine-primary" disabled={(missionPhase===0&&!missionChoice)||(missionPhase===1&&!missionPartnerChoice)} onClick={()=>setMissionPhase(x=>Math.min(2,x+1))}>Next stage <ArrowRight size={14}/></button>:<button className="engine-primary" onClick={()=>setMissionComplete(true)}>{missionComplete?"Mission complete ✓":"Complete local mission"} <CheckCircle2 size={14}/></button>}</div>{missionComplete&&<div className="mission-complete"><Sparkles size={16}/><span>MISSION LOGGED LOCALLY. Your co-op concept is ready for a future real multiplayer room.</span></div>}<div className="mission-room-footer"><span>INVITES DISABLED IN PREVIEW</span><button onClick={()=>{setMissionPhase(0);setMissionChoice("");setMissionPartnerChoice("");setMissionComplete(false)}}><RefreshCw size={13}/> Reset room</button></div></div><div className="quest-types"><div><Users size={17}/><b>CO-OP</b><span>Shared creative missions</span></div><div><Radio size={17}/><b>TRANSMISSIONS</b><span>One question, many voices</span></div><div><Zap size={17}/><b>DISCOVERY</b><span>Unexpected campus stories</span></div></div><div className="engine-note"><LockKeyhole size={17}/><span>This is a local two-slot simulation. Production multiplayer needs authenticated room membership, server-authoritative turn state, invite expiry, blocking, reporting and moderation.</span></div></div>}

        {tab==="Your signals"&&<div className="engine-page"><div className="engine-eyebrow"><Heart size={14}/> OUTGOING SIGNALS / PRIVATE TO YOU</div><h2>You made the<br/><em>first move.</em></h2><p className="engine-lead">These are the mystery files you've signalled. A one-sided signal never opens a conversation.</p><div className="signal-stack">{ranked.filter(p=>signals.includes(p.id)).map(p=><div className="signal-row" key={p.id}><div className={"signal-symbol signal-"+p.color}>{p.symbol}</div><div><b>{p.alias}</b><span>{p.archetype} / {p.id}</span></div><span className="signal-status">WAITING FOR MUTUAL SIGNAL</span><button onClick={()=>sendSignal(p.id)} aria-label="Withdraw signal"><X size={16}/></button></div>)}{signals.length===0&&<div className="engine-empty"><Heart size={24}/><b>No outgoing signals.</b><span>Browse the radar and follow a signal when it feels right.</span><button className="engine-primary" onClick={()=>go("Radar")}>Open radar <ArrowRight size={14}/></button></div>}</div><div className="engine-note"><ShieldCheck size={17}/><span>Signals and block previews are saved locally in this demo. Report flags are not sent to moderators; no other student receives these actions.</span></div></div>}

        {tab==="Connections"&&<div className="engine-page"><div className="engine-eyebrow"><MessageCircle size={14}/> MUTUAL CONNECTIONS / LOCKED SPACE</div><h2>Two signals.<br/><em>One possibility.</em></h2><p className="engine-lead">Only mutual interest belongs here. For this frontend preview, you can simulate a mutual response to inspect the match-reveal experience.</p><div className="connection-list">{mutuals.map(id=>{const p=PEOPLE.find(x=>x.id===id)!;return <article className="connection-card" key={id}><div className={"signal-symbol signal-"+p.color}>{p.symbol}</div><div className="connection-copy"><span>MUTUAL SIGNAL / DEMO</span><b>{p.alias}</b><small>{p.archetype}</small></div><span className="mutual-pill"><Check size={12}/> MUTUAL</span><button className="engine-secondary" onClick={()=>alert("Demo only: private chat will be connected after Supabase authentication, authorization and real mutual matching are implemented.")}>Preview chat <MessageCircle size={14}/></button></article>})}{mutuals.length===0&&<div className="engine-empty"><LockKeyhole size={24}/><b>No mutual connections yet.</b><span>In a real deployment, this list only fills after both students independently send a signal.</span><button className="engine-primary" onClick={()=>go("Radar")}>Discover people <ArrowRight size={14}/></button></div>}</div><div className="demo-sim-panel"><div><span>DEVELOPER PREVIEW TOOL</span><b>Simulate a mutual response</b><small>This is not a real match or notification.</small></div><select value="" onChange={e=>e.target.value&&previewMutual(e.target.value)}><option value="">Choose a demo profile…</option>{PEOPLE.filter(p=>!mutuals.includes(p.id)).map(p=><option key={p.id} value={p.id}>{p.alias}</option>)}</select></div><div className="engine-note"><ShieldCheck size={17}/><span>Real matching requires server-side mutual-signal checks. This demo switch is for previewing UI only and must not ship as a live matching feature.</span></div></div>}
      </div>
      <footer className="space-footer"><span>✳ M/M — CAMPUS MYSTERY EXPERIMENT</span><span>LOCAL FRONTEND DEMO / NOT LIVE MATCHING</span></footer>
    </section>
  </main>;
}
