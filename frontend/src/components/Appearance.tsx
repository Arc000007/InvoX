"use client";

import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { Toaster } from "sonner";

const options = [["light", Sun], ["system", Monitor], ["dark", Moon]] as const;
type Mode = (typeof options)[number][0];

export default function Appearance() {
  const [mode, setMode] = useState<Mode>("system");

  useEffect(() => {
    function sync() {
      let saved: string | null = null;
      try { saved = localStorage.getItem("invox.appearance"); } catch {}
      const value = saved === "dark" || saved === "light" ? saved : "system";
      document.documentElement.dataset.mode = value;
      setMode(value);
    }
    sync();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function change(next: Mode) {
    setMode(next);
    document.documentElement.dataset.mode = next;
    try { localStorage.setItem("invox.appearance", next); } catch {}
  }

  return <>
    <div className="appearance" role="group" aria-label="Appearance">
      {options.map(([name, Icon]) => (
        <button type="button" key={name} aria-pressed={mode === name}
          title={name === "system" ? "Match device appearance" : name + " mode"}
          aria-label={name + " mode"} onClick={() => change(name)}>
          <Icon size={17} strokeWidth={1.8} />
        </button>
      ))}
    </div>
    <Toaster position="top-right" theme={mode} richColors />
  </>;
}
