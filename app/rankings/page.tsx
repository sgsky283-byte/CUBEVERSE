"use client";
import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type Row={id:string;user_id:string;event_code:string;single_seconds:number|null;average_seconds:number|null;country_code:string|null;province:string|null;city:string|null;location_status:string;profiles:{username:string;display_name:string}|{username:string;display_name:string}[]|null};
const events=["222","333","444","555","666","777","333oh","clock","minx","pyram","skewb","sq1"];
export default function Rankings(){
  const [source,setSource]=useState<"cubeverse"|"wca">("cubeverse"),[event,setEvent]=useState("333"),[kind,setKind]=useState<"average"|"single">("average");
  const [level,setLevel]=useState("global"),[country,setCountry]=useState(""),[province,setProvince]=useState(""),[city,setCity]=useState("");
  const [rows,setRows]=useState<Row[]>([]),[loading,setLoading]=useState(false),[msg,setMsg]=useState("");
  useEffect(()=>{if(source!=="cubeverse")return;let live=true;(async()=>{
    setLoading(true);setMsg("");
    const s=createClient();
    let q=s.from("record_submissions").select("id,user_id,event_code,single_seconds,average_seconds,country_code,province,city,location_status,profiles(username,display_name)").eq("status","approved").eq("source","cubeverse").eq("event_code",event);
    if(level!=="global")q=q.eq("location_status","verified");
    if(level==="country"||level==="province"||level==="city"){if(country.trim())q=q.eq("country_code",country.trim().toUpperCase());else{setRows([]);setMsg("Enter a 3-letter country code to view this region.");setLoading(false);return;}}
    if(level==="province"||level==="city"){if(province.trim())q=q.ilike("province",province.trim());else{setRows([]);setMsg("Enter a province/state.");setLoading(false);return;}}
    if(level==="city"){if(city.trim())q=q.ilike("city",city.trim());else{setRows([]);setMsg("Enter a city.");setLoading(false);return;}}
    const {data,error}=await q.order(kind==="single"?"single_seconds":"average_seconds",{ascending:true,nullsFirst:false}).limit(1000);
    if(!live)return;
    if(error){setRows([]);setMsg(error.message);}else{
      const best=new Map<string,Row>();
      for(const row of (data||[]) as Row[]){const value=kind==="single"?row.single_seconds:row.average_seconds;if(value==null)continue;const old=best.get(row.user_id);const oldValue=old?(kind==="single"?old.single_seconds:old.average_seconds):null;if(oldValue==null||value<oldValue)best.set(row.user_id,row);}
      setRows(Array.from(best.values()).sort((a,b)=>Number(kind==="single"?a.single_seconds:a.average_seconds)-Number(kind==="single"?b.single_seconds:b.average_seconds)));
      if(!best.size)setMsg("No approved results match these filters yet.");
    }
    setLoading(false);
  })();return()=>{live=false};},[source,event,kind,level,country,province,city]);
  const wcaUrl=useMemo(()=> "https://www.worldcubeassociation.org/results/rankings/"+event+"/"+kind,[event,kind]);
  return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">GLOBAL SPEEDCUBING RESULTS</div><h1>Rankings</h1>
    <p>Official WCA rankings and independent CUBEVERSE rankings are kept separate. CUBEVERSE geographic tables include only moderator-verified locations.</p>
    <div className="action-row"><button className={source==="cubeverse"?"primary-btn":""} onClick={()=>setSource("cubeverse")}>CUBEVERSE</button><button className={source==="wca"?"primary-btn":""} onClick={()=>setSource("wca")}>Official WCA</button></div>
    <section className="platform-card">
      <div className="platform-form">
        <label>Event<select value={event} onChange={e=>setEvent(e.target.value)}>{events.map(x=><option key={x}>{x}</option>)}</select></label>
        <label>Result type<select value={kind} onChange={e=>setKind(e.target.value as "single"|"average")}><option value="average">Average</option><option value="single">Single</option></select></label>
        {source==="cubeverse"&&<>
          <label>Ranking level<select value={level} onChange={e=>setLevel(e.target.value)}><option value="global">Global</option><option value="country">Country</option><option value="province">Province / State</option><option value="city">City</option></select></label>
          {level!=="global"&&<label>Country code<input maxLength={3} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())} placeholder="IRN"/></label>}
          {(level==="province"||level==="city")&&<label>Province / State<input value={province} onChange={e=>setProvince(e.target.value)} placeholder="Yazd"/></label>}
          {level==="city"&&<label>City<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Yazd"/></label>}
        </>}
      </div>
    </section>
    {source==="wca"?<section className="platform-card"><h2>Official WCA ranking</h2><p>This ranking is maintained by the World Cube Association. CUBEVERSE does not copy, alter or relabel its results.</p><a className="primary-btn" href={wcaUrl} target="_blank" rel="noreferrer">Open official WCA ranking ↗</a></section>:
      <section className="platform-card"><div className="action-row"><b>{event} · {kind==="single"?"Single":"Average"} · {level}</b><span>{loading?"Loading…":rows.length+" ranked cubers"}</span></div>
        {rows.map((r,i)=>{const p=Array.isArray(r.profiles)?r.profiles[0]:r.profiles;const value=kind==="single"?r.single_seconds:r.average_seconds;return <article className="platform-card rank-line" key={r.user_id}><b>#{i+1}</b><div><Link href={p?.username?"/profile/"+p.username:"#"}>{p?.display_name||p?.username||"Solver"}</Link><small>{r.location_status==="verified"?([r.city,r.province,r.country_code].filter(Boolean).join(" · ")||"Verified location"):"Location not verified"}</small></div><strong>{value?.toFixed(3)}s</strong></article>})}
        {!loading&&msg&&<p role="status">{msg}</p>}
      </section>}
    <small>Only approved CUBEVERSE records are shown. Geographic rankings require separate location verification.</small>
  </main>;
}