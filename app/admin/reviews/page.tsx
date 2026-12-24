"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type R={id:string;user_id:string;event_code:string;single_seconds:number|null;average_seconds:number|null;evidence_url:string;submitted_at:string;country_code:string|null;province:string|null;city:string|null;location_status:string;profiles:{username:string;display_name:string}|{username:string;display_name:string}[]|null};
export default function Reviews(){
  const [rows,setRows]=useState<R[]>([]),[msg,setMsg]=useState("Checking access…"),[notes,setNotes]=useState<Record<string,string>>({}),[verify,setVerify]=useState<Record<string,boolean>>({}),[ok,setOk]=useState(false),[busy,setBusy]=useState<string|null>(null);
  async function load(){
    const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){setMsg("Sign in required.");return;}
    const {data:p}=await s.from("profiles").select("role").eq("id",user.id).single();
    if(!p||!["admin","moderator"].includes(p.role)){setMsg("Restricted to moderators and admins.");return;}
    setOk(true);
    const {data,error}=await s.from("record_submissions").select("id,user_id,event_code,single_seconds,average_seconds,evidence_url,submitted_at,country_code,province,city,location_status,profiles(username,display_name)").in("status",["pending","needs_human_review"]).order("submitted_at");
    setRows((data||[]) as R[]);setMsg(error?.message||((data?.length||0)+" pending submissions"));
  }
  useEffect(()=>{load()},[]);
  async function decide(r:R,status:"approved"|"rejected"|"needs_human_review"){
    setBusy(r.id);
    const s=createClient();const {data:{user}}=await s.auth.getUser();if(!user){setBusy(null);return;}
    const note=notes[r.id]||null;const isVerified=status==="approved"&&!!verify[r.id];
    const q=await s.from("record_submissions").update({
      status,reviewer_id:user.id,review_note:note,reviewed_at:new Date().toISOString(),
      location_status:isVerified?"verified":r.location_status,
      location_review_note:isVerified?note:r.location_status==="pending"?note:null,
      location_reviewed_by:isVerified?user.id:null,
      location_reviewed_at:isVerified?new Date().toISOString():null
    }).eq("id",r.id);
    if(q.error){setMsg(q.error.message);setBusy(null);return;}
    const review=await s.from("reviews").insert({submission_id:r.id,reviewer_id:user.id,decision:status,notes:note});
    if(review.error)setMsg("Record decision saved; review history warning: "+review.error.message);
    setNotes(v=>({...v,[r.id]:""}));setVerify(v=>({...v,[r.id]:false}));await load();setBusy(null);
  }
  async function open(path:string){const {data,error}=await createClient().storage.from("record-evidence").createSignedUrl(path,300);if(error)setMsg(error.message);else window.open(data.signedUrl,"_blank","noopener,noreferrer");}
  return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">TRUST & MODERATION</div><h1>Record review queue</h1><p>{msg}</p>
    {ok&&rows.map(r=>{const profile=Array.isArray(r.profiles)?r.profiles[0]:r.profiles;return <article className="platform-card" key={r.id}>
      <h2>{r.event_code} · {profile?.display_name||profile?.username||"Cuber"}</h2>
      <p>Single: {r.single_seconds??"—"}s · Average: {r.average_seconds??"—"}s</p>
      <p>Claimed location: {[r.city,r.province,r.country_code].filter(Boolean).join(" · ")||"Not supplied"} · Location: {r.location_status}</p>
      <button onClick={()=>open(r.evidence_url)}>Open private video</button>
      <label className="review-check"><input type="checkbox" checked={!!verify[r.id]} onChange={e=>setVerify(v=>({...v,[r.id]:e.target.checked}))}/> I checked the location claim and approve it for geographic rankings</label>
      <textarea value={notes[r.id]||""} onChange={e=>setNotes(v=>({...v,[r.id]:e.target.value}))} placeholder="Review notes / reason"/>
      <div className="action-row"><button disabled={busy===r.id} onClick={()=>decide(r,"approved")}>Approve record</button><button disabled={busy===r.id} onClick={()=>decide(r,"needs_human_review")}>Escalate</button><button disabled={busy===r.id} onClick={()=>decide(r,"rejected")}>Reject</button></div>
    </article>})}
  </main>;
}