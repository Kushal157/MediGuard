import { useEffect, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 7: Evidence Reconciliation Engine & SBAR Report
   Right slide-out drawer (600px) presenting a standardized SBAR note,
   AI evidence conflict resolution, and CDS Hooks / FHIR export actions.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= Report model (mirrors Pydantic schema) ================= */
export type EvidenceSource = { source: string; severity: string; level: "High" | "Moderate" | "Low"; ref?: string }
export type SbarData = {
  patient: string
  meta: string
  situation: string
  background: string
  assessment: string
  recommendation: string
  finalSeverity: string
  confidence: number
  reasoning: string
  sources: EvidenceSource[]
}

export const DEFAULT_SBAR: SbarData = {
  patient: "Rajesh Verma",
  meta: "62M · PID-9042 · CKD Stage 3b",
  situation: "Critical interaction detected between Losartan 50mg and Spironolactone 25mg.",
  background: "Patient has baseline renal impairment (CKD Stage 3b, eGFR 38.4) and concurrent polypharmacy burden (7 active agents).",
  assessment: "Combination exponentially increases risk of hyperkalemia. Hepatic metabolism is partially inhibited by a CYP3A4 bottleneck.",
  recommendation: "Deprescribe Spironolactone or reduce Losartan by 50%. Check serum potassium and creatinine within 72 hours.",
  finalSeverity: "Critical",
  confidence: 0.92,
  reasoning: "Adjusted to Critical due to patient's eGFR of 38 mL/min.",
  sources: [
    { source: "FDA", severity: "Major", level: "High" },
    { source: "CDSCO", severity: "Moderate", level: "Low" },
    { source: "PubMed / Lexicomp", severity: "Major", level: "High" },
  ],
}

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  X: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Pdf: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 3h8l4 4v14H6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M14 3v4h4M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Ehr: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 5l-2 14" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Check: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M5 12l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Alert: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Shield: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
}

const LEVEL_STYLE: Record<string, { bg: string; fg: string }> = {
  High: { bg: "#dcfce7", fg: "#166534" },
  Moderate: { bg: "#fef9c3", fg: "#854d0e" },
  Low: { bg: "#f1f5f9", fg: "#475569" },
}
const SEV_STYLE: Record<string, { bg: string; fg: string }> = {
  Major: { bg: "#fee2e2", fg: "#991b1b" },
  Moderate: { bg: "#fef9c3", fg: "#854d0e" },
  Minor: { bg: "#dcfce7", fg: "#166534" },
}

/* SBAR card */
function SbarCard({ tag, title, body, amber }: { tag: string; title: string; body: string; amber?: boolean }) {
  const accent = amber ? "#eab308" : "#3b82f6"
  return (
    <div className="overflow-hidden rounded-xl border border-[#e2e8f0]" style={{ borderLeft: `4px solid ${accent}`, background: amber ? "#fefce8" : "white" }}>
      <div className="flex items-start gap-3 p-4">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-[15px] font-bold text-white" style={{ background: accent }}>{tag}</span>
        <div>
          <div className="text-[11px] font-bold uppercase tracking-[0.14em]" style={{ color: amber ? "#854d0e" : "#1e40af" }}>{title}</div>
          <p className="mt-1 text-[13.5px] leading-5 text-slate-700">{body}</p>
        </div>
      </div>
    </div>
  )
}

/* ================= Drawer ================= */
export default function SbarReport({ data = DEFAULT_SBAR, onClose }: { data?: SbarData; onClose: () => void }) {
  const [shown, setShown] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [exported, setExported] = useState(false)
  const [decision, setDecision] = useState<"none" | "accepted" | "override">("none")
  const [justify, setJustify] = useState(false)

  useEffect(() => {
    const t = requestAnimationFrame(() => setShown(true))
    const esc = (e: KeyboardEvent) => e.key === "Escape" && close()
    window.addEventListener("keydown", esc)
    return () => { cancelAnimationFrame(t); window.removeEventListener("keydown", esc) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const close = () => { setShown(false); setTimeout(onClose, 250) }
  const exportEhr = () => { setExporting(true); setTimeout(() => { setExporting(false); setExported(true) }, 1500) }

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* scrim */}
      <div className={`absolute inset-0 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 ${shown ? "opacity-100" : "opacity-0"}`} onClick={close} />

      {/* drawer */}
      <aside className={`relative flex h-full w-full max-w-[600px] flex-col bg-[#f8fafc] shadow-2xl transition-transform duration-300 ${shown ? "translate-x-0" : "translate-x-full"}`}>
        {/* header */}
        <div className="flex items-center justify-between border-b border-[#e2e8f0] bg-white px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff6ff] text-[#1e40af]"><Ic.Shield className="h-5 w-5" /></span>
            <div>
              <h2 style={font} className="text-[17px] font-bold leading-tight text-slate-900">Clinical SBAR Report &amp; Evidence Reconciliation</h2>
              <p className="text-[12px] text-slate-500">{data.patient} · {data.meta}</p>
            </div>
          </div>
          <button onClick={close} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close"><Ic.X className="h-5 w-5" /></button>
        </div>

        {/* action bar */}
        <div className="flex items-center gap-2 border-b border-[#e2e8f0] bg-white px-6 py-3">
          <button className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"><Ic.Pdf className="h-4 w-4 text-slate-500" /> Download PDF</button>
          <button onClick={exportEhr} disabled={exporting || exported} className="inline-flex items-center gap-2 rounded-lg border border-[#bfdbfe] bg-[#eff6ff] px-3 py-2 text-[13px] font-semibold text-[#1e40af] hover:bg-blue-100 disabled:opacity-70">
            {exporting ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-blue-200 border-t-[#1e40af]" /> : exported ? <Ic.Check className="h-4 w-4" /> : <Ic.Ehr className="h-4 w-4" />}
            {exporting ? "Posting CDS Hook…" : exported ? "Exported to EHR" : "Export to EHR (CDS Hook)"}
          </button>
        </div>

        {/* body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* SBAR note */}
          <section>
            <h3 style={font} className="mb-3 text-[13px] font-bold uppercase tracking-[0.14em] text-slate-500">SBAR Clinical Note</h3>
            <div className="space-y-3">
              <SbarCard tag="S" title="Situation" body={data.situation} />
              <SbarCard tag="B" title="Background" body={data.background} />
              <SbarCard tag="A" title="Assessment" body={data.assessment} />
              <SbarCard tag="R" title="Recommendation" body={data.recommendation} amber />
            </div>
          </section>

          {/* Evidence reconciliation */}
          <section className="overflow-hidden rounded-xl border border-[#e2e8f0] bg-white">
            <div className="border-b border-[#e2e8f0] px-5 py-3.5">
              <h3 style={font} className="text-[15px] font-semibold text-slate-900">Evidence Database Conflict Resolver</h3>
              <p className="text-[12px] text-slate-500">AI reconciliation across regulatory &amp; literature sources</p>
            </div>
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th className="px-5 py-2.5">Source</th>
                  <th className="px-3 py-2.5">Raw Severity</th>
                  <th className="px-5 py-2.5">Evidence Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eef2f6] text-[13px]">
                {data.sources.map(s => (
                  <tr key={s.source}>
                    <td className="px-5 py-3 font-semibold text-slate-800">{s.source}</td>
                    <td className="px-3 py-3">
                      <span className="rounded-md px-2 py-0.5 text-[12px] font-semibold" style={{ background: (SEV_STYLE[s.severity] ?? SEV_STYLE.Moderate).bg, color: (SEV_STYLE[s.severity] ?? SEV_STYLE.Moderate).fg }}>{s.severity}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="rounded-md px-2 py-0.5 text-[12px] font-semibold" style={{ background: LEVEL_STYLE[s.level].bg, color: LEVEL_STYLE[s.level].fg }}>{s.level}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {/* resolution bar */}
            <div className="border-t-2 border-[#991b1b] bg-[#fee2e2] px-5 py-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-[#991b1b] text-white"><Ic.Alert className="h-5 w-5" /></span>
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#991b1b]">MediGuard Consensus</div>
                    <div style={font} className="text-[16px] font-bold text-[#991b1b]">{data.finalSeverity.toUpperCase()} RISK</div>
                  </div>
                </div>
                <span className="rounded-full border border-[#991b1b] bg-white px-2.5 py-1 text-[12px] font-bold text-[#991b1b]">{Math.round(data.confidence * 100)}% confidence</span>
              </div>
              <p className="mt-2 text-[12px] leading-4 text-[#7f1d1d]">{data.reasoning} <span className="font-medium">(Adjusted for patient eGFR context.)</span></p>
            </div>
          </section>

          {/* override justification */}
          {justify && (
            <textarea autoFocus placeholder="Document clinical justification for overriding this warning…" rows={3}
              className="w-full rounded-xl border border-[#e2e8f0] bg-white px-3 py-2.5 text-[13px] outline-none focus:border-[#3b82f6] focus:ring-4 focus:ring-blue-500/10" />
          )}
        </div>

        {/* footer */}
        <div className="border-t border-[#e2e8f0] bg-white px-6 py-4">
          {decision === "accepted" ? (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#dcfce7] px-3 py-2 text-[13px] font-semibold text-[#166534]"><Ic.Check className="h-4 w-4" /> Recommendation accepted — Rx modification queued.</div>
          ) : decision === "override" && !justify ? (
            <div className="mb-3 flex items-center gap-2 rounded-lg bg-[#ffedd5] px-3 py-2 text-[13px] font-semibold text-[#9a3412]"><Ic.Alert className="h-4 w-4" /> Warning overridden with justification on record.</div>
          ) : null}
          <div className="flex items-center gap-3">
            <button onClick={() => { setDecision("accepted"); setJustify(false) }} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#166534] px-4 py-3 text-[14px] font-bold text-white transition hover:bg-[#14532d]">
              <Ic.Check className="h-4 w-4" /> Accept Recommendation &amp; Modify Rx
            </button>
            <button onClick={() => { if (justify) { setDecision("override") } setJustify(j => !j) }} className="rounded-lg px-4 py-3 text-[14px] font-semibold text-[#9a3412] transition hover:bg-[#fff7ed]">
              {justify ? "Submit Override" : "Override Warning with Justification"}
            </button>
          </div>
          <p className="mt-3 flex items-center gap-2 text-[11px] leading-4 text-slate-500">
            <span className="grid h-5 w-5 shrink-0 place-items-center rounded bg-slate-100 text-slate-500"><Ic.Shield className="h-3 w-3" /></span>
            MediGuard is a decision-support prototype. It does not replace professional clinical judgment.
          </p>
        </div>
      </aside>
    </div>
  )
}
