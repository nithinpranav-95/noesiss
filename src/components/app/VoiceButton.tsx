import { useEffect, useRef, useState } from "react";
import { Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type Recognition = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void; onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null; onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };

function getCtor(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null) as (new () => Recognition) | null;
}

/** Browser dictation: appends spoken words to the current text. Hidden when the browser has no speech support. */
export function VoiceButton({ value, onChange, disabled }: { value: string; onChange: (v: string) => void; disabled?: boolean }) {
  const [supported, setSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const rec = useRef<Recognition | null>(null);
  const base = useRef("");
  useEffect(() => { setSupported(!!getCtor()); return () => rec.current?.stop(); }, []);
  if (!supported) return null;

  function start() {
    const Ctor = getCtor(); if (!Ctor) return;
    const r = new Ctor();
    r.lang = navigator.language || "en-US"; r.continuous = true; r.interimResults = true;
    base.current = value ? value.replace(/\s*$/, " ") : "";
    let finalText = "";
    r.onresult = (e) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i]; if (!res) continue;
        if (res.isFinal) finalText += res[0].transcript + " "; else interim += res[0].transcript;
      }
      onChange((base.current + finalText + interim).trimStart());
    };
    r.onerror = (e) => { if (e.error === "not-allowed" || e.error === "service-not-allowed") toast.error("Microphone access was blocked. You can keep typing instead."); };
    r.onend = () => setListening(false);
    rec.current = r; r.start(); setListening(true);
  }
  function stop() { rec.current?.stop(); setListening(false); }

  return listening
    ? <Button type="button" variant="destructive" size="sm" onClick={stop}><Square className="h-4 w-4" /><span className="h-2 w-2 animate-pulse rounded-full bg-current" />Stop recording</Button>
    : <Button type="button" variant="outline" size="sm" onClick={start} disabled={disabled}><Mic className="h-4 w-4" />Speak</Button>;
}
