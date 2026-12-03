import { Fragment } from "react";
import { ArrowDown, ArrowRight, GitBranch, Repeat2, Scale, SlidersHorizontal, Workflow } from "lucide-react";
import { buildScenarioSchematic, factMeasure, schematicLabels, type SchematicKind } from "@/lib/scenario-schematics";
import { cn } from "@/lib/utils";

const kindIcons = { pipeline: Workflow, funnel: SlidersHorizontal, "issue-tree": GitBranch, "causal-loop": Repeat2, "trade-off": Scale };

function lines(text: string, max = 24): string[] {
  const words = text.trim().split(/\s+/);
  const output: string[] = [];
  let line = "";
  for (const word of words) {
    if (`${line} ${word}`.trim().length > max && line) {
      output.push(line);
      line = word;
      if (output.length === 2) break;
    } else line = `${line} ${word}`.trim();
  }
  if (output.length < 2 && line) output.push(line);
  const consumed = output.join(" ").length;
  if (consumed < text.trim().length && output.length) output[output.length - 1] = `${output[output.length - 1]?.replace(/[.,;:]?$/, "")}…`;
  return output.slice(0, 2);
}

function SvgNode({ x, y, width = 200, height = 100, text, accent = false }: { x: number; y: number; width?: number; height?: number; text: string; accent?: boolean }) {
  const measure = factMeasure(text);
  const wrapped = lines(text);
  return <g>
    <rect x={x} y={y} width={width} height={height} rx="3" className={cn("stroke-foreground/30", accent ? "fill-accent" : "fill-secondary")} />
    {measure && <text x={x + 14} y={y + 25} fontSize="17" className="fill-primary font-display">{measure}</text>}
    <text x={x + 14} y={y + (measure ? 50 : 34)} fontSize="14" className="fill-foreground">
      {wrapped.map((line, i) => <tspan key={i} x={x + 14} dy={i ? 19 : 0}>{line}</tspan>)}
    </text>
  </g>;
}

function DesktopDiagram({ kind, title, facts }: { kind: SchematicKind; title: string; facts: string[] }) {
  if (kind === "pipeline") return <svg viewBox="0 0 720 245" className="hidden w-full sm:block" role="img" aria-label={`Process flow for ${title}`}>
    {facts.map((fact, i) => <Fragment key={fact}>
      <SvgNode x={10 + i * 250} y={65} text={fact} accent={i === facts.length - 1} />
      {i < facts.length - 1 && <g className="stroke-muted-foreground fill-muted-foreground"><path d={`M${214 + i * 250} 115 H${238 + i * 250}`} strokeWidth="2" /><path d={`M${238 + i * 250} 115 l-7 -5 v10 z`} stroke="none" /></g>}
    </Fragment>)}
    <text x="360" y="215" textAnchor="middle" fontSize="14" className="fill-muted-foreground">Follow the process; locate what needs measuring.</text>
  </svg>;

  if (kind === "funnel") return <svg viewBox="0 0 720 285" className="hidden w-full sm:block" role="img" aria-label={`Journey and drop-off diagram for ${title}`}>
    {facts.map((fact, i) => {
      const width = 560 - i * 120;
      const nextWidth = width - 120;
      const x = 360 - width / 2;
      const y = 20 + i * 80;
      return <g key={fact}>
        <path d={`M${x} ${y} H${x + width} L${360 + nextWidth / 2} ${y + 62} H${360 - nextWidth / 2} Z`} className={i === facts.length - 1 ? "fill-accent stroke-primary/40" : "fill-secondary stroke-foreground/25"} />
        <text x="360" y={y + 27} textAnchor="middle" fontSize="15" className="fill-primary font-display">{factMeasure(fact) ?? `Fact ${String(i + 1).padStart(2, "0")}`}</text>
        <text x="360" y={y + 49} textAnchor="middle" fontSize="13" className="fill-foreground">{lines(fact, 48)[0]}</text>
      </g>;
    })}
  </svg>;

  if (kind === "issue-tree") return <svg viewBox="0 0 720 285" className="hidden w-full sm:block" role="img" aria-label={`Issue tree organising the stated facts for ${title}`}>
    <SvgNode x={260} y={10} width={200} height={64} text={title} accent />
    <path d={`M360 74 V105 M${facts.length === 1 ? 360 : 120} 105 H${facts.length === 1 ? 360 : facts.length === 2 ? 460 : 600}`} fill="none" className="stroke-muted-foreground" strokeWidth="2" />
    {facts.map((fact, i) => {
      const x = facts.length === 1 ? 260 : 20 + i * (facts.length === 2 ? 340 : 240);
      const width = facts.length === 1 ? 200 : facts.length === 2 ? 200 : 200;
      const center = x + width / 2;
      return <g key={fact}><path d={`M${center} 105 V140`} className="stroke-muted-foreground" strokeWidth="2" /><SvgNode x={x} y={140} width={width} height={110} text={fact} /></g>;
    })}
  </svg>;

  if (kind === "causal-loop") return <svg viewBox="0 0 720 300" className="hidden w-full sm:block" role="img" aria-label={`Relationships to investigate for ${title}; arrows are not proven causes`}>
    {facts.length > 1 && <path d={facts.length === 2 ? "M200 195 H500" : "M360 100 V125 M300 205 L220 225 M420 205 L500 225 M250 240 H470"} fill="none" className="stroke-primary/60" strokeWidth="2" strokeDasharray="6 6" />}
    {facts.map((fact, i) => {
      const positions = facts.length === 1 ? [{ x: 260, y: 100 }] : facts.length === 2 ? [{ x: 40, y: 150 }, { x: 500, y: 150 }] : [{ x: 260, y: 10 }, { x: 30, y: 190 }, { x: 490, y: 190 }];
      const position = positions[i] ?? positions[0];
      return position && <SvgNode key={fact} x={position.x} y={position.y} width={200} height={90} text={fact} accent={i === 0} />;
    })}
    <text x="360" y="285" textAnchor="middle" fontSize="14" className="fill-muted-foreground">Dashed links are questions to test, not established causes.</text>
  </svg>;

  return <svg viewBox="0 0 720 285" className="hidden w-full sm:block" role="img" aria-label={`Decision balance for ${title}; placement does not rank evidence`}>
    <SvgNode x={250} y={10} width={220} height={70} text={title} accent />
    <path d="M90 145 H630 M360 145 L325 195 H395 Z M360 80 V145" fill="none" className="stroke-foreground/50" strokeWidth="2" />
    <circle cx="360" cy="145" r="7" className="fill-primary" />
    {facts.length === 1
      ? <SvgNode x={260} y={190} width={200} height={80} text={facts[0] ?? ""} />
      : facts.slice(0, 2).map((fact, i) => <SvgNode key={fact} x={i === 0 ? 10 : 510} y={170} width={200} height={100} text={fact} />)}
  </svg>;
}

function MobileDiagram({ kind, title, facts }: { kind: SchematicKind; title: string; facts: string[] }) {
  return <div className={cn("sm:hidden", kind === "issue-tree" && "border-l border-foreground/20 pl-4", kind === "causal-loop" && "rounded-lg border border-dashed border-primary/40 p-3")}>
    {(kind === "issue-tree" || kind === "trade-off") && <p className="mb-3 border-l-2 border-primary bg-accent/50 p-3 font-display text-lg">{title}</p>}
    <div className="space-y-2">{facts.map((fact, i) => <Fragment key={fact}>
      <div className={cn("border-l-2 border-foreground/30 bg-secondary/60 p-3", i === facts.length - 1 && "border-primary bg-accent/40", kind === "funnel" && "mx-auto")} style={kind === "funnel" ? { width: `${100 - i * 12}%` } : undefined}>
        {factMeasure(fact) && <p className="font-display text-2xl text-primary">{factMeasure(fact)}</p>}
        <p className="mt-1 text-sm leading-relaxed">{fact}</p>
      </div>
      {i < facts.length - 1 && <ArrowDown className={cn("mx-auto h-4 w-4 text-muted-foreground", kind === "causal-loop" && "text-primary")} />}
    </Fragment>)}</div>
    {kind === "causal-loop" && <p className="mt-3 text-xs text-muted-foreground">Links are questions to test, not established causes.</p>}
  </div>;
}

export function ScenarioSchematic({ title, scenario, frameworks = [] }: { title: string; scenario: string; frameworks?: string[] }) {
  const model = buildScenarioSchematic(title, scenario, frameworks);
  const Icon = kindIcons[model.kind];
  return <figure className="border-y border-foreground/20 py-5" aria-label={`${schematicLabels[model.kind]} visual case`}>
    <div className="mb-4 flex items-center justify-between gap-3">
      <p className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-primary"><Icon className="h-4 w-4" />{schematicLabels[model.kind]}</p>
      <ArrowRight className="hidden h-4 w-4 text-muted-foreground sm:block" />
    </div>
    <DesktopDiagram {...model} />
    <MobileDiagram {...model} />
    <figcaption className="mt-3 text-xs leading-relaxed text-muted-foreground">A visual index of the original scenario, not a diagnosis. Shapes and spacing are schematic, not to scale.</figcaption>
  </figure>;
}
