"use client";
import { useRef, useState, useEffect } from "react";
import api from "@/lib/api";

export type AgentConfig={org_id:string; workspace_id:string; app_id:string};

export default function VoiceAgent({config,locked}:{config?:AgentConfig;locked?:boolean}) {
  const [code,setCode]=useState("");
  const [active,setActive]=useState(false);
  const [message,setMessage]=useState("");
  const agent=useRef<{stop:()=>Promise<void>}|null>(null);
  const timer=useRef<number>(0);
  const generation=useRef(0);
  function release(){
    generation.current++;
    clearTimeout(timer.current);
    const current=agent.current;
    agent.current=null;
    if(current) void current.stop().catch(()=>{});
  }
  useEffect(()=>release,[]);
  async function toggle(){
    if(active){release();setActive(false);return;}
    if(!config){setMessage("Simulation · You asked how to review an invoice. Open Marketplace, select Review terms and compare the amount, annual rate and term. No microphone connected.");return;}
    const id=++generation.current;
    setActive(true);
    setMessage("Connecting…");
    try{
      const {ConversationAgent,BrowserAudioInterface,InteractionType}=await import("@sarvam/voice-agents-sdk/browser");
      if(id!==generation.current)return;
      const call=new ConversationAgent({
        apiKey:"",baseUrl:api.defaults.baseURL+"/sarvam/",
        customHeaders:{...(locked?{"X-Voice-Code":code.trim()}:{}),Authorization:"Bearer "+localStorage.getItem("invox_access_token")},
        config:{...config,user_identifier:crypto.randomUUID(),user_identifier_type:"custom",
          interaction_type:InteractionType.CALL,input_sample_rate:16000,output_sample_rate:16000},
        audioInterface:new BrowserAudioInterface(),
        transcriptCallback:async msg=>{if(id===generation.current)setMessage(msg.content);}
      });
      agent.current=call;
      timer.current=window.setTimeout(()=>{release();setActive(false);setMessage("Session ended.");},50000);
      await call.start();
      if(id!==generation.current) await call.stop();
      else setMessage("Connected. Ask about using InvoX.");
    }catch{if(id===generation.current){release();setActive(false);setMessage("Could not connect. Check your voice code, microphone permission and usage limits.");}}
  }
  return <><p>{config?"Live microphone session · 50 seconds maximum in this tab. Do not share personal data.":"Demo conversation · no microphone or credits."}</p>
    {config&&locked&&<label className="block">Private demo code
      <input type="password" autoComplete="off" className="block w-full border rounded-xl p-3 mt-2" value={code} onChange={e=>setCode(e.target.value)} placeholder="Enter your InvoX voice code"/>
    </label>}
    <button disabled={!!config&&locked&&!active&&!code.trim()} className="primary" onClick={toggle}>{active?"End session":config?"Start voice session":"Preview voice support"}</button>
    <p role="status">{message}</p></>;
}
