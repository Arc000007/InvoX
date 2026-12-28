"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Languages, Mic, Volume2, ArrowUpRight, MapPin } from "lucide-react";
import { toast } from "sonner";
import Brand from "@/components/Brand";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth";

const examples = [
  ["मराठी", "mr", "व्यवसायाने ₹२,५०,००० मागितले आहेत. कमाल वार्षिक व्याजदर १२% आहे. परतफेडीची मुदत ९० दिवस आहे."],
  ["हिन्दी", "hi", "व्यवसाय ने ₹२,५०,००० का अनुरोध किया है। अधिकतम वार्षिक ब्याज दर १२% है। भुगतान की अवधि ९० दिन है।"],
  ["தமிழ்", "ta", "நிறுவனம் ₹2,50,000 கோரியுள்ளது. அதிகபட்ச ஆண்டு வட்டி விகிதம் 12%. திருப்பிச் செலுத்தும் காலம் 90 நாட்கள்."],
  ["English", "en", "The business is requesting ₹2,50,000 for 90 days at a maximum annual interest rate of 12%."],
];

export default function Home() {
  const { user, login, logout, isLoading } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [sample, setSample] = useState(examples[0]);
  const dashboard = user?.role === "admin" ? "/admin/dashboard" :
    user?.vendor_id ? `/vendor/${user.vendor_id}/dashboard` :
    user?.lender_id ? `/lender/${user.lender_id}/dashboard` : "/marketplace";

  async function demo() {
    if (user) return router.push("/marketplace");
    setBusy(true);
    try {
      await api.post("/seed/demo");
      const { data } = await api.post("/auth/login", {
        email: "lender1@invox.demo", password: "Demo@1234", otp_channel: "email",
      });
      if (!data.access_token) throw new Error();
      login(data);
      router.push("/marketplace");
    } catch {
      toast.error("Could not open the demo. Check the local API and demo accounts.");
      setBusy(false);
    }
  }

  return <main className="studio">
    <header className="wrap flex items-center justify-between py-6">
      <Brand />
      <nav className="flex gap-5 items-center text-sm font-medium">
        <a href="#guide" className="hidden sm:block">How it works</a>
        {user ? <button onClick={logout}>Sign out</button> : <Link href="/login">Sign in</Link>}
        <Link href={user ? dashboard : "/register"} className="outlineLink">{user ? "Dashboard" : "Register"} <ArrowUpRight size={15}/></Link>
      </nav>
    </header>
    <section className="wrap pitch">
      <div>
        <p className="eyebrow"><span className="seedDot"/> Invoice financing for Indian MSMEs</p>
        <h1>Invoice terms,<br/><em>in your language.</em></h1>
        <p className="lead">Find a business by voice. Check how much it needs, what rate it offers and when it plans to repay. Read or listen in 11 languages.</p>
        <div className="flex flex-wrap items-center gap-5 mt-8">
          <button disabled={busy || isLoading} onClick={demo} className="primary">{busy ? "Opening…" : user ? "Open marketplace" : "Try lender demo"} <ArrowRight size={18}/></button>
          <Link href="/register" className="text-sm font-semibold underline underline-offset-5">List an invoice</Link>
        </div>
        <p className="text-xs mt-4 text-[#546b63]">Demo accounts use sample data. No money changes hands.</p>
      </div>
      <div className="print">
        <div className="paper">
          <div className="flex justify-between items-center">
            <span className="eyebrow">Sample invoice</span><span className="flex items-center gap-1 text-xs"><MapPin size={14}/> Pune</span>
          </div>
          <h2 className="mt-5 text-2xl font-semibold tracking-tight">Sahyadri Tools</h2>
          <dl className="flex justify-between gap-2 my-5">
            {[["Requested", "₹2,50,000"], ["Max. annual rate", "12%"], ["Term", "90 days"]].map(([label, value]) =>
              <div key={label}><dt className="text-xs text-[#526760]">{label}</dt><dd className="font-semibold mt-1 sm:text-xl">{value}</dd></div>)}
          </dl>
          <div className="perforation"/>
          <div className="flex gap-1 flex-wrap my-5" aria-label="Sample language">
            {examples.map(item => <button key={item[1]} lang={item[1]} aria-pressed={sample === item} onClick={() => setSample(item)}>{item[0]}</button>)}
          </div>
          <p className="min-h-24 text-lg leading-8" lang={sample[1]} aria-live="polite">{sample[2]}</p>
        </div>
        <p className="mt-5 text-center text-xs text-white/85">Interactive example · No API key required</p>
      </div>
    </section>
    <section className="wrap guide" id="guide">
      <h2 className="eyebrow sm:col-span-3">How it works with Sarvam AI</h2>
      {([[Mic,"Search by voice","Say a city like Pune. Saaras turns your recording into an editable search."],
        [Languages,"Check the terms","Read the figures in your language or switch to Latin letters for pronunciation."],
        [Volume2,"Hear the summary","Generate audio with Bulbul and replay it while you check the original figures."]] as const).map(([Icon,title,description]) =>
          <article key={String(title)}><Icon size={23}/><h3 className="font-semibold mt-4 mb-2">{String(title)}</h3><p>{String(description)}</p></article>)}
    </section>
  </main>;
}
