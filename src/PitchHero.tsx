/* ----------------------------------------------------------------
   MediGuard — Stage 14: SIH Pitch Deck Hero Slide (16:9)
   "Apple meets Enterprise Healthcare" — dark, cyan/emerald glow.
   Isometric composite built from stacked CSS/SVG layers.
------------------------------------------------------------------- */

const display = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }
const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }

function Badge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-white/5 px-3 py-1.5 text-[12px] font-semibold text-cyan-100 backdrop-blur">
      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> {children}
    </span>
  )
}

export default function PitchHero({ onBack }: { onBack?: () => void }) {
  return (
    <div className="min-h-screen bg-[#050914] p-6">
      {onBack && (
        <button onClick={onBack} className="fixed left-4 top-4 z-30 grid h-9 w-9 place-items-center rounded-lg border border-white/15 text-slate-300 hover:bg-white/10" aria-label="Back">
          <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      )}

      {/* 16:9 slide */}
      <div className="mx-auto flex aspect-video w-full max-w-[1280px] items-center overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-br from-[#0a1226] via-[#0a1020] to-[#050912] shadow-2xl"
        style={{ backgroundImage: "radial-gradient(60% 60% at 85% 30%, rgba(34,211,238,0.14), transparent), radial-gradient(50% 50% at 10% 90%, rgba(16,185,129,0.12), transparent)" }}>
        <div className="grid h-full w-full grid-cols-1 lg:grid-cols-2">
          {/* LEFT — value prop */}
          <div className="flex flex-col justify-center gap-6 p-10 lg:p-14">
            <div>
              <h1 style={display} className="flex items-center text-[64px] font-extrabold leading-none tracking-tight text-white">
                <span className="relative mr-1 inline-grid place-items-center">
                  M
                  <svg viewBox="0 0 24 24" fill="none" className="absolute -top-1 h-5 w-5 text-cyan-300"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                </span>
                ediGuard
              </h1>
              <div style={display} className="mt-3 bg-gradient-to-r from-indigo-400 via-cyan-300 to-emerald-300 bg-clip-text text-[26px] font-bold text-transparent">
                Beyond Basic Interaction Checking.
              </div>
            </div>

            <p className="max-w-md text-[15px] leading-relaxed text-slate-300/90">
              An API-first, <span className="font-semibold text-white">Neuro-Symbolic</span> platform that analyzes complete
              polypharmacy regimens, contextualizes risk through patient organ data, and seamlessly integrates into modern hospital EMRs.
            </p>

            <div className="flex flex-wrap gap-2.5">
              <Badge>HL7 FHIR Ready</Badge>
              <Badge>ABDM Aligned</Badge>
              <Badge>Zero AI Hallucination</Badge>
            </div>

            <div style={mono} className="mt-2 text-[11px] uppercase tracking-[0.2em] text-slate-500">Smart India Hackathon · SISTER Track</div>
          </div>

          {/* RIGHT — isometric composite */}
          <div className="relative hidden items-center justify-center lg:flex">
            <div className="relative h-[420px] w-[420px]" style={{ transform: "rotateX(52deg) rotateZ(-42deg)", transformStyle: "preserve-3d" }}>
              {/* data streams */}
              <svg className="absolute inset-0 h-full w-full overflow-visible" style={{ transform: "translateZ(60px)" }}>
                {[0, 1, 2].map(i => (
                  <line key={i} x1={120 + i * 60} y1={360} x2={140 + i * 60} y2={80} stroke="rgba(56,189,248,0.5)" strokeWidth="2" strokeDasharray="4 6">
                    <animate attributeName="stroke-dashoffset" from="20" to="0" dur="1s" repeatCount="indefinite" />
                  </line>
                ))}
              </svg>

              {/* Base layer — graph database */}
              <div className="absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-cyan-400/30 bg-gradient-to-br from-[#0e1a33] to-[#0a1424] shadow-[0_0_60px_rgba(34,211,238,0.25)]"
                style={{ transform: "translateZ(0px)" }}>
                <svg viewBox="0 0 220 220" className="h-full w-full p-4">
                  {[[60, 70], [150, 60], [110, 130], [50, 160], [170, 150]].map(([x, y], i) => (
                    <g key={i}>
                      {[[60, 70], [150, 60], [110, 130], [50, 160], [170, 150]].map(([x2, y2], j) => j > i && (
                        <line key={j} x1={x} y1={y} x2={x2} y2={y2} stroke="rgba(56,189,248,0.25)" strokeWidth="1.5" />
                      ))}
                    </g>
                  ))}
                  {[["#22d3ee", 60, 70], ["#34d399", 150, 60], ["#818cf8", 110, 130], ["#22d3ee", 50, 160], ["#34d399", 170, 150]].map(([c, x, y], i) => (
                    <circle key={i} cx={x as number} cy={y as number} r="11" fill={c as string} opacity="0.9" />
                  ))}
                </svg>
              </div>

              {/* Middle layer — desktop dashboard */}
              <div className="absolute left-1/2 top-1/2 h-48 w-64 -translate-x-1/2 -translate-y-[70%] rounded-2xl border border-white/15 bg-[#0f1830] p-3 shadow-[0_30px_60px_rgba(0,0,0,0.5)]"
                style={{ transform: "translateZ(90px)" }}>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-red-400/70" /><span className="h-2 w-2 rounded-full bg-amber-400/70" /><span className="h-2 w-2 rounded-full bg-emerald-400/70" />
                </div>
                <div className="mt-2 rounded-lg border-l-2 border-red-400 bg-red-500/10 p-2">
                  <div style={mono} className="text-[8px] font-bold uppercase tracking-wide text-red-300">SBAR · Critical Alert</div>
                  <div className="mt-1 h-1.5 w-4/5 rounded bg-white/25" />
                  <div className="mt-1 h-1.5 w-3/5 rounded bg-white/15" />
                </div>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {["#22d3ee", "#f59e0b", "#34d399"].map(c => (<div key={c} className="h-8 rounded-md" style={{ background: `${c}22`, borderTop: `2px solid ${c}` }} />))}
                </div>
              </div>

              {/* Top layer — phone */}
              <div className="absolute left-1/2 top-1/2 h-52 w-28 -translate-x-[10%] -translate-y-full rounded-2xl border border-white/20 bg-gradient-to-b from-[#1a2547] to-[#0c1428] p-2 shadow-[0_40px_70px_rgba(0,0,0,0.6)]"
                style={{ transform: "translateZ(160px)" }}>
                <div className="mx-auto h-1 w-8 rounded-full bg-white/30" />
                <div className="mt-3 grid place-items-center">
                  <div className="grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-cyan-400 to-emerald-400 shadow-[0_0_24px_rgba(16,185,129,0.6)]">
                    <div className="flex items-end gap-0.5">
                      {[6, 11, 8, 13, 7].map((h, i) => <span key={i} className="w-1 rounded-full bg-white/90" style={{ height: h }} />)}
                    </div>
                  </div>
                </div>
                <div style={mono} className="mt-3 text-center text-[7px] text-cyan-200">सुन रहा हूँ…</div>
                <div className="mt-2 space-y-1.5 px-1">
                  <div className="ml-auto h-2 w-3/4 rounded-full bg-white/20" />
                  <div className="h-2 w-4/5 rounded-full bg-cyan-400/25" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
