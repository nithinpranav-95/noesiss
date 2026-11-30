import { useEffect, useState } from "react";
import { ChevronDown, ChevronUp, FileText, Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";

const details = [
  { title: "Order received", fact: "Takeout orders run late during the lunch period. Arrival rates are not given." },
  { title: "Grill line", fact: "The grill runs at 60% capacity. Management proposes hiring two more kitchen staff." },
  { title: "Bag, check, hand over", fact: "The scenario does not yet identify where orders wait. What would you measure here?" },
];

export function BottleneckCase({ title, scenario, reveal }: { title: string; scenario: string; reveal: boolean }) {
  const [playing, setPlaying] = useState(false);
  const [phase, setPhase] = useState(0);
  const [selected, setSelected] = useState(1);
  const [fullText, setFullText] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setPhase((p) => (p + 1) % 101), 80);
    return () => window.clearInterval(timer);
  }, [playing]);
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!media.matches);
    const changed = () => { if (media.matches) setPlaying(false); };
    media.addEventListener("change", changed);
    return () => media.removeEventListener("change", changed);
  }, []);
  const detail = details[selected] ?? details[1];
  return <section aria-label="Animated pickup counter case" className="mb-8 border-y border-foreground/60 py-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <p className="font-mono text-xs uppercase tracking-widest text-primary">Case brief · lunch service</p>
      <Button variant="ghost" size="sm" aria-expanded={fullText} onClick={() => setFullText((v) => !v)}><FileText />{fullText ? "Hide full text" : "View full text"}{fullText ? <ChevronUp /> : <ChevronDown />}</Button>
    </div>
    <h2 className="text-3xl">{title}</h2>
    <div className="mt-5 grid grid-cols-2 divide-x border-y py-3">
      <div className="pr-4"><p className="font-display text-3xl text-primary">18 min</p><p className="text-sm text-muted-foreground">Takeout delay at lunch</p></div>
      <div className="pl-4"><p className="font-display text-3xl">60%</p><p className="text-sm text-muted-foreground">Grill capacity in use</p></div>
    </div>
    <figure className="my-4" aria-label={reveal ? "Order flow, with verified feedback showing waiting at bagging" : "Order flow with spare grill capacity; the location of the delay is unknown"}>
      <svg viewBox="0 0 720 240" className="block aspect-[3/1] w-full overflow-visible" role="img" aria-label="Orders pass from receipt to the grill and then to handover">
        <defs><marker id="pickup-arrow" markerWidth="8" markerHeight="8" refX="6" refY="4" orient="auto"><path d="M0 1 L6 4 L0 7" fill="none" stroke="currentColor" /></marker></defs>
        <g className="text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M130 123 H264 M434 123 H566" markerEnd="url(#pickup-arrow)" />
          <path d="M32 200 H686" strokeDasharray="4 6" />
        </g>
        <g className="fill-secondary stroke-foreground" strokeWidth="2">
          <rect x="30" y="75" width="100" height="96" rx="4" />
          <rect x="266" y="58" width="168" height="128" rx="4" />
          <rect x="570" y="75" width="112" height="96" rx="4" />
        </g>
        <g className="fill-foreground" fontFamily="var(--font-sans)" fontSize="17" textAnchor="middle">
          <text x="80" y="32">Order</text><text x="350" y="32">Grill</text><text x="626" y="32">Handover</text>
        </g>
        <g className="stroke-foreground" strokeWidth="2" fill="none"><path d="M57 98 H103 M57 110 H95 M57 122 H103 M57 134 H86" /><path d="M600 108 H652 L660 151 H592 Z M612 108 V98 Q626 80 640 98 V108" /></g>
        {Array.from({ length: 10 }, (_, i) => <rect key={i} x={284 + i * 13} y="95" width="9" height="51" className={i < 6 ? "fill-chart-3" : "fill-background stroke-border"} />)}
        <text x="350" y="171" textAnchor="middle" fontSize="16" className="fill-muted-foreground">40% spare</text>
        <g className="fill-primary stroke-background" strokeWidth="2">{[0, 1, 2].map((n) => <rect key={n} x={148 + ((phase + n * 33) % 100) * 0.88} y="114" width="16" height="16" rx="2" />)}</g>
        {reveal ? <g className="fill-primary">{[0, 1, 2, 3, 4, 5].map((n) => <rect key={n} x={463 + (n % 3) * 22} y={98 + Math.floor(n / 3) * 24} width="16" height="16" rx="2" />)}<text x="514" y="67" textAnchor="middle" fontSize="16">Waiting to be bagged</text></g> : <g><circle cx="508" cy="123" r="19" className="fill-background stroke-muted-foreground" strokeDasharray="3 4" /><text x="508" y="130" textAnchor="middle" fontSize="23" className="fill-muted-foreground">?</text></g>}
        <text x="359" y="226" textAnchor="middle" fontSize="17" className="fill-muted-foreground">18-minute delay · where does the wait happen?</text>
      </svg>
      <figcaption className="text-xs text-muted-foreground">{reveal ? "Verified feedback: one person bags, checks and hands over every order. Motion is illustrative, not measured throughput." : "Flow is schematic; stage timings and queue sizes are not provided."}</figcaption>
    </figure>
    <div className="mb-4 flex items-center gap-3">
      <Button size="icon" variant="outline" aria-label={playing ? "Pause order flow" : "Play order flow"} title={playing ? "Pause order flow" : "Play order flow"} onClick={() => setPlaying((v) => !v)}>{playing ? <Pause /> : <Play />}</Button>
      <Slider thumbLabel="Order flow position" min={0} max={100} step={1} value={[phase]} onValueChange={(v) => { setPlaying(false); setPhase(v[0] ?? 0); }} className="flex-1" />
      <Button size="icon" variant="ghost" aria-label="Reset order flow" title="Reset order flow" onClick={() => { setPhase(0); setPlaying(false); }}><RotateCcw /></Button>
    </div>
    <div className="grid grid-cols-3 gap-2">{details.map((d, i) => <Button key={d.title} variant={selected === i ? "secondary" : "ghost"} aria-pressed={selected === i} onClick={() => setSelected(i)} className="h-auto min-h-11 whitespace-normal px-2 text-xs sm:text-sm">{d.title}</Button>)}</div>
    <div className="mt-3 min-h-24 border-l-2 border-primary pl-4">
      <p className="font-medium">{detail?.title}</p><p className="mt-1 text-sm text-muted-foreground">{selected === 2 && reveal ? "Verified feedback: one person must bag, check and hand over every order. Test a second bagger at peak for one week and measure handover times." : detail?.fact}</p>
    </div>
    {fullText && <div className="mt-4 border-t pt-4"><p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Original scenario</p><p className="mt-2 leading-relaxed">{scenario}</p></div>}
  </section>;
}