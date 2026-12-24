"use client";
import {useEffect,useRef,useState} from "react";
import Link from "next/link";
const faces=["R","L","U","D","F","B"],suffixes=["","'","2"];
function makeScramble(){const result:string[]=[];let previous="";while(result.length<20){const face=faces[Math.floor(Math.random()*faces.length)];if(face===previous)continue;previous=face;result.push(face+suffixes[Math.floor(Math.random()*suffixes.length)]);}return result.join(" ");}
function clock(ms:number){const total=Math.floor(ms/10),centis=String(total%100).padStart(2,"0"),seconds=Math.floor(total/100)%60,minutes=Math.floor(total/6000);return minutes?String(minutes).padStart(2,"0")+":"+String(seconds).padStart(2,"0")+"."+centis:String(seconds).padStart(2,"0")+"."+centis;}
export default function Tools(){
 const [elapsed,setElapsed]=useState(0),[running,setRunning]=useState(false),[scramble,setScramble]=useState("Tap New scramble to generate a practice sequence."),[solves,setSolves]=useState<number[]>([]);
 const started=useRef(0);
 useEffect(()=>{if(!running)return;const id=window.setInterval(()=>setElapsed(performance.now()-started.current),10);return()=>window.clearInterval(id);},[running]);
 function toggle(){if(running){const final=performance.now()-started.current;setElapsed(final);setRunning(false);setSolves(v=>[final,...v].slice(0,12));}else{started.current=performance.now()-elapsed;setRunning(true);}}
 function reset(){setRunning(false);setElapsed(0);}
 return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">TRAINING LAB · PRACTICE TOOLS</div><h1>Cubing tools</h1><p>A simple practice timer and locally generated move sequences. These sequences are for training only and are not official WCA scrambles.</p>
  <section className="platform-card timer-card"><div className="eyebrow">SPEED TIMER</div><div className="timer-display" aria-live="off">{clock(elapsed)}</div><div className="action-row timer-actions"><button className="primary-btn" onClick={toggle}>{running?"Stop solve":"Start solve"}</button><button onClick={reset} disabled={running}>Reset</button></div><small>{running?"Timer running — stop when your solve is complete.":"Tap Start, solve, then tap Stop to save the time in this session."}</small></section>
  <section className="platform-card"><div className="eyebrow">PRACTICE SEQUENCE</div><h2>Random move sequence</h2><p className="scramble-text" aria-live="polite">{scramble}</p><button className="primary-btn" onClick={()=>setScramble(makeScramble())}>New practice scramble ↻</button></section>
  <section><h2>Session history</h2>{solves.length?solves.map((v,i)=><article className="platform-card rank-line" key={i}><div><strong>Attempt {solves.length-i}</strong><small>Current practice session</small></div><b className="time">{clock(v)}</b></article>):<article className="platform-card"><p>Your stopped solves will appear here during this session.</p></article>}</section>
 </main>;
}