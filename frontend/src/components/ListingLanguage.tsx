"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import evidence from "@/data/pune.json";
import type { MarketplaceBrowseItem } from "@/lib/types";

const voiceLanguages = {
  hi: "हिन्दी", mr: "मराठी", ta: "தமிழ்", te: "తెలుగు", bn: "বাংলা",
  gu: "ગુજરાતી", kn: "ಕನ್ನಡ", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ", od: "ଓଡ଼ିଆ", en: "English",
};

const languages = {
  ...voiceLanguages, as: "Assamese", brx: "Bodo", doi: "Dogri", ks: "Kashmiri",
  kok: "Konkani", mai: "Maithili", mni: "Manipuri", ne: "Nepali", sa: "Sanskrit",
  sat: "Santali", sd: "Sindhi", ur: "Urdu",
};

type Listing = Pick<MarketplaceBrowseItem, "id" | "business_name" | "business_city" | "requested_amount" | "max_interest_rate" | "repayment_period_days">;
type Summary = { notice?: string; offline?: boolean; text: string; roman?: string; audio?: string };

export function ListingLanguage({ listing }: { listing: Listing }) {
  const recorded = listing.id === 4 && listing.business_name === "Pawar Auto Components Pvt Ltd"
    && listing.business_city === "Pune" && listing.requested_amount === 156704
    && listing.max_interest_rate === 15 && listing.repayment_period_days === 90;
  const [language, setLanguage] = useState(recorded ? "mr-IN" : "hi-IN");
  const code = language.split("-")[0] as keyof typeof evidence.translations;
  const [summary, setSummary] = useState<Summary>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const [question, ask] = useState("");
  async function answer() {
    setBusy(true);
    setError("");
    setSummary(undefined);
    try {
      const {data} = await api.post("/sarvam/explain", {listing:listing.id, question});
      setSummary({text:data.text,offline:data.mock});
    } catch(e) {setError(getErrorMessage(e));} finally {setBusy(false);}
  }

  async function explain(action: "read" | "listen" | "roman") {
    setSummary(undefined);
    setBusy(true);
    setError("");
    try {
      const response = await api.post<Summary>("/sarvam/terms", {
        amount: listing.requested_amount, rate: listing.max_interest_rate,
        days: listing.repayment_period_days, language, action,
      });
      setSummary(response.data);
    } catch (err) {
      setError(getErrorMessage(err, "Could not load the summary."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mb-6 rounded-2xl border border-indigo-200 bg-blue-50 p-6 text-sm text-gray-900">
      <h2 className="text-xl font-semibold">Financing terms in your language</h2>
      {!recorded && <p className="mt-1 text-xs text-gray-500">Sarvam uses only the amount, rate and term. Without a key, read local examples in Hindi, Marathi, Tamil or English.</p>}
      <fieldset disabled={busy} className="my-3 flex flex-wrap items-center gap-3 disabled:opacity-60">
        <select aria-label="Summary language" className="rounded-lg bg-white border border-gray-200 p-2" value={language}
          onChange={e => { setLanguage(e.target.value); setSummary(undefined); setError(""); }}>
          {Object.entries(languages).filter(([key]) => !recorded || key !== "en").map(([code, name]) => <option key={code} value={code + "-IN"}>{name}</option>)}
        </select>
        {!recorded && <button onClick={() => explain("read")} className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Read</button>}
        {language.split("-")[0] in voiceLanguages && language !== "en-IN" && <button onClick={() => explain("roman")} className="text-indigo-700">Show in Latin letters</button>}
        {language.split("-")[0] in voiceLanguages && <button onClick={() => explain("listen")} className="flex items-center gap-1 text-indigo-700"><Volume2 size={16}/> Get audio</button>}
      </fieldset>
      {recorded && <div className="grid gap-4 md:grid-cols-2 mb-5">
        <div className="rounded-xl border bg-white p-4"><h3 className="font-semibold mb-2">Original English</h3>
          <p lang="en" className="leading-7">{evidence.source}</p></div>
        <div className="rounded-xl border bg-white p-4" aria-live="polite"><h3 className="font-semibold mb-2">Recorded Sarvam translation</h3>
          <p lang={language} dir="auto" className="leading-7">{evidence.translations[code].text}</p>
          <small className="block mt-3">sarvam-translate:v1 · Saved response</small></div>
      </div>}
      <div className="flex gap-2 mb-3 flex-wrap">
        <input className="border px-4 py-3 flex-1 min-w-48" aria-label="Question" maxLength={400}
          value={question} onChange={e=>ask(e.target.value)} placeholder="What does the annual rate mean?" />
        <button className="primary" disabled={busy || question.trim().length<3} onClick={answer}>Explain terms</button>
      </div>
      <p className="text-xs">Prism and Sarvam 105B receive your question and listing figures in live mode. Exclude personal information.</p>
      <div aria-live="polite" className="space-y-2 leading-7">
        {busy && <p>Preparing summary…</p>}
        {error && <p className="text-red-700">{error}</p>}
        {summary?.offline && <p className="eyebrow">Local template · No API call</p>}
        {summary?.notice && <p>{summary.notice}</p>}
        {summary && <p className="text-lg" lang={language}>{summary.text}</p>}
        {summary?.roman && <p className="text-gray-600">{summary.roman}</p>}
        {summary?.audio && <audio controls className="w-full" src={"data:audio/wav;base64," + summary.audio}/>}
      </div>
    </section>
  );
}

export function VoiceSearch({ onQuery, dictate=false }: { dictate?:boolean; onQuery: (value: string) => void }) {
  const [liveSearch, setLiveSearch] = useState(false);
  useEffect(() => {
    if (!dictate) api.get("/sarvam/status").then(r => setLiveSearch(r.data.voice_search_live)).catch(() => {});
  }, [dictate]);
  const recorder = useRef<MediaRecorder | null>(null);
  const [phase, setPhase] = useState("idle");
  const [error, setError] = useState("");
  useEffect(() => () => {
    const active = recorder.current;
    if (active) {
      active.onstop = null;
      active.stream.getTracks().forEach(track => track.stop());
    }
  }, []);

  async function record() {
    if (recorder.current?.state === "recording") {
      recorder.current.stop();
      return;
    }
    setError("");
    setPhase("waiting");
    let stream: MediaStream | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mic = new MediaRecorder(stream);
      recorder.current = mic;
      const chunks: Blob[] = [];
      mic.ondataavailable = e => chunks.push(e.data);
      mic.onstop = async () => {
        mic.stream.getTracks().forEach(track => track.stop());
        setPhase("waiting");
        const body = new FormData();
        body.append("file", new Blob(chunks, { type: mic.mimeType }), "search");
        try {
          const result = await api.post("/sarvam/search?dictate="+dictate, body, { headers: { "Content-Type": "multipart/form-data" } });
          onQuery(result.data.query);
          if (!result.data.mock) setError("Heard: " + result.data.query);
          if(result.data.mock) setError("Sample response · audio was not transcribed");
        } catch (err) {
          setError(getErrorMessage(err, "Could not hear that. Try typing the city."));
        } finally {
          setPhase("idle");
        }
      };
      mic.start();
      setPhase("recording");
      window.setTimeout(() => { if (mic.state === "recording") mic.stop(); }, 7000);
    } catch {
      stream?.getTracks().forEach(track => track.stop());
      setError("Microphone unavailable. Allow access over HTTPS or type your search.");
      setPhase("idle");
    }
  }

  return <div className="mt-3 flex flex-wrap items-center gap-3 text-xs">
    <button disabled={phase === "waiting"} onClick={record} className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 font-semibold hover:bg-white/25">
      {phase === "recording" ? <><Square size={14}/> Stop and search</> : <><Mic size={14}/>{phase === "waiting" ? "Please wait…" : dictate ? "Dictate note" : "Voice search"}</>}
    </button>
    <span role="status">{error || (dictate ? "Record a seven-second note. Live mode sends audio to Sarvam." : liveSearch ? "Live Saaras · Speak a city or category. Up to seven seconds of audio is sent to Sarvam." : "Mock voice search returns Pune.")}</span>
  </div>;
}
