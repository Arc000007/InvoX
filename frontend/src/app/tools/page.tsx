"use client";
import {useState,useEffect} from "react";
import ProtectedRoute from "@/components/ProtectedRoute";
import {VoiceSearch} from "@/components/ListingLanguage";
import VoiceAgent,{type AgentConfig} from "@/components/VoiceAgent";
import api,{getErrorMessage} from "@/lib/api";
import {useAuth} from "@/lib/auth";

type Usage={live:boolean;agent?:AgentConfig;cowork:boolean;today:number;limit:number;remaining:number|null;rows:[string,string,number,number][]};
type Result={mock:boolean;fields?:Record<string,string|number|null>;text?:string;audio?:string;summary?:string;listing_counts?:Record<string,number>};

function Tools(){
  const {user}=useAuth();
  const [status,update]=useState<Usage>();
  const [note,edit]=useState("");
  const [result,set]=useState<Record<string,Result>>({});
  const [busy,lock]=useState("");
  const [error,fail]=useState("");
  function refresh(){api.get("/sarvam/status").then(r=>update(r.data)).catch(e=>fail(getErrorMessage(e)));}
  useEffect(()=>{refresh();},[]);
  async function run(path:string,file?:File){
    fail("");lock(path);
    const body=new FormData();
    if(file)body.append("file",file);
    try{
      const r=await api.post("/sarvam/"+path,file?body:null,file?{headers:{"Content-Type":"multipart/form-data"}}:{});
      set(old=>({...old,[path]:r.data}));
    }catch(e){fail(getErrorMessage(e));}
    finally{lock("");refresh();}
  }
  const card="rounded-2xl bg-white border border-gray-100 p-6 space-y-4";
  const guide=result.onboarding, doc=result.document, brief=result.brief;
  return <main className="max-w-6xl mx-auto px-5 py-9 space-y-6">
    <h1>Language tools</h1>
    <p className="text-gray-500">{status?.live?"Live Sarvam · Calls may use credits. Use sample documents only.":"Local simulations · Sample results only. No Sarvam calls."}</p>
    {error&&<p role="alert" className="text-red-600">{error}</p>}
    {busy&&<p role="status">Working on {busy}…</p>}
    <div className="grid md:grid-cols-2 gap-5">
      <section className={card}>
        <h2 className="text-xl font-semibold">Review invoice fields</h2>
        <p>Document AI · Sample PDF up to three pages, JPEG or PNG. Maximum 5 MB. Uploaded on selection. Review only.</p>
        <input aria-label="Invoice file" type="file" accept="application/pdf,image/jpeg,image/png" disabled={!!busy||!status}
          onChange={e=>{const f=e.target.files?.[0];if(f){set(old=>{const copy={...old};delete copy.document;return copy;});run("document",f);}e.target.value="";}}/>
        {doc&&<><strong>{doc.mock?"Sample fields · unrelated to uploaded file":"Extracted fields · check against original"}</strong>
        {Object.entries(doc.fields||{}).map(([k,v])=><div className="flex justify-between gap-2 wrap-anywhere" key={k}><span>{k.replaceAll("_"," ")}</span><b>{v??"Needs review"}</b></div>)}</>}
      </section>
      <section className={card}>
        <h2 className="text-xl font-semibold">Draft a note</h2>
        <VoiceSearch dictate onQuery={text=>{edit(text);refresh();}}/>
        <textarea aria-label="Editable note" className="w-full border p-3" value={note} rows={3} onChange={e=>edit(e.target.value)} />
        <button className="text-blue-600" onClick={()=>navigator.clipboard.writeText(note)}>Copy draft</button>
      </section>
      <section className={card}><h2 className="text-xl font-semibold">Voice support</h2><VoiceAgent config={status?.agent}/></section>
      <section className={card}>
        <h2 className="text-xl font-semibold">Getting started</h2>
        <p>Content Studio voiceover workflow · Bulbul narration</p>
        <button className="primary" disabled={!!busy} onClick={()=>run("onboarding")}>Prepare guide</button>
        {guide&&<><p>{guide.text}</p>{guide.audio&&<audio className="w-full" controls src={"data:audio/wav;base64,"+guide.audio}/>}</>}
      </section>
      {user?.role==="admin"&&<section className={card}>
        <h2 className="text-xl font-semibold">Daily operations brief</h2>
        <p>Only listing counts and the UTC date are included. No customer records.</p>
        <button className="primary" disabled={!!busy||!status} onClick={()=>run("brief")}>{status?.cowork?"Send counts to Cowork":"Preview Cowork brief"}</button>
        {brief&&<><p>{brief.summary}</p>{Object.entries(brief.listing_counts||{}).map(([k,v])=><div key={k}>{k} · {v}</div>)}</>}
      </section>}
      <section className={card}>
        <h2 className="text-xl font-semibold">Estimated usage · UTC</h2>
        {status&&<><p>{user?.role==="admin"?"All users":"Your requests"} · ₹{status.today} / ₹{status.limit} today</p>
          {status.remaining!==null&&<p>Local budget remaining ₹{status.remaining}</p>}
          <p className="text-sm text-gray-500">Estimates include failed calls. This is independent of the Indus balance.</p>
          {status.rows.map(([service,state,count,cost])=><p key={service+state}>{service} · {state} × {count} · ₹{cost}</p>)}</>}
        <button className="text-blue-600" onClick={refresh}>Refresh usage</button>
      </section>
    </div>
  </main>;
}
export default function ToolsPage(){return <ProtectedRoute><Tools/></ProtectedRoute>;}
