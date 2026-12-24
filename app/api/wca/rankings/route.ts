import { NextRequest, NextResponse } from "next/server";

const API = "https://wca-rest-api.robiningelbrecht.be";
const EVENTS = new Set(["222","333","444","555","666","777","333oh","333bf","333fm","clock","minx","pyram","skewb","sq1"]);
const REGIONS = new Set(["world","africa","asia","europe","north-america","oceania","south-america"]);
type WcaRankItem={personId:string;eventId:string;best:number;rank?:{world?:number;continent?:number;country?:number}};
type WcaPerson={id:string;name:string;country?:string;rank?:{singles?:Array<{eventId:string;best:number;rank?:{world?:number;continent?:number;country?:number}}>;averages?:Array<{eventId:string;best:number;rank?:{world?:number;continent?:number;country?:number}}>}};
async function readJson(path:string){
  const response=await fetch(API+path,{next:{revalidate:3600}});
  if(!response.ok) throw new Error("WCA data source is temporarily unavailable.");
  return response.json();
}
export async function GET(request:NextRequest){
  const params=request.nextUrl.searchParams;
  const event=(params.get("event")||"333").toLowerCase();
  const kind=params.get("kind")==="single"?"single":"average";
  const rawRegion=(params.get("region")||"world").toLowerCase();
  const region=rawRegion==="country"?(params.get("country")||"").toUpperCase():rawRegion;
  if(!EVENTS.has(event)) return NextResponse.json({error:"Unsupported WCA event."},{status:400});
  if(!(REGIONS.has(region)||/^[A-Z]{2}$/.test(region))) return NextResponse.json({error:"Choose world, a continent, or a two-letter country code."},{status:400});
  try{
    const [ranking,version]=await Promise.all([
      readJson("/rank/"+encodeURIComponent(region)+"/"+kind+"/"+encodeURIComponent(event)+".json"),
      readJson("/version.json")
    ]);
    const items=(ranking.items||[]) as WcaRankItem[];
    const requestedLimit=Number(params.get("limit")||30);
    const limit=Number.isFinite(requestedLimit)?Math.min(30,Math.max(1,Math.floor(requestedLimit))):30;
    const top=items.slice(0,limit);
    const people=await Promise.all(top.map(async item=>{
      try{
        const person=await readJson("/persons/"+encodeURIComponent(item.personId)+".json") as WcaPerson;
        return {personId:item.personId,name:person.name||item.personId,country:person.country||"",best:item.best,rank:item.rank||null};
      }catch{
        return {personId:item.personId,name:item.personId,country:"",best:item.best,rank:item.rank||null};
      }
    }));
    return NextResponse.json({
      source:"World Cube Association results export via WCA Software Team-endorsed unofficial read API",
      sourceUrl:"https://www.worldcubeassociation.org/results",
      apiUrl:"https://wca-rest-api.robiningelbrecht.be",
      exportDate:version.export_date||version.exportDate||null,
      region,kind,event,total:ranking.total??items.length,items:people
    },{headers:{"Cache-Control":"public, s-maxage=3600, stale-while-revalidate=86400"}});
  }catch(error){
    return NextResponse.json({error:error instanceof Error?error.message:"Unable to load WCA rankings."},{status:502});
  }
}
