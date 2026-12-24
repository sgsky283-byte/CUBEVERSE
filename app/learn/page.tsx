"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type Lesson={id:string;title:string;summary:string;difficulty:string;event_code:string|null;content_url:string|null;created_at:string};
export default function Learn(){
 const [items,setItems]=useState<Lesson[]>([]),[difficulty,setDifficulty]=useState("all"),[event,setEvent]=useState("all"),[query,setQuery]=useState(""),[msg,setMsg]=useState("Loading lessons…");
 useEffect(()=>{(async()=>{const {data,error}=await createClient().from("tutorials").select("id,title,summary,difficulty,event_code,content_url,created_at").eq("published",true).order("created_at",{ascending:false});setItems((data||[]) as Lesson[]);setMsg(error?.message||((data?.length||0)?"":"No lessons published yet."));})();},[]);
 const visible=useMemo(()=>items.filter(x=>(difficulty==="all"||x.difficulty===difficulty)&&(event==="all"||x.event_code===event)&&(`${x.title} ${x.summary}`.toLowerCase().includes(query.toLowerCase()))),[items,difficulty,event,query]);
 return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">LEARN · PRACTICE · IMPROVE</div><h1>Learning hub</h1><p>Structured cubing lessons from beginner foundations to advanced methods. Lessons appear here after admin publication.</p>
  <section className="platform-card platform-form"><label>Search lessons<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="CFOP, F2L, lookahead…"/></label><div className="action-row"><label>Level<select value={difficulty} onChange={e=>setDifficulty(e.target.value)}><option value="all">All levels</option><option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="advanced">Advanced</option></select></label><label>Event<select value={event} onChange={e=>setEvent(e.target.value)}><option value="all">All events</option>{["222","333","444","555","666","777","333oh","clock","minx","pyram","skewb","sq1"].map(x=><option key={x} value={x}>{x}</option>)}</select></label></div></section>
  <div className="portal-grid">{visible.map(t=><article className="platform-card" key={t.id}><div className="eyebrow">{t.difficulty.toUpperCase()} · {t.event_code||"ALL EVENTS"}</div><h2>{t.title}</h2><p>{t.summary}</p>{t.content_url?<a className="primary-btn" href={t.content_url} target="_blank" rel="noreferrer">Open lesson ↗</a>:<small>Lesson content is being prepared.</small>}</article>)}</div>
  {msg&&<p role="status">{msg}</p>}{!msg&&!visible.length&&<p>No lessons match these filters.</p>}
 </main>;
}