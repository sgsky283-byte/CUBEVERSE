"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type E={id:string;name:string;description:string;event_code:string;starts_at:string|null;location:string|null;is_online:boolean;status:string;registration_capacity:number|null;registration_deadline:string|null;rules:string;competition_format:string};
type Round={id:string;event_id:string;round_number:number;name:string;event_code:string;status:string;starts_at:string|null};
type Card=E&{registered:number;rounds:Round[]};
export default function Events(){
  const [items,setItems]=useState<Card[]>([]),[msg,setMsg]=useState("Loading…"),[busy,setBusy]=useState<string|null>(null);
  async function load(){
    const s=createClient();const {data,error}=await s.from("events").select("id,name,description,event_code,starts_at,location,is_online,status,registration_capacity,registration_deadline,rules,competition_format").neq("status","draft").order("starts_at");
    if(error){setMsg(error.message);return;}
    const cards=await Promise.all((data||[]).map(async(e:E)=>{
      const [count,rounds]=await Promise.all([
        s.from("competition_stats").select("registration_count").eq("event_id",e.id).maybeSingle(),
        s.from("event_rounds").select("id,event_id,round_number,name,event_code,status,starts_at").eq("event_id",e.id).order("round_number")
      ]);
      return {...e,registered:count.data?.registration_count||0,rounds:(rounds.data||[]) as Round[]};
    }));
    setItems(cards);setMsg(cards.length?"":"No published competitions yet.");
  }
  useEffect(()=>{load()},[]);
  async function join(id:string){setBusy(id);const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){location.href="/login";return;}
    const {error}=await s.from("competition_registrations").insert({competition_id:id,user_id:user.id});setMsg(error?.message||"Registration confirmed.");await load();setBusy(null);
  }
  return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">COMPETE WITH THE WORLD</div><h1>Competitions</h1><p>Independent CUBEVERSE competitions. Official WCA competitions remain managed by WCA.</p>
    {items.map(e=>{const full=e.registration_capacity!==null&&e.registered>=e.registration_capacity;const expired=!!e.registration_deadline&&new Date(e.registration_deadline).getTime()<=Date.now();return <article className="platform-card" key={e.id}>
      <div className="action-row"><span>{e.competition_format.replace("_"," ").toUpperCase()}</span><b>{e.status.replace("_"," ").toUpperCase()}</b></div>
      <h2>{e.name}</h2><p>{e.description}</p>
      <p>{e.event_code} · {e.is_online?"Online":e.location||"Location TBA"} · {e.starts_at?new Date(e.starts_at).toLocaleString():"Date TBA"}</p>
      <p>{e.registered}{e.registration_capacity?" / "+e.registration_capacity:""} registered</p>
      {e.registration_deadline&&<small>Registration closes: {new Date(e.registration_deadline).toLocaleString()}</small>}
      {e.rules&&<details><summary>Competition rules</summary><p>{e.rules}</p></details>}
      {e.rounds.length>0&&<div><h3>Rounds</h3>{e.rounds.map(r=><p key={r.id}>{r.round_number}. {r.name} · {r.event_code} · {r.status}{r.starts_at?" · "+new Date(r.starts_at).toLocaleString():""}</p>)}</div>}
      {e.status==="registration_open"&&!full&&!expired&&<button className="primary-btn" disabled={busy===e.id} onClick={()=>join(e.id)}>{busy===e.id?"Registering…":"Register for competition"}</button>}
      {full&&<small>Registration is full.</small>}{expired&&<small>Registration deadline passed.</small>}
    </article>})}
    <p role="status">{msg}</p><Link href="/admin/competitions">Competition management ↗</Link>
  </main>;
}