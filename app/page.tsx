"use client";

import { useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowUpRight, Globe2, Menu, Search,
  Sparkles, Trophy, Users, X, Play, CalendarDays,
  Layers3, Github, ShieldCheck
} from "lucide-react";

type CubingRecord = { rank:number; name:string; country:string; event:string; average:string; single:string; verified:boolean; trend:string };
type WcaHomeItem={personId:string;name:string;country:string;best:number};

const events = [
  {tag:"ONLINE · OPEN",name:"CUBEVERSE Global Open",date:"SCHEDULE TO BE ANNOUNCED",desc:"Your next solve could put you on the map.",mode:"Online",icon:"🌐"},
  {tag:"COMMUNITY · LIVE",name:"Winter Cube Meetup",date:"DATE TO BE ANNOUNCED",desc:"Meet cubers, share ideas, and race the clock.",mode:"Community",icon:"✦"},
];

function CubeMark({large=false}:{large?:boolean}) {
  return <div className={large?"cube-mark cube-mark-large":"cube-mark"} aria-hidden="true">
    <span className="cube-face face-front"><i/><i/><i/><i/><i/><i/><i/><i/><i/></span>
    <span className="cube-face face-right"><i/><i/><i/><i/><i/><i/><i/><i/><i/></span>
    <span className="cube-face face-top"><i/><i/><i/><i/><i/><i/><i/><i/><i/></span>
  </div>;
}

export default function Home() {
  const [tab,setTab] = useState("3×3×3");
  const [records,setRecords] = useState<CubingRecord[]>([]);
  const [recordsLoading,setRecordsLoading] = useState(true);
  const [exportDate,setExportDate] = useState<string|null>(null);
  const [query,setQuery] = useState("");
  const [menu,setMenu] = useState(false);
  const [showSubmit,setShowSubmit] = useState(false);
  const [showAll,setShowAll] = useState(false);
  const starPoints=Array.from({length:54},(_,i)=>({left:(i*47+11)%100,top:(i*31+7)%100,delay:(i%9)*0.37,duration:2.4+(i%5)*0.65,size:i%11===0?2.4:1+(i%3)*0.35}));
  useEffect(()=>{let active=true;setRecordsLoading(true);const eventId=({"3×3×3":"333","2×2×2":"222","4×4×4":"444","OH":"333oh"} as Record<string,string>)[tab]||"333";Promise.all([fetch("/api/wca/rankings?event="+eventId+"&kind=average&region=world").then(r=>r.json()),fetch("/api/wca/rankings?event="+eventId+"&kind=single&region=world").then(r=>r.json())]).then(([avg,single])=>{if(!active)return;if(avg.error||single.error)throw new Error(avg.error||single.error);const singles=new Map<string,WcaHomeItem>((single.items||[]).map((x:WcaHomeItem)=>[x.personId,x]));setRecords((avg.items||[]).slice(0,5).map((x:WcaHomeItem,i:number)=>({rank:i+1,name:x.name,country:x.country||"—",event:tab,average:(x.best/100).toFixed(2),single:singles.has(x.personId)?(singles.get(x.personId)!.best/100).toFixed(2):"—",verified:true,trend:"WCA"})));setExportDate(avg.exportDate||null);}).catch(()=>{if(active)setRecords([])}).finally(()=>{if(active)setRecordsLoading(false)});return()=>{active=false};},[tab]);
  const filtered = useMemo(()=>records.filter(r=>r.event===tab && (r.name.toLowerCase().includes(query.toLowerCase()) || r.country.toLowerCase().includes(query.toLowerCase()))),[records,tab,query]);
  return <main>
    <div className="ambient ambient-one"/><div className="ambient ambient-two"/><div className="cosmic-particles" aria-hidden="true">{starPoints.map((s,i)=><motion.i key={i} style={{left:s.left+"%",top:s.top+"%",width:s.size,height:s.size}} animate={{opacity:[.12,.95,.18],scale:[.7,1.45,.7]}} transition={{duration:s.duration,delay:s.delay,repeat:Infinity,ease:"easeInOut"}}/>)}</div><motion.div className="cosmic-meteor" aria-hidden="true" initial={{opacity:0,x:0,y:0}} animate={{opacity:[0,.9,0],x:[0,-260],y:[0,170]}} transition={{duration:2.8,repeat:Infinity,repeatDelay:8,ease:"linear"}}/>
    <header className="topbar">
      <a className="brand" href="#"><CubeMark/><span>CUBE<span className="brand-accent">VERSE</span><small>THE UNIVERSE OF SPEEDCUBING</small></span></a>
      <nav className={menu?"nav nav-open":"nav"}>
        <a href="#rankings" onClick={()=>setMenu(false)}>Rankings</a><a href="#events" onClick={()=>setMenu(false)}>Competitions</a><a href="#community" onClick={()=>setMenu(false)}>Community</a><a href="/portal" onClick={()=>setMenu(false)}>Platform</a><a href="#about" onClick={()=>setMenu(false)}>About</a>
      </nav>
      <div className="header-actions"><a className="signin" href="/login">Sign in <ArrowUpRight size={15}/></a><button className="menu-btn" aria-label="Toggle navigation" onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button></div>
    </header>

    <section className="hero">
      <motion.div className="hero-copy" initial={{opacity:0,y:28}} animate={{opacity:1,y:0}} transition={{duration:.9,ease:"easeOut"}}>
        <div className="eyebrow"><span className="live-dot"/> A NEW DIMENSION OF SPEEDCUBING</div>
        <h1>THE WORLD<br/>IS YOUR <span>PLAYGROUND.</span></h1>
        <p className="hero-lede">One community. Every puzzle. Infinite possibilities.<br/>Compete, connect, and make your mark on the cube universe.</p>
        <div className="hero-ctas"><a className="primary-btn" href="#rankings">Explore rankings <ArrowUpRight size={17}/></a><a className="text-btn" href="#events"><Play size={15}/> Discover competitions</a></div>
        <div className="hero-proof"><div className="avatar-stack"><b>M</b><b>Y</b><b>F</b><b>+</b></div><span><strong>Built for every solver.</strong><br/>From first turn to world-class.</span></div>
      </motion.div>
      <motion.div className="hero-art" initial={{opacity:0,scale:.82,rotateY:-18}} animate={{opacity:1,scale:1,rotateY:0}} transition={{duration:1.35,ease:"easeOut",delay:.15}}><div className="orbit orbit-a"/><div className="orbit orbit-b"/><div className="orbit orbit-c"/><div className="planet planet-a"/><div className="planet planet-b"/><div className="hero-cube-wrap"><CubeMark large/></div><div className="art-label label-top"><span>01 / 05</span><small>THE NEXT MOVE IS YOURS</small></div><div className="art-label label-bottom"><Sparkles size={14}/><span>BREAK YOUR LIMITS</span></div><motion.div className="hero-hud" animate={{opacity:[.55,1,.55],y:[0,-7,0]}} transition={{duration:4,repeat:Infinity}}><span>SYNC / 01</span><b>INFINITE POSSIBILITIES</b><small>COORDINATES LOCKED</small></motion.div></motion.div>
      <div className="hero-scroll">SCROLL TO EXPLORE <span/></div>
    </section>

    <section className="stat-strip"><div><strong>∞</strong><span>WAYS TO IMPROVE</span></div><div><strong>1</strong><span>GLOBAL COMMUNITY</span></div><div><strong>ALL</strong><span>SKILL LEVELS WELCOME</span></div><div><strong>24/7</strong><span>YOUR CUBE JOURNEY</span></div></section>

    <motion.section className="section rankings" id="rankings" initial={{opacity:0,y:42}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.85}}>
      <div className="section-heading"><div><div className="eyebrow">THE GLOBAL STAGE</div><h2>CHASE THE <span>TOP.</span></h2><p>Discover standout performances from across the cubing world.</p></div><a className="subtle-link" href="#about">How rankings work <ArrowUpRight size={15}/></a></div>
      <div className="rank-card">
        <div className="rank-toolbar"><div className="tabs">{["3×3×3","2×2×2","4×4×4","OH"].map(t=><button key={t} className={tab===t?"tab active":"tab"} onClick={()=>setTab(t)}>{t}</button>)}</div><label className="searchbox"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a cuber..."/></label></div>
        <div className="table-head"><span>RANK / CUBER</span><span>COUNTRY</span><span>AVERAGE</span><span>SINGLE</span><span>STATUS</span></div>
        {recordsLoading?<div className="empty-state">Loading verified WCA results…</div>:filtered.length ? filtered.slice(0,showAll?10:5).map((r,i)=><div className="rank-row" key={r.name}><div className="rank-person"><b className={i===0?"gold-rank":""}>{r.rank.toString().padStart(2,"0")}</b><span className="person-avatar">{r.name.split(" ").map(s=>s[0]).join("").slice(0,2)}</span><strong>{r.name}</strong></div><span className="country">{r.country}</span><strong className="time">{r.average}</strong><span className="time muted-time">{r.single}</span><span className="status verified"><ShieldCheck size={13}/> WCA DATA</span></div>):<div className="empty-state">WCA results are temporarily unavailable for this event.</div>}
        <div className="rank-footer"><span>Official WCA data · Daily dataset {exportDate?new Date(exportDate).toLocaleDateString():"date unavailable"}</span><button type="button" onClick={()=>setShowAll(v=>!v)}>{showAll?"Show top 5":"Show more"}</button><a href={"https://www.worldcubeassociation.org/results/rankings/"+({"3×3×3":"333","2×2×2":"222","4×4×4":"444","OH":"333oh"} as Record<string,string>)[tab]+"/average"} target="_blank" rel="noreferrer">Verify at WCA ↗</a></div>
      </div>
    </motion.section>

    <motion.section className="feature-band" id="about" initial={{opacity:0,y:45}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.18}} transition={{duration:.9}}><div className="feature-art"><div className="feature-ring"/><CubeMark large/><span className="floating-chip chip-one">SOLVE · SHARE · GROW</span><span className="floating-chip chip-two">YOUR NEXT PB STARTS HERE</span></div><div className="feature-copy"><div className="eyebrow">MORE THAN A LEADERBOARD</div><h2>BUILT AROUND<br/><span>YOUR PASSION.</span></h2><p>CUBEVERSE brings the speedcubing experience together: competitions, verified performances, learning, clubs, and a worldwide community — all in one place.</p><div className="feature-points"><div><Trophy/><span><b>Compete</b><small>Find events and challenge yourself.</small></span></div><div><Layers3/><span><b>Improve</b><small>Build skills with structured learning.</small></span></div><div><Users/><span><b>Connect</b><small>Meet cubers and local clubs.</small></span></div></div></div></motion.section>

    <motion.section className="section events-section" id="events" initial={{opacity:0,y:42}} whileInView={{opacity:1,y:0}} viewport={{once:true,amount:.12}} transition={{duration:.85}}><div className="section-heading"><div><div className="eyebrow">MAKE YOUR NEXT MOVE</div><h2>UP NEXT IN THE <span>VERSE.</span></h2><p>Find your next challenge and take your place on the start line.</p></div><span className="coming-soon">EVENTS PREVIEW</span></div><div className="event-grid">{events.map(e=><article className="event-card" key={e.name}><div className="event-top"><span>{e.tag}</span><b>{e.icon}</b></div><h3>{e.name}</h3><p>{e.desc}</p><div className="event-meta"><span><CalendarDays size={14}/>{e.date}</span><span><Globe2 size={14}/>{e.mode}</span></div><button onClick={()=>setShowSubmit(true)}>Event details <ArrowUpRight size={15}/></button></article>)}</div></motion.section>

    <motion.section className="community-cta" id="community" initial={{opacity:0,scale:.96}} whileInView={{opacity:1,scale:1}} viewport={{once:true,amount:.2}} transition={{duration:.9}}><div className="cta-glow"/><div className="eyebrow"><span className="live-dot"/> YOUR JOURNEY STARTS HERE</div><h2>READY TO ENTER<br/><span>THE VERSE?</span></h2><p>Every legend starts with a first turn. Make yours count.</p><a className="primary-btn" href="/login">Join the community <ArrowUpRight size={17}/></a><CubeMark/></motion.section>

    <footer><a className="brand footer-brand" href="#"><CubeMark/><span>CUBE<span className="brand-accent">VERSE</span><small>THE UNIVERSE OF SPEEDCUBING</small></span></a><span>Independent community platform · Not affiliated with the WCA.</span><div><a href="#about">About</a><a href="#events">Events</a><a href="https://github.com/sgsky283-byte/CUBEVERSE" target="_blank" rel="noreferrer"><Github size={14}/> Source</a></div><small>© 2026 CUBEVERSE. Built for the love of the cube.</small></footer>

    <AnimatePresence>{showSubmit&&<motion.div className="modal-backdrop" initial={{opacity:0}} animate={{opacity:1}} exit={{opacity:0}} onClick={()=>setShowSubmit(false)}><motion.div className="modal" initial={{y:22,opacity:0}} animate={{y:0,opacity:1}} exit={{y:22,opacity:0}} onClick={e=>e.stopPropagation()}><button className="modal-close" onClick={()=>setShowSubmit(false)}><X/></button><div className="eyebrow">COMING ONLINE SOON</div><h3>Your CUBEVERSE account</h3><p>Accounts, record submissions, and event registration will open when the platform backend is connected. This preview does not collect or store personal information.</p><button className="primary-btn" onClick={()=>setShowSubmit(false)}>Got it <ArrowUpRight size={16}/></button></motion.div></motion.div>}</AnimatePresence>
  </main>;
}