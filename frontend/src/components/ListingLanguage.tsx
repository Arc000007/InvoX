"use client";

import { useEffect, useRef, useState } from "react";
import { Mic, Square, Volume2 } from "lucide-react";
import api, { getErrorMessage } from "@/lib/api";
import type { MarketplaceBrowseItem } from "@/lib/types";

const languages = {
  hi: "हिन्दी", mr: "मराठी", ta: "தமிழ்", te: "తెలుగు", bn: "বাংলা",
  gu: "ગુજરાતી", kn: "ಕನ್ನಡ", ml: "മലയാളം", pa: "ਪੰਜਾਬੀ", od: "ଓଡ଼ିଆ", en: "English",
};

type Listing = Pick<MarketplaceBrowseItem, "requested_amount" | "max_interest_rate" | "repayment_period_days">;
type Summary = { offline?: boolean; text: string; roman?: string; audio?: string };

export function ListingLanguage({ listing }: { listing: Listing }) {
  const [language, setLanguage] = useState("hi-IN");
  const [summary, setSummary] = useState<Summary>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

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
    <section className="mb-6 rounded-2xl border border-indigo-200 bg-[#edf4e6] p-6 text-sm text-gray-900">
      <h2 className="text-xl font-semibold">Financing terms in your language</h2>
      <p className="mt-1 text-xs text-gray-500">Sarvam uses only the amount, rate and term. Without a key, read local examples in Hindi, Marathi, Tamil or English.</p>
      <fieldset disabled={busy} className="my-3 flex flex-wrap items-center gap-3 disabled:opacity-60">
        <select aria-label="Summary language" className="rounded-lg bg-white border border-gray-200 p-2" value={language}
          onChange={e => { setLanguage(e.target.value); setSummary(undefined); setError(""); }}>
          {Object.entries(languages).map(([code, name]) => <option key={code} value={code + "-IN"}>{name}</option>)}
        </select>
        <button onClick={() => explain("read")} className="rounded-lg bg-indigo-600 px-4 py-2 text-white">Read</button>
        {language !== "en-IN" && <button onClick={() => explain("roman")} className="text-indigo-700">Show in Latin letters</button>}
        <button onClick={() => explain("listen")} className="flex items-center gap-1 text-indigo-700"><Volume2 size={16}/> Get audio</button>
      </fieldset>
      <div aria-live="polite" className="space-y-2 leading-7">
        {busy && <p>Preparing summary…</p>}
        {error && <p className="text-red-700">{error}</p>}
        {summary?.offline && <p className="eyebrow">Local template · No API call</p>}
        {summary && <p className="text-lg" lang={language}>{summary.text}</p>}
        {summary?.roman && <p className="text-gray-600">{summary.roman}</p>}
        {summary?.audio && <audio controls className="w-full" src={"data:audio/wav;base64," + summary.audio}/>}
      </div>
    </section>
  );
}

export function VoiceSearch({ onQuery }: { onQuery: (value: string) => void }) {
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
          const result = await api.post("/sarvam/search", body, { headers: { "Content-Type": "multipart/form-data" } });
          onQuery(result.data.query);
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

  return <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-white">
    <button disabled={phase === "waiting"} onClick={record} className="flex items-center gap-2 rounded-full bg-white/15 px-3 py-2 font-semibold hover:bg-white/25">
      {phase === "recording" ? <><Square size={14}/> Stop and search</> : <><Mic size={14}/>{phase === "waiting" ? "Please wait…" : "Voice search"}</>}
    </button>
    <span role="status">{error || "Say a city or category. Up to 7 seconds of audio goes to Sarvam."}</span>
  </div>;
}
