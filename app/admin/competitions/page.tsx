"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
export default function ManageCompetitions(){
  const [allowed,setAllowed]=useState(false),[msg,setMsg]=useState("Checking access…"),[busy,setBusy]=useState(false);
  const [name,setName]=useState(""),[code,setCode]=useState("333"),[description,setDescription]=useState(""),[location,setLocation]=useState(""),[format,setFormat]=useState("in_person"),[starts,setStarts]=useState(""),[deadline,setDeadline]=useState(""),[capacity,setCapacity]=useState(""),[rules,setRules]=useState(""),[rounds,setRounds]=useState("3");
  useEffect(()=>{(async()=>{const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){setMsg("Sign in required.");return;}const {data}=await s.from("profiles").select("role").eq("id",user.id).single();if(data?.role==="admin"){setAllowed(true);setMsg("Admin access confirmed.");}else setMsg("Only admins can create competitions.");})()},[]);
  async function create(e:React.FormEvent){e.preventDefault();setBusy(true);setMsg("");
    try{
      const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user)throw new Error("Sign in required.");
      const slug=name.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")+"-"+Date.now().toString().slice(-6);
      const payload={name,slug,description,event_code:code,starts_at:starts?new Date(starts).toISOString():null,location:format==="online"?null:location,is_online:format==="online",competition_format:format,status:"registration_open",created_by:user.id,registration_capacity:capacity?Number(capacity):null,registration_deadline:deadline?new Date(deadline).toISOString():null,rules};
      const {data,error}=await s.from("events").insert(payload).select("id").single();if(error)throw error;
      const count=Math.max(0,Math.min(12,Number(rounds)||0));
      if(count){const values=Array.from({length:count},(_,i)=>({event_id:data.id,round_number:i+1,name:"Round "+(i+1),event_code:code,status:"scheduled"}));const result=await s.from("event_rounds").insert(values);if(result.error)throw new Error("Competition created, but rounds could not be saved: "+result.error.message);}
      setMsg("Competition created and published. Open Competitions to verify it.");setName("");setDescription("");setLocation("");setCapacity("");setRules("");
    }catch(e){setMsg(e instanceof Error?e.message:"Could not create competition.");}finally{setBusy(false);}
  }
  return <main className="platform-page"><Link href="/competitions">← Competitions</Link><div className="eyebrow">ADMINISTRATION</div><h1>Competition management</h1><p>{msg}</p>
    {allowed&&<section className="platform-card"><h2>Create a CUBEVERSE competition</h2><form className="platform-form" onSubmit={create}>
      <label>Competition name<input required value={name} onChange={e=>setName(e.target.value)} maxLength={120}/></label>
      <label>Event<select value={code} onChange={e=>setCode(e.target.value)}>{["222","333","444","555","666","777","333oh","clock","minx","pyram","skewb","sq1"].map(x=><option key={x}>{x}</option>)}</select></label>
      <label>Description<textarea value={description} onChange={e=>setDescription(e.target.value)}/></label>
      <label>Format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="in_person">In person</option><option value="online">Online</option><option value="hybrid">Hybrid</option></select></label>
      {format!=="online"&&<label>Venue / city<input value={location} onChange={e=>setLocation(e.target.value)}/></label>}
      <label>Start date and time<input type="datetime-local" value={starts} onChange={e=>setStarts(e.target.value)}/></label>
      <label>Registration deadline<input type="datetime-local" value={deadline} onChange={e=>setDeadline(e.target.value)}/></label>
      <label>Participant capacity (optional)<input type="number" min="1" value={capacity} onChange={e=>setCapacity(e.target.value)}/></label>
      <label>Number of rounds (0–12)<input type="number" min="0" max="12" value={rounds} onChange={e=>setRounds(e.target.value)}/></label>
      <label>Rules / regulations<textarea value={rules} onChange={e=>setRules(e.target.value)}/></label>
      <button className="primary-btn" disabled={busy}>{busy?"Creating…":"Publish competition"}</button>
    </form></section>}
  </main>;
}