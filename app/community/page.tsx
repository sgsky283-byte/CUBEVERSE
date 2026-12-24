"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {createClient} from "@/lib/supabase/client";
type Person={username:string;display_name:string};
type Post={id:string;user_id:string;body:string;status:string;created_at:string;profiles:Person|Person[]|null};
type Comment={id:string;post_id:string;user_id:string;body:string;created_at:string;profiles:Person|Person[]|null};
function person(value:Person|Person[]|null){return Array.isArray(value)?value[0]:value;}
export default function Community(){
 const [posts,setPosts]=useState<Post[]>([]),[comments,setComments]=useState<Comment[]>([]),[userId,setUserId]=useState(""),[draft,setDraft]=useState(""),[reply,setReply]=useState<Record<string,string>>({}),[msg,setMsg]=useState("Loading community…"),[busy,setBusy]=useState<string|null>(null);
 async function load(){
  const s=createClient();const [{data:{user}},{data,error}]=await Promise.all([s.auth.getUser(),s.from("community_posts").select("id,user_id,body,status,created_at,profiles(username,display_name)").order("created_at",{ascending:false}).limit(40)]);
  setUserId(user?.id||"");if(error){setMsg(error.message);return;}const rows=(data||[]) as Post[];setPosts(rows);
  if(rows.length){const q=await s.from("post_comments").select("id,post_id,user_id,body,created_at,profiles(username,display_name)").in("post_id",rows.map(x=>x.id)).order("created_at");setComments((q.data||[]) as Comment[]);}else setComments([]);
  setMsg(rows.length?"":"No community posts yet. Start the conversation.");
 }
 useEffect(()=>{load()},[]);
 async function publish(e:React.FormEvent){e.preventDefault();if(!userId){location.href="/login";return;}setBusy("post");const {error}=await createClient().from("community_posts").insert({user_id:userId,body:draft.trim(),status:"pending"});if(error)setMsg(error.message);else{setDraft("");setMsg("Post submitted. It will appear publicly after moderation.");}await load();setBusy(null);}
 async function comment(post:Post){if(!userId){location.href="/login";return;}const body=(reply[post.id]||"").trim();if(!body)return;setBusy(post.id);const {error}=await createClient().from("post_comments").insert({post_id:post.id,user_id:userId,body});if(error)setMsg(error.message);else setReply(v=>({...v,[post.id]:""}));await load();setBusy(null);}
 return <main className="platform-page"><Link href="/portal">← Platform</Link><div className="eyebrow">THE CUBING COMMUNITY</div><h1>Community hub</h1><p>Share progress, discuss methods, celebrate milestones, and help other solvers. New posts are reviewed before public display.</p>
  <form className="platform-card platform-form" onSubmit={publish}><label>Share something with the community<textarea required minLength={1} maxLength={3000} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Your latest PB, a question about F2L, or a cubing milestone…"/></label><small>{draft.length}/3000 · Posts are reviewed before publication.</small><button className="primary-btn" disabled={busy==="post"||!draft.trim()}>{busy==="post"?"Submitting…":"Submit post for review"}</button></form>
  <h2>Community feed</h2>{posts.map(p=>{const author=person(p.profiles);const own=p.user_id===userId;return <article className="platform-card" key={p.id}><div className="action-row"><b>{author?.display_name||author?.username||"Cuber"}</b><small>{new Date(p.created_at).toLocaleString()}</small>{p.status!=="published"&&<small>{p.status==="pending"?"PENDING REVIEW":"HIDDEN"}</small>}</div><p style={{whiteSpace:"pre-wrap"}}>{p.body}</p>
   {p.status==="published"&&<><div className="community-comments">{comments.filter(c=>c.post_id===p.id).map(c=>{const a=person(c.profiles);return <p key={c.id}><b>{a?.display_name||a?.username||"Cuber"}:</b> {c.body}</p>})}</div><form className="action-row" onSubmit={e=>{e.preventDefault();comment(p)}}><input aria-label="Write a comment" maxLength={1200} value={reply[p.id]||""} onChange={e=>setReply(v=>({...v,[p.id]:e.target.value}))} placeholder="Write a helpful comment…"/><button disabled={busy===p.id||!(reply[p.id]||"").trim()}>Comment</button></form></>}
   {own&&p.status==="pending"&&<small>Your post is waiting for moderator approval.</small>}</article>})}
  {msg&&<p role="status">{msg}</p>}
 </main>;
}