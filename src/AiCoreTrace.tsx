import { useEffect, useRef, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 11: Agentic AI Core
   Multi-Agent LangGraph Swarm & Trace Dashboard (1440×900, dark)
   Proves deterministic, tool-grounded, guardrailed reasoning.
------------------------------------------------------------------- */

const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }
const display = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= Pydantic-mirroring trace schema ================= */
export type ToolExecution = {
  tool_name: string
  input_payload: Record<string, unknown>
  output_result: string
  latency_ms: number
}
export type AgentTrace = {
  agent_role: string
  status: "Success" | "Running" | "Queued"
  tools_used: ToolExecution[]
  confidence_score: number
  guardrail_triggered: boolean
}

/* ================= Swarm definition ================= */
type NodeState = "done" | "active" | "idle"
type SwarmNode = {
  id: string; role: string; sub: string; tier: number
  trace: AgentTrace
}

const SWARM: SwarmNode[] = [
  {
    id: "orch", role: "Orchestrator Router", sub: "Routes clinical context → specialists", tier: 0,
    trace: { agent_role: "Orchestrator Router", status: "Success", confidence_score: 1.0, guardrail_triggered: false,
      tools_used: [{ tool_name: "classify_intent", input_payload: { context: "polypharmacy_review", drugs: 3 }, output_result: "Routed to Knowledge + Risk agents (parallel).", latency_ms: 32 }] },
  },
  {
    id: "kg", role: "Knowledge Graph Agent", sub: "Deterministic Cypher → Neo4j", tier: 1,
    trace: { agent_role: "Knowledge Retrieval", status: "Success", confidence_score: 0.99, guardrail_triggered: false,
      tools_used: [{ tool_name: "query_neo4j_interaction_graph", input_payload: { drug_a: "Metformin", drug_b: "Ashwagandha" }, output_result: "Moderate risk: altered glycemic control.", latency_ms: 245 }] },
  },
  {
    id: "risk", role: "Clinical Risk Calculator", sub: "eGFR · Child-Pugh · dose adjust", tier: 1,
    trace: { agent_role: "Clinical Risk Calculator", status: "Success", confidence_score: 0.97, guardrail_triggered: false,
      tools_used: [{ tool_name: "compute_ckd_epi_2021", input_payload: { scr: 1.8, age: 62, sex: "M" }, output_result: "eGFR 41 mL/min → Stage G3b, renal caution.", latency_ms: 88 }] },
  },
  {
    id: "resolver", role: "Evidence Resolver Agent", sub: "Reconciles FDA ⇄ CDSCO conflict", tier: 2,
    trace: { agent_role: "Evidence Conflict Resolver", status: "Success", confidence_score: 0.98, guardrail_triggered: false,
      tools_used: [
        { tool_name: "search_pubmed", input_payload: { pair: "Spironolactone + Losartan" }, output_result: "12 citations · hyperkalemia signal.", latency_ms: 410 },
        { tool_name: "scrape_regulatory_labels", input_payload: { sources: ["FDA", "CDSCO"] }, output_result: "FDA: Major · CDSCO: Moderate → resolved to Major.", latency_ms: 305 },
      ] },
  },
  {
    id: "sbar", role: "Guardrail & SBAR Formatter", sub: "Hallucination check → clinical JSON", tier: 3,
    trace: { agent_role: "SBAR Formatting", status: "Success", confidence_score: 1.0, guardrail_triggered: false,
      tools_used: [{ tool_name: "guardrail_verify_grounding", input_payload: { claims: 6, cited: 6 }, output_result: "PASSED · zero ungrounded claims.", latency_ms: 51 }] },
  },
]

/* ================= Live log feed ================= */
type LogLine = { t: string; tag: string; tone: "info" | "ok" | "warn" | "call"; text: string }
const LOG_SCRIPT: LogLine[] = [
  { t: "12:04:01.220", tag: "Orchestrator", tone: "info", text: "received clinical_context { patient: PID-9042, drugs: 3 }" },
  { t: "12:04:01.252", tag: "Orchestrator", tone: "call", text: "dispatch → [Knowledge_Graph, Risk_Calculator] (parallel)" },
  { t: "12:04:01.301", tag: "Knowledge_Graph", tone: "call", text: "calling tool query_neo4j_interaction_graph(Metformin, Ashwagandha)" },
  { t: "12:04:01.546", tag: "Knowledge_Graph", tone: "ok", text: "→ Moderate risk: altered glycemic control (245ms)" },
  { t: "12:04:01.389", tag: "Risk_Calculator", tone: "call", text: "compute_ckd_epi_2021(scr=1.8, age=62, sex=M)" },
  { t: "12:04:01.477", tag: "Risk_Calculator", tone: "ok", text: "→ eGFR 41 → Stage G3b, apply renal caution (88ms)" },
  { t: "12:04:01.610", tag: "Evidence_Agent", tone: "call", text: "calling tool search_pubmed [Spironolactone + Losartan]..." },
  { t: "12:04:02.020", tag: "Evidence_Agent", tone: "ok", text: "→ 12 citations, hyperkalemia signal detected (410ms)" },
  { t: "12:04:02.050", tag: "Evidence_Agent", tone: "warn", text: "conflict: FDA=Major vs CDSCO=Moderate — reconciling..." },
  { t: "12:04:02.355", tag: "Evidence_Agent", tone: "ok", text: "→ resolved severity := Major (chain-of-thought, conf 0.98)" },
  { t: "12:04:02.400", tag: "Guardrail_Check", tone: "call", text: "verify_grounding(claims=6)" },
  { t: "12:04:02.451", tag: "Guardrail_Check", tone: "ok", text: "PASSED. Zero hallucination detected. 6/6 claims cited." },
  { t: "12:04:02.470", tag: "SBAR_Formatter", tone: "ok", text: "emit final SBAR JSON → CRITICAL RISK, confidence 0.92" },
]

const TONE: Record<LogLine["tone"], string> = {
  info: "text-slate-400", ok: "text-emerald-400", warn: "text-amber-400", call: "text-cyan-400",
}

/* ================= Small pieces ================= */
function Check() {
  return (<svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5"><path d="M5 12l5 5 9-10" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>)
}
function Spinner() {
  return (<svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5 animate-spin"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeOpacity="0.25" strokeWidth="3" /><path d="M20 12a8 8 0 00-8-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>)
}

function AgentNode({ n, state, active, onClick }: { n: SwarmNode; state: NodeState; active: boolean; onClick: () => void }) {
  const ring = state === "active" ? "border-cyan-400/70 shadow-[0_0_28px_rgba(34,211,238,0.35)]"
    : state === "done" ? "border-emerald-500/40" : "border-slate-700/70"
  return (
    <button onClick={onClick}
      className={`group relative w-full rounded-xl border bg-[#0b1120]/80 p-4 text-left backdrop-blur transition ${ring} ${active ? "ring-1 ring-cyan-400/60" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <div style={display} className="text-[14px] font-bold text-slate-100">{n.role}</div>
          <div className="mt-0.5 text-[11px] text-slate-400">{n.sub}</div>
        </div>
        <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full ${state === "done" ? "bg-emerald-500/15 text-emerald-400" : state === "active" ? "bg-cyan-500/15 text-cyan-300" : "bg-slate-700/40 text-slate-500"}`}>
          {state === "done" ? <Check /> : state === "active" ? <Spinner /> : <span className="h-1.5 w-1.5 rounded-full bg-current" />}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {n.trace.tools_used.map(t => (
          <span key={t.tool_name} style={mono} className="rounded-md border border-slate-700/60 bg-slate-800/40 px-2 py-0.5 text-[10px] text-cyan-300/90">{t.tool_name}()</span>
        ))}
        <span style={mono} className="ml-auto text-[10px] text-slate-500">conf {n.trace.confidence_score.toFixed(2)}</span>
      </div>
    </button>
  )
}

function Arrow() {
  return (
    <div className="flex justify-center py-1.5">
      <svg viewBox="0 0 24 40" className="h-8 w-4 text-cyan-500/50"><path d="M12 2v30" stroke="currentColor" strokeWidth="1.6" strokeDasharray="3 3" /><path d="M6 27l6 8 6-8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg>
    </div>
  )
}

export default function AiCoreTrace({ onBack }: { onBack?: () => void }) {
  const [step, setStep] = useState(0)              // execution progress across SWARM
  const [logCount, setLogCount] = useState(0)      // streamed log lines
  const [selected, setSelected] = useState<string>("resolver")
  const feedRef = useRef<HTMLDivElement>(null)

  // stream logs + advance node states
  useEffect(() => {
    if (logCount >= LOG_SCRIPT.length) {
      const restart = setTimeout(() => { setLogCount(0); setStep(0) }, 3200)
      return () => clearTimeout(restart)
    }
    const id = setTimeout(() => {
      setLogCount(c => c + 1)
      setStep(Math.min(SWARM.length, Math.floor(((logCount + 1) / LOG_SCRIPT.length) * SWARM.length)))
    }, 520)
    return () => clearTimeout(id)
  }, [logCount])

  useEffect(() => { feedRef.current?.scrollTo({ top: feedRef.current.scrollHeight, behavior: "smooth" }) }, [logCount])

  const stateOf = (idx: number): NodeState => step > idx ? "done" : step === idx ? "active" : "idle"
  const sel = SWARM.find(n => n.id === selected)!
  const totalLatency = SWARM.reduce((a, n) => a + n.trace.tools_used.reduce((s, t) => s + t.latency_ms, 0), 0)

  return (
    <div className="min-h-screen bg-[#060912] text-slate-200"
      style={{ backgroundImage: "radial-gradient(60% 50% at 80% -10%, rgba(34,211,238,0.10), transparent), radial-gradient(50% 40% at 0% 0%, rgba(16,185,129,0.08), transparent)" }}>
      {/* Top bar */}
      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-slate-800/80 bg-[#0f172a]/90 px-6 py-3 backdrop-blur">
        <div className="flex items-center gap-3">
          {onBack && (
            <button onClick={onBack} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-700 text-slate-400 hover:text-slate-200" aria-label="Back">
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </button>
          )}
          <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-cyan-500 to-emerald-500 text-[#05121a]">
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><circle cx="12" cy="11" r="2.2" fill="currentColor" /></svg>
          </span>
          <div>
            <h1 style={display} className="text-[15px] font-bold text-slate-50">MediGuard AI Core Trace</h1>
            <div style={mono} className="text-[10px] text-slate-500">langgraph · orchestrator-swarm-v2</div>
          </div>
        </div>
        <div className="flex items-center gap-3" style={mono}>
          <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-300">
            <span className="relative flex h-2 w-2"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" /><span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" /></span>
            Swarm Online · 4 Agents Active
          </span>
          <span className="rounded-full border border-slate-700 bg-slate-800/50 px-3 py-1.5 text-[11px] text-cyan-300">Latency: {totalLatency}ms</span>
        </div>
      </header>

      {/* Split view */}
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-5 p-6 lg:grid-cols-12">
        {/* LEFT — LangGraph visualizer (7) */}
        <section className="lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 style={display} className="text-[13px] font-bold uppercase tracking-wider text-slate-400">LangGraph Execution Graph</h2>
            <span style={mono} className="text-[11px] text-slate-500">step {Math.min(step + 1, SWARM.length)} / {SWARM.length}</span>
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#080d18]/60 p-5">
            {/* Tier 0 */}
            <AgentNode n={SWARM[0]} state={stateOf(0)} active={selected === SWARM[0].id} onClick={() => setSelected(SWARM[0].id)} />
            <Arrow />
            {/* Tier 1 parallel */}
            <div className="grid grid-cols-2 gap-4">
              <AgentNode n={SWARM[1]} state={stateOf(1)} active={selected === SWARM[1].id} onClick={() => setSelected(SWARM[1].id)} />
              <AgentNode n={SWARM[2]} state={stateOf(2)} active={selected === SWARM[2].id} onClick={() => setSelected(SWARM[2].id)} />
            </div>
            <div className="flex justify-center">
              <span style={mono} className="my-1 rounded-full border border-slate-700/60 px-2 py-0.5 text-[10px] text-slate-500">fan-in · merge state</span>
            </div>
            <Arrow />
            {/* Tier 2 resolver with sub-process */}
            <AgentNode n={SWARM[3]} state={stateOf(3)} active={selected === SWARM[3].id} onClick={() => setSelected(SWARM[3].id)} />
            <div className="ml-6 mt-2 rounded-lg border border-dashed border-amber-500/30 bg-amber-500/5 px-3 py-2" style={mono}>
              <div className="text-[10px] text-amber-300/90">sub-process · conflict resolution</div>
              <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-red-300">FDA: Major</span>
                <span className="text-slate-600">vs</span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-amber-300">CDSCO: Moderate</span>
                <span className="text-slate-600">→</span>
                <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-emerald-300">resolved: Major</span>
              </div>
            </div>
            <Arrow />
            {/* Tier 3 guardrail/sbar */}
            <AgentNode n={SWARM[4]} state={stateOf(4)} active={selected === SWARM[4].id} onClick={() => setSelected(SWARM[4].id)} />
            <div className="mt-2 flex items-center justify-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/5 py-2 text-emerald-300" style={mono}>
              <Check /> <span className="text-[11px] font-semibold">Guardrail PASSED · 0 hallucinations · emitting SBAR JSON</span>
            </div>
          </div>

          {/* Selected agent inspector */}
          <div className="mt-4 rounded-2xl border border-slate-800/80 bg-[#080d18]/60 p-5">
            <div className="flex items-center justify-between">
              <h3 style={display} className="text-[14px] font-bold text-slate-100">{sel.trace.agent_role}</h3>
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-300" style={mono}>{sel.trace.status} · conf {sel.trace.confidence_score.toFixed(2)}</span>
            </div>
            <div className="mt-3 space-y-2">
              {sel.trace.tools_used.map(t => (
                <div key={t.tool_name} style={mono} className="rounded-lg border border-slate-800 bg-[#05090f] p-3 text-[11px]">
                  <div className="flex items-center justify-between">
                    <span className="text-cyan-300">{t.tool_name}()</span>
                    <span className="text-slate-500">{t.latency_ms}ms</span>
                  </div>
                  <div className="mt-1 text-slate-500">in: <span className="text-slate-300">{JSON.stringify(t.input_payload)}</span></div>
                  <div className="mt-0.5 text-slate-500">out: <span className="text-emerald-300">{t.output_result}</span></div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* RIGHT — live terminal (5) */}
        <section className="lg:col-span-5">
          <div className="sticky top-[76px] overflow-hidden rounded-2xl border border-slate-800/80 bg-[#05070d] shadow-2xl">
            {/* window chrome */}
            <div className="flex items-center gap-2 border-b border-slate-800 bg-[#0b1120] px-4 py-2.5">
              <span className="h-3 w-3 rounded-full bg-[#ff5f57]" /><span className="h-3 w-3 rounded-full bg-[#febc2e]" /><span className="h-3 w-3 rounded-full bg-[#28c840]" />
              <span style={mono} className="ml-2 text-[11px] text-slate-400">live_execution.log</span>
              <span className="ml-auto inline-flex items-center gap-1.5 text-[10px] text-emerald-400" style={mono}>
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" /> streaming
              </span>
            </div>
            {/* feed */}
            <div ref={feedRef} className="h-[560px] overflow-y-auto p-4" style={mono}>
              {LOG_SCRIPT.slice(0, logCount).map((l, i) => (
                <div key={i} className="mb-1.5 flex gap-2 text-[11px] leading-5">
                  <span className="shrink-0 text-slate-600">{l.t}</span>
                  <span className="shrink-0 text-slate-500">[{l.tag}]</span>
                  <span className={TONE[l.tone]}>{l.tone === "call" ? "› " : l.tone === "ok" ? "✓ " : l.tone === "warn" ? "⚠ " : ""}{l.text}</span>
                </div>
              ))}
              {logCount < LOG_SCRIPT.length && <span className="inline-block h-4 w-2 animate-pulse bg-cyan-400 align-middle" />}
            </div>
            {/* footer stats */}
            <div className="grid grid-cols-3 divide-x divide-slate-800 border-t border-slate-800 bg-[#0b1120]" style={mono}>
              {[["tools called", "6"], ["hallucinations", "0"], ["consensus", "92%"]].map(([k, v]) => (
                <div key={k} className="px-4 py-3 text-center">
                  <div className="text-[15px] font-bold text-cyan-300">{v}</div>
                  <div className="text-[9px] uppercase tracking-wide text-slate-500">{k}</div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
