"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type Row={id:string;user_id:string;event_code:string;single_seconds:number|null;average_seconds:number|null;country_code:string|null;province:string|null;city:string|null;location_status:string;profiles:{username:string;display_name:string}|{username:string;display_name:string}[]|null};
type WcaItem={personId:string;name:string;country:string;best:number;rank:{world?:number;continent?:number;country?:number}|null};
type WcaData={items:WcaItem[];total:number;exportDate:string|null;sourceUrl:string;error?:string};
const events=["222","333","444","555","666","777","333oh","333bf","333fm","clock","minx","pyram","skewb","sq1"];
const continents=[["africa","Africa"],["asia","Asia"],["europe","Europe"],["north-america","North America"],["oceania","Oceania"],["south-america","South America"]];
function wcaValue(value:number,event:string,kind:string){
  if(value===-1)return "DNF";
  if(value===-2)return "DNS";
  if(value===0)return "—";
  if(event==="333fm")return kind==="average"?(value/100).toFixed(2)+" moves":value+" moves";
  return (value/100).toFixed(2)+"s";
}
export default function Rankings(){
  const [source,setSource]=useState<"cubeverse"|"wca">("wca"),[event,setEvent]=useState("333"),[kind,setKind]=useState<"average"|"single">("average");
  const [level,setLevel]=useState("global"),[country,setCountry]=useState(""),[province,setProvince]=useState(""),[city,setCity]=useState("");
  const [rows,setRows]=useState<Row[]>([]),[loading,setLoading]=useState(false),[msg,setMsg]=useState("");
  const [wcaRegion,setWcaRegion]=useState("world"),[wcaCountry,setWcaCountry]=useState("IR"),[wca,setWca]=useState<WcaData|null>(null),[wcaLoading,setWcaLoading]=useState(false),[wcaError,setWcaError]=useState("");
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
  useEffect(()=>{if(source!=="wca")return;let live=true;(async()=>{
    setWcaLoading(true);setWcaError("");setWca(null);
    const region=wcaRegion==="country"?"&region=country&country="+encodeURIComponent(wcaCountry.trim().toUpperCase()):"&region="+encodeURIComponent(wcaRegion);
    try{
      const response=await fetch("/api/wca/rankings?event="+encodeURIComponent(event)+"&kind="+kind+region);
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Could not load WCA rankings.");
      if(live)setWca(data as WcaData);
    }catch(error){if(live)setWcaError(error instanceof Error?error.message:"WCA data unavailable.");}
    finally{if(live)setWcaLoading(false);}
  })();return()=>{live=false};},[source,event,kind,wcaRegion,wcaCountry]);
  const officialRankKey=wcaRegion==="world"?"world":wcaRegion==="country"?"country":"continent";
  const wcaUrl="https://www.worldcubeassociation.org/results/rankings/"+event+"/"+kind;
  return <main className="platform-page">
    <Link href="/portal">← Platform</Link><div className="eyebrow">GLOBAL SPEEDCUBING RESULTS</div><h1>Rankings</h1>
    <p>Official WCA results are imported from the WCA results dataset. CUBEVERSE community results remain separate and require independent approval.</p>
    <div className="action-row"><button className={source==="wca"?"primary-btn":""} onClick={()=>setSource("wca")}>Official WCA</button><button className={source==="cubeverse"?"primary-btn":""} onClick={()=>setSource("cubeverse")}>CUBEVERSE</button></div>
    <section className="platform-card">
      <div className="platform-form">
        <label>Event<select value={event} onChange={e=>setEvent(e.target.value)}>{events.map(x=><option key={x} value={x}>{x}</option>)}</select></label>
        <label>Result type<select value={kind} onChange={e=>setKind(e.target.value as "single"|"average")}><option value="average">Average</option><option value="single">Single</option></select></label>
        {source==="wca"?<>
          <label>Official WCA region<select value={wcaRegion} onChange={e=>setWcaRegion(e.target.value)}><option value="world">World</option>{continents.map(([id,name])=><option key={id} value={id}>{name}</option>)}<option value="country">Country</option></select></label>
          {wcaRegion==="country"&&<label>WCA country code (2 letters)<input maxLength={2} value={wcaCountry} onChange={e=>setWcaCountry(e.target.value.toUpperCase())} placeholder="IR"/></label>}
        </>:<>
          <label>Ranking level<select value={level} onChange={e=>setLevel(e.target.value)}><option value="global">Global</option><option value="country">Country</option><option value="province">Province / State</option><option value="city">City</option></select></label>
          {level!=="global"&&<label>Country code (3 letters)<input maxLength={3} value={country} onChange={e=>setCountry(e.target.value.toUpperCase())} placeholder="IRN"/></label>}
          {(level==="province"||level==="city")&&<label>Province / State<input value={province} onChange={e=>setProvince(e.target.value)} placeholder="Yazd"/></label>}
          {level==="city"&&<label>City<input value={city} onChange={e=>setCity(e.target.value)} placeholder="Yazd"/></label>}
        </>}
      </div>
    </section>
    {source==="wca"?<section className="platform-card wca-ranking">
      <div className="wca-heading"><div><div className="eyebrow">OFFICIAL DATA · WCA</div><h2>{event} · {kind==="single"?"Single":"Average"}</h2></div><span className="wca-live-pill">WCA DATA</span></div>
      {wcaLoading&&<p>Loading official rankings…</p>}
      {wcaError&&<p role="alert">{wcaError}</p>}
      {!wcaLoading&&wca?.items.map((r,i)=><article className="platform-card rank-line wca-rank-line" key={r.personId}>
        <b>#{r.rank?.[officialRankKey]??i+1}</b><div><strong>{r.name}</strong><small>{r.personId} · {r.country||"Country unavailable"}</small></div><strong>{wcaValue(r.best,event,kind)}</strong>
      </article>)}
      {!wcaLoading&&wca&&<div className="wca-source-note"><p>Showing {wca.items.length} of {wca.total.toLocaleString()} listed results.</p><p>Dataset export date: {wca.exportDate?new Date(wca.exportDate).toLocaleDateString():"Not supplied"}. Data is refreshed daily by the upstream API, not live during competitions.</p><a href={wcaUrl} target="_blank" rel="noreferrer">Verify on the official WCA website ↗</a></div>}
      <p className="wca-source-note">Source: WCA results dataset via a read-only API recommended by the WCA Software Team. CUBEVERSE is independent and is not an official WCA service.</p>
    </section>:<section className="platform-card">
      <div className="action-row"><b>{event} · {kind==="single"?"Single":"Average"} · {level}</b><span>{loading?"Loading…":rows.length+" ranked cubers"}</span></div>
      {rows.map((r,i)=>{const p=Array.isArray(r.profiles)?r.profiles[0]:r.profiles;const value=kind==="single"?r.single_seconds:r.average_seconds;return <article className="platform-card rank-line" key={r.user_id}><b>#{i+1}</b><div><Link href={p?.username?"/profile/"+p.username:"#"}>{p?.display_name||p?.username||"Solver"}</Link><small>{r.location_status==="verified"?([r.city,r.province,r.country_code].filter(Boolean).join(" · ")||"Verified location"):"Location not verified"}</small></div><strong>{value?.toFixed(3)}s</strong></article>})}
      {!loading&&msg&&<p role="status">{msg}</p>}
    </section>}
    <small>WCA rankings cover world, continental and national levels. Province and city rankings are independent CUBEVERSE tables.</small>
  </main>;
}