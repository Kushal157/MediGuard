import { useEffect, useMemo, useRef, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 6: Polypharmacy Network Graph & Drug-Herb Visualizer
   Force-directed regimen network with betweenness-centrality sizing,
   CYP450 hubs, high-risk cluster aura, and a contextual sidebar.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= Graph model (mirrors Neo4j payload) ================= */
type NodeType = "drug" | "herbal" | "enzyme" | "organ"
type Node = {
  id: string; label: string; sub?: string; type: NodeType
  centrality: number; highRisk?: boolean
  x: number; y: number; vx: number; vy: number; fixed?: boolean
}
type Edge = { source: string; target: string; label: string; severity: "critical" | "high" | "moderate"; style: "solid" | "dashed" }

const NODE_STYLE: Record<NodeType, { fill: string; ring: string; text: string; badge: string }> = {
  drug: { fill: "#eff6ff", ring: "#3b82f6", text: "#1e3a8a", badge: "Prescription" },
  herbal: { fill: "#fffbeb", ring: "#eab308", text: "#854d0e", badge: "Ayurvedic / Herbal" },
  enzyme: { fill: "#ecfeff", ring: "#06b6d4", text: "#0e7490", badge: "CYP450 Enzyme" },
  organ: { fill: "#f1f5f9", ring: "#94a3b8", text: "#475569", badge: "Organ System" },
}
const SEV = {
  critical: { c: "#ef4444", fg: "#991b1b", bg: "#fee2e2" },
  high: { c: "#f97316", fg: "#9a3412", bg: "#ffedd5" },
  moderate: { c: "#eab308", fg: "#854d0e", bg: "#fef9c3" },
} as const

const W = 720, H = 560

const INITIAL_NODES: Node[] = [
  { id: "losartan", label: "Losartan", sub: "ARB · 50mg", type: "drug", centrality: 0.72, highRisk: true, x: 300, y: 210, vx: 0, vy: 0 },
  { id: "spironolactone", label: "Spironolactone", sub: "K-sparing diuretic", type: "drug", centrality: 0.68, highRisk: true, x: 430, y: 320, vx: 0, vy: 0 },
  { id: "ashwagandha", label: "Ashwagandha", sub: "Withania somnifera", type: "herbal", centrality: 0.88, highRisk: true, x: 250, y: 360, vx: 0, vy: 0 },
  { id: "cyp3a4", label: "CYP3A4", sub: "Metabolic Hub", type: "enzyme", centrality: 0.6, x: 520, y: 180, vx: 0, vy: 0 },
  { id: "metformin", label: "Metformin", sub: "Biguanide · 500mg", type: "drug", centrality: 0.4, x: 150, y: 250, vx: 0, vy: 0 },
  { id: "kidney", label: "Renal System", sub: "eGFR 38 mL/min", type: "organ", centrality: 0.5, x: 430, y: 450, vx: 0, vy: 0 },
]
const EDGES: Edge[] = [
  { source: "losartan", target: "spironolactone", label: "Hyperkalemia Risk", severity: "high", style: "solid" },
  { source: "ashwagandha", target: "losartan", label: "Herb-Drug Toxicity", severity: "critical", style: "dashed" },
  { source: "ashwagandha", target: "metformin", label: "Hypoglycemic Amplification", severity: "critical", style: "dashed" },
  { source: "spironolactone", target: "kidney", label: "K+ Retention", severity: "high", style: "solid" },
  { source: "losartan", target: "cyp3a4", label: "Metabolized by", severity: "moderate", style: "solid" },
  { source: "spironolactone", target: "cyp3a4", label: "Substrate", severity: "moderate", style: "solid" },
]

const CLUSTER_IDS = ["losartan", "spironolactone", "ashwagandha"]

/* ================= Cluster / node context data ================= */
type Ctx = { title: string; severity: keyof typeof SEV; mechanism: string; patient: string; suggestion: string }
const CLUSTER_CTX: Ctx = {
  title: "Cluster Selected: Potassium-Sparing Risk",
  severity: "high",
  mechanism: "Co-administration of ARBs (Losartan) with potassium-sparing diuretics (Spironolactone) exponentially increases serum potassium. Ashwagandha further alters renal clearance.",
  patient: "Patient eGFR is 38 mL/min (CKD Stage 3b), severely reducing the ability to clear potassium.",
  suggestion: "Consider deprescribing Spironolactone or reducing Losartan dosage by 50%.",
}
const NODE_CTX: Record<string, Ctx> = {
  ashwagandha: { title: "Node: Ashwagandha (Central Aggregator)", severity: "critical", mechanism: "Highest betweenness centrality (0.88). Acts as a central aggregator bridging two diabetes/BP medications, amplifying hypoglycemic and renal effects.", patient: "Interacts with Metformin (hypoglycemic amplification) and Losartan (renal clearance).", suggestion: "Advise discontinuation of herbal supplement during acute renal impairment." },
  cyp3a4: { title: "Node: CYP3A4 Metabolic Hub", severity: "moderate", mechanism: "Shared metabolic enzyme for Losartan and Spironolactone. Competition at this hub can slow clearance of both substrates.", patient: "No potent CYP3A4 inhibitor currently in regimen — bottleneck risk moderate.", suggestion: "Avoid adding azole antifungals or macrolides which strongly inhibit CYP3A4." },
}

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  Chevron: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Plus: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>),
  Minus: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>),
  Reset: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 4v5h5M20 20v-5h-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /><path d="M20 9A8 8 0 006 5.3M4 15a8 8 0 0014 3.7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Alert: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Spark: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" /></svg>),
  Graph: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><circle cx="6" cy="7" r="2.2" stroke="currentColor" strokeWidth="1.7" /><circle cx="18" cy="6" r="2.2" stroke="currentColor" strokeWidth="1.7" /><circle cx="12" cy="18" r="2.2" stroke="currentColor" strokeWidth="1.7" /><path d="M7.7 8.6L11 16M16.2 7.4L13 16M8 7h7.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>),
  List: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Doc: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 3h8l4 4v14H6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M14 3v4h4M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>),
}

/* ================= Force simulation ================= */
function useForceSim(active: boolean) {
  const [nodes, setNodes] = useState<Node[]>(() => INITIAL_NODES.map(n => ({ ...n })))
  const dragRef = useRef<string | null>(null)
  const raf = useRef<number>(0)

  useEffect(() => {
    if (!active) return
    const step = () => {
      setNodes(prev => {
        const next = prev.map(n => ({ ...n }))
        const cx = W / 2, cy = H / 2
        // repulsion
        for (let i = 0; i < next.length; i++) {
          for (let j = i + 1; j < next.length; j++) {
            const a = next[i], b = next[j]
            let dx = a.x - b.x, dy = a.y - b.y
            let d2 = dx * dx + dy * dy || 0.01
            const d = Math.sqrt(d2)
            const force = 5200 / d2
            const fx = (dx / d) * force, fy = (dy / d) * force
            a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy
          }
        }
        // spring edges
        for (const e of EDGES) {
          const a = next.find(n => n.id === e.source)!, b = next.find(n => n.id === e.target)!
          const dx = b.x - a.x, dy = b.y - a.y
          const d = Math.sqrt(dx * dx + dy * dy) || 0.01
          const rest = 150
          const k = 0.015 * (d - rest)
          const fx = (dx / d) * k, fy = (dy / d) * k
          a.vx += fx; a.vy += fy; b.vx -= fx; b.vy -= fy
        }
        // centering + integrate
        for (const n of next) {
          if (n.id === dragRef.current || n.fixed) { n.vx = 0; n.vy = 0; continue }
          n.vx += (cx - n.x) * 0.004
          n.vy += (cy - n.y) * 0.004
          n.vx *= 0.82; n.vy *= 0.82
          n.x += n.vx; n.y += n.vy
          n.x = Math.max(60, Math.min(W - 60, n.x))
          n.y = Math.max(50, Math.min(H - 50, n.y))
        }
        return next
      })
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf.current)
  }, [active])

  const reset = () => setNodes(INITIAL_NODES.map(n => ({ ...n })))
  return { nodes, setNodes, dragRef, reset }
}

/* ================= Component ================= */
type ViewMode = "graph" | "list" | "sbar"

export default function NetworkGraph({ onBack }: { onBack?: () => void }) {
  const [mode, setMode] = useState<ViewMode>("graph")
  const { nodes, setNodes, dragRef, reset } = useForceSim(mode === "graph")
  const [zoom, setZoom] = useState(1)
  const [selected, setSelected] = useState<string | null>(null) // node id, or "cluster"
  const svgRef = useRef<SVGSVGElement>(null)

  const ctx: Ctx = selected && NODE_CTX[selected] ? NODE_CTX[selected] : CLUSTER_CTX
  const nodeById = useMemo(() => Object.fromEntries(nodes.map(n => [n.id, n])), [nodes])

  // cluster centroid for aura
  const cluster = CLUSTER_IDS.map(id => nodeById[id]).filter(Boolean)
  const centroid = cluster.length ? { x: cluster.reduce((s, n) => s + n.x, 0) / cluster.length, y: cluster.reduce((s, n) => s + n.y, 0) / cluster.length } : { x: 0, y: 0 }
  const auraR = cluster.reduce((m, n) => Math.max(m, Math.hypot(n.x - centroid.x, n.y - centroid.y)), 0) + 60

  const svgPoint = (e: React.PointerEvent) => {
    const svg = svgRef.current!
    const rect = svg.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) / rect.width) * W, y: ((e.clientY - rect.top) / rect.height) * H }
  }
  const onNodeDown = (e: React.PointerEvent, id: string) => {
    e.stopPropagation()
    dragRef.current = id
    setSelected(id)
    ;(e.target as Element).setPointerCapture?.(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    if (!dragRef.current) return
    const p = svgPoint(e)
    setNodes(prev => prev.map(n => n.id === dragRef.current ? { ...n, x: p.x, y: p.y, vx: 0, vy: 0 } : n))
  }
  const onUp = () => { dragRef.current = null }

  const nodeR = (n: Node) => 26 + n.centrality * 22

  return (
    <div className="flex h-screen flex-col bg-[#f8fafc]">
      {/* Header */}
      <header className="border-b border-[#e2e8f0] bg-white px-8 pt-4">
        <nav className="mb-1.5 flex items-center gap-1.5 text-[12px] text-slate-400">
          <button onClick={onBack} className="hover:text-[#1e40af]">Dashboard</button>
          <Ic.Chevron className="h-3.5 w-3.5" /><span>Patient PAT-IND-2026-0941</span>
          <Ic.Chevron className="h-3.5 w-3.5" /><span className="font-medium text-slate-600">Interaction Network</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4 pb-3">
          <div>
            <h1 style={font} className="text-[22px] font-bold leading-8 text-slate-900">Complete Regimen Interaction Network</h1>
            <p className="mt-0.5 max-w-2xl text-[13px] leading-5 text-slate-500">
              Force-directed graph highlighting high-risk polypharmacy clusters and CYP450 enzyme bottlenecks.
            </p>
          </div>
          <div className="flex gap-1 rounded-lg bg-[#f1f5f9] p-1">
            {([["graph", "Graph View", Ic.Graph], ["list", "List View", Ic.List], ["sbar", "SBAR Report", Ic.Doc]] as const).map(([v, label, Icon]) => (
              <button key={v} onClick={() => setMode(v)}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-[13px] font-semibold transition ${mode === v ? "bg-white text-[#1e40af] shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* LEFT canvas (9) */}
          <div className="xl:col-span-9">
            {mode === "graph" && (
              <div className="relative overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                {/* cluster banner */}
                <div className="pointer-events-none absolute left-4 top-4 z-10">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ef4444] bg-[#fee2e2]/90 px-3 py-1 text-[12px] font-bold text-[#991b1b] backdrop-blur">
                    <Ic.Alert className="h-3.5 w-3.5" /> High-Risk Cluster · Betweenness Centrality
                  </span>
                </div>

                <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} className="h-[560px] w-full touch-none select-none"
                  onPointerMove={onMove} onPointerUp={onUp} onPointerLeave={onUp} onClick={() => setSelected("cluster")}>
                  <defs>
                    <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse">
                      <path d="M28 0H0V28" fill="none" stroke="#eef2f6" strokeWidth="1" />
                    </pattern>
                    <radialGradient id="aura" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#ef4444" stopOpacity="0.16" />
                      <stop offset="70%" stopColor="#ef4444" stopOpacity="0.08" />
                      <stop offset="100%" stopColor="#ef4444" stopOpacity="0" />
                    </radialGradient>
                  </defs>
                  <rect width={W} height={H} fill="url(#grid)" />

                  <g transform={`translate(${W / 2},${H / 2}) scale(${zoom}) translate(${-W / 2},${-H / 2})`}>
                    {/* cluster aura */}
                    <circle cx={centroid.x} cy={centroid.y} r={auraR} fill="url(#aura)">
                      <animate attributeName="r" values={`${auraR};${auraR + 10};${auraR}`} dur="3s" repeatCount="indefinite" />
                    </circle>
                    <text x={centroid.x} y={centroid.y - auraR - 6} textAnchor="middle" fontSize="12" fontWeight="700" fill="#991b1b">High-Risk Cluster</text>

                    {/* edges */}
                    {EDGES.map((e, i) => {
                      const a = nodeById[e.source], b = nodeById[e.target]
                      if (!a || !b) return null
                      const s = SEV[e.severity]
                      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
                      return (
                        <g key={i}>
                          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={s.c} strokeWidth={e.severity === "moderate" ? 2 : 4}
                            strokeLinecap="round" strokeDasharray={e.style === "dashed" ? "8 6" : undefined} opacity={0.85}>
                            {e.severity === "critical" && <animate attributeName="stroke-opacity" values="0.5;1;0.5" dur="1.6s" repeatCount="indefinite" />}
                            {e.severity === "high" && <animate attributeName="stroke-width" values="4;6;4" dur="2s" repeatCount="indefinite" />}
                            {e.style === "dashed" && <animate attributeName="stroke-dashoffset" values="28;0" dur="1s" repeatCount="indefinite" />}
                          </line>
                          <g transform={`translate(${mx},${my})`}>
                            <rect x={-e.label.length * 3.4 - 6} y={-9} width={e.label.length * 6.8 + 12} height={18} rx={9} fill="white" stroke={s.c} strokeWidth="1" opacity="0.95" />
                            <text textAnchor="middle" y={4} fontSize="10.5" fontWeight="600" fill={s.fg}>{e.label}</text>
                          </g>
                        </g>
                      )
                    })}

                    {/* nodes */}
                    {nodes.map(n => {
                      const st = NODE_STYLE[n.type]
                      const r = nodeR(n)
                      const isSel = selected === n.id
                      return (
                        <g key={n.id} transform={`translate(${n.x},${n.y})`} className="cursor-grab active:cursor-grabbing"
                          onPointerDown={e => onNodeDown(e, n.id)} onClick={e => { e.stopPropagation(); setSelected(n.id) }}>
                          {n.highRisk && <circle r={r + 6} fill="none" stroke="#ef4444" strokeWidth="2" strokeDasharray="3 4" opacity="0.7"><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="12s" repeatCount="indefinite" /></circle>}
                          <circle r={r} fill={st.fill} stroke={st.ring} strokeWidth={isSel ? 4 : 2.5} />
                          <text textAnchor="middle" y={n.sub ? -2 : 4} fontSize="12.5" fontWeight="700" fill={st.text}>{n.label}</text>
                          {n.sub && <text textAnchor="middle" y={12} fontSize="9" fill={st.text} opacity="0.7">{n.sub}</text>}
                        </g>
                      )
                    })}
                  </g>
                </svg>

                {/* zoom controls */}
                <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
                  <button onClick={() => setZoom(z => Math.min(2, +(z + 0.2).toFixed(2)))} className="grid h-9 w-9 place-items-center rounded-lg border border-[#e2e8f0] bg-white text-slate-600 shadow-sm hover:bg-slate-50" aria-label="Zoom in"><Ic.Plus className="h-4 w-4" /></button>
                  <button onClick={() => setZoom(z => Math.max(0.6, +(z - 0.2).toFixed(2)))} className="grid h-9 w-9 place-items-center rounded-lg border border-[#e2e8f0] bg-white text-slate-600 shadow-sm hover:bg-slate-50" aria-label="Zoom out"><Ic.Minus className="h-4 w-4" /></button>
                  <button onClick={() => { setZoom(1); reset() }} className="grid h-9 w-9 place-items-center rounded-lg border border-[#e2e8f0] bg-white text-slate-600 shadow-sm hover:bg-slate-50" aria-label="Reset view"><Ic.Reset className="h-4 w-4" /></button>
                </div>

                {/* legend */}
                <div className="absolute bottom-4 left-4 flex flex-wrap gap-2 rounded-xl border border-[#e2e8f0] bg-white/90 px-3 py-2 text-[11px] font-medium text-slate-600 backdrop-blur">
                  {([["drug", "Medication"], ["herbal", "Herbal"], ["enzyme", "CYP450"], ["organ", "Organ"]] as const).map(([t, l]) => (
                    <span key={t} className="inline-flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ background: NODE_STYLE[t].ring }} /> {l}</span>
                  ))}
                </div>
              </div>
            )}

            {mode === "list" && (
              <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                <div className="border-b border-[#e2e8f0] px-5 py-4"><h2 style={font} className="text-[16px] font-semibold text-slate-900">Detected Interactions</h2></div>
                <ul className="divide-y divide-[#eef2f6]">
                  {EDGES.filter(e => e.severity !== "moderate").map((e, i) => {
                    const s = SEV[e.severity]
                    return (
                      <li key={i} className="flex items-center gap-3 px-5 py-3.5">
                        <span className="h-9 w-1.5 rounded-full" style={{ background: s.c }} />
                        <div className="flex-1">
                          <div className="text-[14px] font-semibold text-slate-800">{nodeById[e.source]?.label} + {nodeById[e.target]?.label}</div>
                          <div className="text-[12px] text-slate-500">{e.label}</div>
                        </div>
                        <span className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase" style={{ background: s.bg, color: s.fg }}>{e.severity}</span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}

            {mode === "sbar" && (
              <div className="space-y-4 rounded-2xl border border-[#e2e8f0] bg-white p-6 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                <h2 style={font} className="text-[16px] font-semibold text-slate-900">SBAR Clinical Summary</h2>
                {[
                  ["S — Situation", "62M, CKD Stage 3b (eGFR 38), on a 5-drug regimen with a high-risk potassium-sparing cluster."],
                  ["B — Background", "Losartan (ARB) + Spironolactone (K-sparing diuretic) co-administered; Ashwagandha adds herb-drug renal burden."],
                  ["A — Assessment", "High risk of hyperkalemia; Ashwagandha is the central aggregator (centrality 0.88) amplifying diabetes/BP interactions."],
                  ["R — Recommendation", "Deprescribe Spironolactone or reduce Losartan by 50%; discontinue herbal supplement; monitor serum K+ and eGFR."],
                ].map(([h, b]) => (
                  <div key={h} className="rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                    <div className="text-[12px] font-bold uppercase tracking-wide text-[#1e40af]">{h}</div>
                    <p className="mt-1 text-[13px] leading-5 text-slate-700">{b}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT contextual sidebar (3) */}
          <div className="xl:col-span-3">
            <div className="sticky top-0 overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="border-b border-[#e2e8f0] p-5" style={{ background: SEV[ctx.severity].bg }}>
                <div className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: SEV[ctx.severity].fg }}>Contextual Analysis</div>
                <h3 style={{ ...font, color: SEV[ctx.severity].fg }} className="mt-1 text-[16px] font-bold">{ctx.title}</h3>
                <span className="mt-2 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] font-bold" style={{ background: "white", color: SEV[ctx.severity].fg, border: `1px solid ${SEV[ctx.severity].c}` }}>
                  <span className="h-2 w-2 rounded-full" style={{ background: SEV[ctx.severity].c }} /> {ctx.severity.toUpperCase()} RISK
                </span>
              </div>
              <div className="space-y-4 p-5">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Mechanism of Action</div>
                  <p className="mt-1 text-[13px] leading-5 text-slate-700">{ctx.mechanism}</p>
                </div>
                <div className="rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#9a3412]"><Ic.Alert className="h-3.5 w-3.5" /> Patient Context Trigger</div>
                  <p className="mt-1 text-[12px] leading-4 text-[#9a3412]">{ctx.patient}</p>
                </div>
                <div className="rounded-xl border border-[#bfdbfe] bg-[#eff6ff] p-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-[#1e40af]"><Ic.Spark className="h-3.5 w-3.5" /> AI Clinical Suggestion</div>
                  <p className="mt-1 text-[12px] leading-4 text-[#1e3a8a]">{ctx.suggestion}</p>
                  <button className="mt-2.5 w-full rounded-lg bg-[#1e40af] px-3 py-2 text-[12px] font-semibold text-white hover:bg-[#1d3a9e]">Apply Deprescribing Insight</button>
                </div>
                <p className="text-[11px] text-slate-400">Click any node or edge to inspect its interaction context.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* footer */}
      <footer className="flex items-center gap-4 border-t border-[#e2e8f0] bg-white px-8 py-3.5">
        <p className="text-[11px] text-slate-500">Betweenness-centrality analysis · Ashwagandha node acts as a central aggregator across two diabetes medications.</p>
        <button onClick={onBack} className="ml-auto rounded-lg border border-[#e2e8f0] bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">Back to Dashboard</button>
      </footer>
    </div>
  )
}
