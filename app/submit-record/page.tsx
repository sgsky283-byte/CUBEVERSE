"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";

export default function Submit(){
  const [event,setEvent]=useState("333"),[single,setSingle]=useState(""),[average,setAverage]=useState("");
  const [country,setCountry]=useState(""),[province,setProvince]=useState(""),[city,setCity]=useState("");
  const [file,setFile]=useState<File|null>(null),[msg,setMsg]=useState(""),[busy,setBusy]=useState(false);
  useEffect(()=>{(async()=>{const s=createClient();const {data:{user}}=await s.auth.getUser();if(user){const {data}=await s.from("profiles").select("country_code,city").eq("id",user.id).maybeSingle();if(data?.country_code)setCountry(data.country_code.trim());if(data?.city)setCity(data.city);}})()},[]);
  async function send(e:React.FormEvent){
    e.preventDefault();
    if(!file)return setMsg("Attach a video first.");
    if(!single&&!average)return setMsg("Enter a single or an average.");
    if(!country.trim()||!province.trim()||!city.trim())return setMsg("Country, province/state and city are required for location review.");
    if(file.size>50*1024*1024)return setMsg("Maximum video size is 50 MB.");
    if(!["video/mp4","video/webm","video/quicktime"].includes(file.type))return setMsg("Use MP4, WebM or MOV video.");
    if((single&&Number(single)<=0)||(average&&Number(average)<=0))return setMsg("Times must be greater than zero.");
    setBusy(true);
    let path="";
    try{
      const s=createClient();const {data:{user}}=await s.auth.getUser();
      if(!user){location.href="/login";return;}
      path=user.id+"/"+crypto.randomUUID()+"-"+file.name.replace(/[^a-zA-Z0-9._-]/g,"_");
      const u=await s.storage.from("record-evidence").upload(path,file,{contentType:file.type});
      if(u.error)throw u.error;
      const q=await s.from("record_submissions").insert({
        user_id:user.id,event_code:event,source:"cubeverse",
        single_seconds:single?Number(single):null,average_seconds:average?Number(average):null,
        evidence_url:path,status:"pending",country_code:country.trim().toUpperCase(),
        province:province.trim(),city:city.trim(),location_status:"pending"
      });
      if(q.error)throw q.error;
      setMsg("Submitted. Your video and claimed location are awaiting moderator review.");
      setSingle("");setAverage("");setFile(null);
    }catch(e){
      if(path)await createClient().storage.from("record-evidence").remove([path]);
      setMsg(e instanceof Error?e.message:"Submission failed.");
    }finally{setBusy(false);}
  }
  return <main className="platform-page"><Link href="/portal">← Platform</Link><section className="platform-card">
    <div className="eyebrow">CUBEVERSE VERIFIED RECORDS</div><h1>Submit a record</h1>
    <p>Every record needs video evidence. Your city, province and country are stored as unverified claims until a moderator checks them. Approved results enter rankings; geographic rankings require verified location.</p>
    <form className="platform-form" onSubmit={send}>
      <label>Event<select value={event} onChange={e=>setEvent(e.target.value)}>{["222","333","444","555","666","777","333oh","clock","minx","pyram","skewb","sq1"].map(x=><option key={x} value={x}>{x}</option>)}</select></label>
      <label>Single (seconds)<input type="number" min="0.001" step="0.001" value={single} onChange={e=>setSingle(e.target.value)} placeholder="e.g. 8.42"/></label>
      <label>Average (seconds)<input type="number" min="0.001" step="0.001" value={average} onChange={e=>setAverage(e.target.value)} placeholder="e.g. 9.18"/></label>
      <div className="platform-card"><h2>Location for regional rankings</h2>
        <label>Country code (ISO 3-letter)<input value={country} maxLength={3} onChange={e=>setCountry(e.target.value.toUpperCase())} placeholder="IRN"/></label>
        <label>Province / State<input value={province} onChange={e=>setProvince(e.target.value)} placeholder="e.g. Yazd"/></label>
        <label>City<input value={city} onChange={e=>setCity(e.target.value)} placeholder="e.g. Yazd"/></label>
        <small>Location is used for geographic rankings only after moderator verification.</small>
      </div>
      <label>Video evidence (MP4/WebM/MOV, max 50 MB)<input type="file" accept="video/mp4,video/webm,video/quicktime" onChange={e=>setFile(e.target.files?.[0]||null)} required/></label>
      <button className="primary-btn" disabled={busy}>{busy?"Sending…":"Submit for review"}</button><p role="status">{msg}</p>
    </form>
  </section></main>;
}