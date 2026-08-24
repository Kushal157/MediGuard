import { useState } from "react"
import PatientProfile from "./PatientProfile"
import MedicationEntry from "./MedicationEntry"
import NetworkGraph from "./NetworkGraph"
import SbarReport from "./SbarReport"
import PatientPortal from "./PatientPortal"
import AiCoreTrace from "./AiCoreTrace"
import FhirGateway from "./FhirGateway"
import AdminAudit from "./AdminAudit"
import PitchHero from "./PitchHero"

/* ----------------------------------------------------------------
   MediGuard — Clinical Decision Support Dashboard (Doctor Portal)
   Clinical Medication Safety & Polypharmacy Command
------------------------------------------------------------------- */

type View = "dashboard" | "patient-profile" | "medication-entry" | "network-graph" | "patient-portal" | "ai-core-trace" | "fhir-gateway" | "admin-audit" | "pitch-hero"

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ---------- Icons ---------- */
type IconProps = { className?: string }
const Ic = {
  Shield: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Search: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" />
      <path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Chevron: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Plus: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Users: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="9" cy="8" r="3.2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3.5 19a5.5 5.5 0 0111 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 5.2a3.2 3.2 0 010 5.6M17.5 19a5.5 5.5 0 00-2.2-4.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Alert: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Layers: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 3l9 5-9 5-9-5 9-5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M3 13l9 5 9-5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  ),
  Sparkles: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M12 3l1.8 4.7L18.5 9.5 13.8 11.3 12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M19 14l.7 1.8L21.5 16.5l-1.8.7L19 19l-.7-1.8L16.5 16.5l1.8-.7L19 14z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  ),
  Grid: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  ),
  Directory: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <rect x="4" y="3" width="16" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Rx: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M6 21V6h4a3 3 0 010 6H6m4 0l6 9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M14 12l6 6M20 12l-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Matrix: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" />
      <path d="M9 3v18M15 3v18M3 9h18M3 15h18" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
  Book: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2V5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M9 3v14" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  ),
  Api: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13 6l-2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Cog: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  ),
  Home: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M4 11l8-7 8 7M6 10v9h12v-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Trend: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M4 15l5-5 3 3 6-7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M18 6h3v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
  Network: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <circle cx="6" cy="7" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="18" cy="6" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="18" r="2.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M7.7 8.7L11 16M16.3 7.4L13 16M8.2 7h7.4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  ),
  Logout: (p: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden>
      <path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 12H3m0 0l3-3m-3 3l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  ),
}

/* ---------- Severity ---------- */
const SEV = {
  critical: { fg: "#991b1b", bg: "#fee2e2", br: "#ef4444", dot: "#dc2626", label: "CRITICAL" },
  high: { fg: "#9a3412", bg: "#ffedd5", br: "#f97316", dot: "#ea580c", label: "HIGH" },
  moderate: { fg: "#854d0e", bg: "#fef9c3", br: "#eab308", dot: "#ca8a04", label: "MODERATE" },
  low: { fg: "#166534", bg: "#dcfce7", br: "#22c55e", dot: "#16a34a", label: "LOW RISK" },
  neutral: { fg: "#475569", bg: "#f1f5f9", br: "#94a3b8", dot: "#64748b", label: "UNKNOWN" },
} as const
type Sev = keyof typeof SEV

function RiskBadge({ level, text }: { level: Sev; text?: string }) {
  const s = SEV[level]
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full pl-2 pr-2.5 py-1 text-[12px] font-semibold tracking-wide"
      style={{ background: s.bg, color: s.fg, border: `1px solid ${s.br}`, lineHeight: "16px" }}
    >
      <span className="inline-block h-2 w-2 rounded-full" style={{ background: s.dot }} />
      {text ?? s.label}
    </span>
  )
}

/* ---------- Sidebar ---------- */
function Sidebar({ onNavigate, current }: { onNavigate: (v: View) => void; current: View }) {
  const nav = [
    { label: "Dashboard", icon: Ic.Home, active: current === "dashboard", to: "dashboard" as View },
    { label: "Patients Directory", icon: Ic.Directory },
    { label: "New Medication Review", icon: Ic.Rx, active: current === "patient-profile", to: "patient-profile" as View },
    { label: "Interaction Matrix", icon: Ic.Matrix },
    { label: "Patient Portal", icon: Ic.Users, active: current === "patient-portal", to: "patient-portal" as View },
    { label: "AI Core Trace", icon: Ic.Network, active: current === "ai-core-trace", to: "ai-core-trace" as View },
    { label: "Evidence Library", icon: Ic.Book },
    { label: "FHIR API Logs", icon: Ic.Api, active: current === "fhir-gateway", to: "fhir-gateway" as View },
    { label: "Audit & Compliance", icon: Ic.Shield, active: current === "admin-audit", to: "admin-audit" as View },
    { label: "Pitch Deck", icon: Ic.Sparkles, active: current === "pitch-hero", to: "pitch-hero" as View },
    { label: "Settings", icon: Ic.Cog },
  ]
  return (
    <aside className="flex w-[260px] shrink-0 flex-col bg-[#0f172a]">
      <div className="flex items-center gap-3 px-5 py-6">
        <span className="relative grid h-10 w-10 place-items-center rounded-xl bg-[#1e40af] text-white">
          <Ic.Shield className="h-5 w-5" />
          <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full bg-[#06b6d4] shadow-[0_0_0_3px_rgba(6,182,212,0.35)]">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#06b6d4] opacity-75" />
          </span>
        </span>
        <div>
          <div style={font} className="text-[17px] font-bold leading-tight text-white">MediGuard</div>
          <div className="text-[11px] font-medium text-[#5eead4]">Clinical AI Engine v2.4</div>
        </div>
      </div>

      <nav className="mt-2 flex-1 space-y-1 px-3">
        {nav.map(({ label, icon: Icon, active, to }) => (
          <a
            key={label}
            href="#"
            onClick={e => { e.preventDefault(); if (to) onNavigate(to) }}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[14px] transition ${
              active
                ? "bg-[#1e40af] font-semibold text-white shadow-[inset_3px_0_0_#06b6d4]"
                : "text-slate-400 hover:bg-[#1e293b] hover:text-slate-100"
            }`}
          >
            <Icon className="h-[18px] w-[18px]" />
            {label}
          </a>
        ))}
      </nav>

      <div className="border-t border-white/10 p-3">
        <div className="flex items-center gap-3 rounded-xl bg-[#1e293b] p-3">
          <span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-[#3b82f6] to-[#1e40af] text-[13px] font-semibold text-white">RS</span>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-semibold text-white">Dr. Rajan Sharma</div>
            <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5eead4]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#06b6d4]" /> Physician Mode
            </div>
          </div>
          <button className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-white/10 hover:text-white" aria-label="Log out">
            <Ic.Logout className="h-[18px] w-[18px]" />
          </button>
        </div>
      </div>
    </aside>
  )
}

/* ---------- Header ---------- */
function Header({ onNewAssessment }: { onNewAssessment: () => void }) {
  return (
    <header className="flex flex-wrap items-center gap-4 border-b border-[#e2e8f0] bg-white px-8 py-4">
      <div className="min-w-0">
        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#3b82f6]">Doctor Portal</div>
        <h1 style={font} className="truncate text-[22px] font-bold leading-8 text-slate-900">
          Clinical Medication Safety &amp; Polypharmacy Command
        </h1>
      </div>

      <div className="ml-auto flex items-center gap-3">
        <div className="relative hidden xl:block">
          <Ic.Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            placeholder="Search patient by Name, Patient ID, or ABHA Number…"
            className="w-[360px] rounded-lg border border-[#e2e8f0] bg-[#f8fafc] py-2.5 pl-9 pr-3 text-[14px] outline-none transition focus:border-[#3b82f6] focus:bg-white focus:ring-4 focus:ring-blue-500/10"
          />
        </div>
        <button onClick={onNewAssessment} className="inline-flex items-center gap-2 rounded-lg bg-[#1e40af] px-4 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#1d3a9e] focus:outline-none focus:ring-4 focus:ring-blue-500/20">
          <Ic.Plus className="h-4 w-4" /> New Patient Assessment
        </button>
        <button className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50">
          <Ic.Rx className="h-4 w-4 text-slate-500" /> Quick Drug Pair Checker
        </button>
      </div>
    </header>
  )
}

/* ---------- KPI card ---------- */
function KpiCard({
  icon: Icon, label, value, foot, iconBg, iconFg, accent, badge,
}: {
  icon: (p: IconProps) => React.ReactNode
  label: string
  value: string
  foot: React.ReactNode
  iconBg: string
  iconFg: string
  accent?: string
  badge?: { text: string; bg: string; fg: string; br: string }
}) {
  return (
    <div
      className="relative overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.06),0_1px_2px_rgba(15,23,42,0.04)] transition hover:shadow-[0_6px_18px_rgba(15,23,42,0.08)]"
    >
      {accent && <span className="absolute inset-y-0 left-0 w-1" style={{ background: accent }} />}
      <div className="flex items-start justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-xl" style={{ background: iconBg, color: iconFg }}>
          <Icon className="h-[22px] w-[22px]" />
        </span>
        {badge && (
          <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold" style={{ background: badge.bg, color: badge.fg, border: `1px solid ${badge.br}` }}>
            <Ic.Alert className="h-3.5 w-3.5" /> {badge.text}
          </span>
        )}
      </div>
      <div style={font} className="mt-4 text-[28px] font-bold leading-9 text-slate-900">{value}</div>
      <div className="text-[13px] font-medium text-slate-500">{label}</div>
      <div className="mt-2 text-[12px] leading-4">{foot}</div>
    </div>
  )
}

/* ---------- Assessments table ---------- */
type Row = {
  name: string; meta: string; drugs: number; interaction: string; sub: string
  level: Sev; risk: string; time: string; primary: boolean
}
const ROWS: Row[] = [
  { name: "Rajesh Verma", meta: "62M · PID-9042", drugs: 7, interaction: "Warfarin + Fluconazole", sub: "CYP2C9 Inhibition", level: "critical", risk: "eGFR 32 mL/min", time: "10 mins ago", primary: true },
  { name: "Sunita Patel", meta: "54F · PID-8821", drugs: 6, interaction: "Losartan + Spironolactone + Ashwagandha", sub: "Additive potassium load", level: "high", risk: "Hyperkalemia Burden", time: "1 hour ago", primary: true },
  { name: "Anil Mehta", meta: "45M · PID-8710", drugs: 4, interaction: "Metformin + Contrast Agent", sub: "Contrast-induced nephropathy", level: "moderate", risk: "Monitor eGFR", time: "3 hours ago", primary: true },
  { name: "Priya Nair", meta: "29F · PID-8650", drugs: 2, interaction: "Paracetamol 650mg + Cetirizine 10mg", sub: "No significant interaction", level: "low", risk: "", time: "Yesterday", primary: false },
]

function AssessmentsTable({ onReview }: { onReview: () => void }) {
  const tabs = [
    { label: "All", count: 124 },
    { label: "Critical Risk", count: 8 },
    { label: "High Risk", count: 15 },
    { label: "Renal Adjusted", count: 22 },
  ]
  const [active, setActive] = useState("All")
  const rows = active === "Critical Risk" ? ROWS.filter(r => r.level === "critical")
    : active === "High Risk" ? ROWS.filter(r => r.level === "high")
    : active === "Renal Adjusted" ? ROWS.filter(r => /eGFR|renal|Nephro/i.test(r.risk + r.sub))
    : ROWS

  return (
    <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e2e8f0] px-5 py-4">
        <h2 style={font} className="text-[16px] font-semibold text-slate-900">Recent Medication Safety Assessments</h2>
        <div className="flex flex-wrap gap-1 rounded-lg bg-[#f1f5f9] p-1">
          {tabs.map(t => (
            <button
              key={t.label}
              onClick={() => setActive(t.label)}
              className={`rounded-md px-3 py-1.5 text-[13px] font-medium transition ${
                active === t.label ? "bg-white text-[#1e40af] shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label} <span className={active === t.label ? "text-[#3b82f6]" : "text-slate-400"}>({t.count})</span>
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[860px] text-left">
          <thead>
            <tr className="border-b border-[#e2e8f0] bg-[#f8fafc] text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3">Patient Info</th>
              <th className="px-3 py-3">Total Drugs</th>
              <th className="px-3 py-3">Primary Interaction Detected</th>
              <th className="px-3 py-3">Contextual Risk Score</th>
              <th className="px-3 py-3">Date / Time</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#eef2f6] text-[14px]">
            {rows.map(r => {
              const s = SEV[r.level]
              return (
                <tr key={r.meta} className="group transition hover:bg-[#f8fafc]" style={r.primary ? { boxShadow: `inset 3px 0 0 ${s.br}` } : undefined}>
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-[12px] font-semibold" style={{ background: s.bg, color: s.fg }}>
                        {r.name.split(" ").map(n => n[0]).join("")}
                      </span>
                      <div>
                        <div className="font-semibold text-slate-800">{r.name}</div>
                        <div className="text-[12px] text-slate-500">{r.meta}</div>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-4">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 px-2 py-1 text-[12px] font-semibold text-slate-600">
                      <Ic.Layers className="h-3.5 w-3.5" /> {r.drugs}
                    </span>
                  </td>
                  <td className="px-3 py-4">
                    <div className="font-medium text-slate-800">{r.interaction}</div>
                    <div className="text-[12px] text-slate-500">{r.sub}</div>
                  </td>
                  <td className="px-3 py-4">
                    <div className="flex flex-col items-start gap-1">
                      <RiskBadge level={r.level} />
                      {r.risk && <span className="text-[11px] font-medium" style={{ color: s.fg }}>{r.risk}</span>}
                    </div>
                  </td>
                  <td className="px-3 py-4 text-[13px] text-slate-500">{r.time}</td>
                  <td className="px-5 py-4 text-right">
                    {r.primary ? (
                      <button onClick={onReview} className="inline-flex items-center gap-1.5 rounded-lg bg-[#1e40af] px-3 py-2 text-[13px] font-semibold text-white transition hover:bg-[#1d3a9e]">
                        Review SBAR Report <Ic.Chevron className="h-3.5 w-3.5" />
                      </button>
                    ) : (
                      <button onClick={onReview} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e2e8f0] px-3 py-2 text-[13px] font-semibold text-slate-700 transition hover:bg-slate-50">
                        View Details <Ic.Chevron className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              )
            })}
            {rows.length === 0 && (
              <tr><td colSpan={6} className="px-5 py-10 text-center text-[14px] text-slate-400">No assessments in this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/* ---------- Right widgets ---------- */
function UrgentQueue({ onLaunchGraph }: { onLaunchGraph: () => void }) {
  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4">
        <h3 style={font} className="text-[16px] font-semibold text-slate-900">Urgent Priority Review Queue</h3>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fee2e2] px-2.5 py-1 text-[11px] font-semibold text-[#991b1b]">
          <span className="h-2 w-2 rounded-full bg-[#dc2626]">
            <span className="block h-2 w-2 animate-ping rounded-full bg-[#dc2626]" />
          </span>
          3 Active
        </span>
      </div>
      <div className="p-4">
        <div className="rounded-xl border border-[#ef4444]/40 bg-[#fef2f2] p-4">
          <div className="flex items-center gap-2">
            <Ic.Alert className="h-4 w-4 text-[#991b1b]" />
            <span className="text-[12px] font-semibold uppercase tracking-wide text-[#991b1b]">Critical · Patient #9042</span>
          </div>
          <p className="mt-2 text-[13px] leading-5 text-[#7f1d1d]">
            Acute renal clearance drop detected with <span className="font-semibold">duplicate NSAID therapy</span> in an active anticoagulated regimen.
          </p>
          <button onClick={onLaunchGraph} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#991b1b] px-3 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[#7f1616]">
            <Ic.Network className="h-4 w-4" /> Launch Polypharmacy Network Graph
          </button>
        </div>
        <div className="mt-3 space-y-2">
          {[
            ["Patient #8821", "Hyperkalemia burden pending review", "high"],
            ["Patient #8710", "Contrast + Metformin — hold 48h", "moderate"],
          ].map(([p, d, lv]) => (
            <div key={p} className="flex items-center gap-3 rounded-lg border border-[#e2e8f0] px-3 py-2.5">
              <span className="h-8 w-1 rounded-full" style={{ background: SEV[lv as Sev].br }} />
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold text-slate-800">{p}</div>
                <div className="truncate text-[12px] text-slate-500">{d}</div>
              </div>
              <Ic.Chevron className="h-4 w-4 text-slate-300" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function EvidenceFeed() {
  const logs = [
    { drug: "Ciprofloxacin + Theophylline", body: "CDSCO vs FDA severity variance detected. Reconciled as High Risk (CYP1A2 inhibition).", tag: "high", src: "CDSCO ⟷ FDA", time: "just now" },
    { drug: "Clopidogrel + Omeprazole", body: "EMA flags moderate; FDA flags high. Arbitrated to Moderate (CYP2C19).", tag: "moderate", src: "EMA ⟷ FDA", time: "6 min ago" },
    { drug: "Digoxin + Amiodarone", body: "Consensus confirmed across all sources. No variance.", tag: "low", src: "Consensus", time: "22 min ago" },
  ]
  return (
    <div className="rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4">
        <div>
          <h3 style={font} className="text-[16px] font-semibold text-slate-900">Evidence Conflict Feed</h3>
          <div className="text-[11px] font-medium text-slate-400">Arbitration Engine · real-time</div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> Live
        </span>
      </div>
      <ul className="divide-y divide-[#eef2f6]">
        {logs.map(l => (
          <li key={l.drug} className="px-5 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-slate-800">{l.drug}</span>
              <RiskBadge level={l.tag as Sev} />
            </div>
            <p className="mt-1 text-[12px] leading-4 text-slate-500">{l.body}</p>
            <div className="mt-1.5 flex items-center gap-2 text-[11px] text-slate-400">
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-500">{l.src}</span>
              · {l.time}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/* ---------- App ---------- */
export default function App() {
  const [view, setView] = useState<View>("dashboard")
  const [sbarOpen, setSbarOpen] = useState(false)

  if (view === "patient-profile") {
    return (
      <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
        <Sidebar onNavigate={setView} current={view} />
        <div className="min-w-0 flex-1">
          <PatientProfile onCancel={() => setView("dashboard")} onProceed={() => setView("medication-entry")} />
        </div>
      </div>
    )
  }

  if (view === "medication-entry") {
    return (
      <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
        <Sidebar onNavigate={setView} current={view} />
        <div className="min-w-0 flex-1">
          <MedicationEntry onBack={() => setView("patient-profile")} onRun={() => setView("network-graph")} />
        </div>
      </div>
    )
  }

  if (view === "network-graph") {
    return (
      <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
        <Sidebar onNavigate={setView} current={view} />
        <div className="min-w-0 flex-1">
          <NetworkGraph onBack={() => setView("dashboard")} />
        </div>
      </div>
    )
  }

  if (view === "patient-portal") {
    return (
      <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
        <Sidebar onNavigate={setView} current={view} />
        <div className="min-w-0 flex-1 overflow-y-auto">
          <PatientPortal onViewDoctor={() => setSbarOpen(true)} />
          {sbarOpen && <SbarReport onClose={() => setSbarOpen(false)} />}
        </div>
      </div>
    )
  }

  if (view === "ai-core-trace") {
    return <AiCoreTrace onBack={() => setView("dashboard")} />
  }

  if (view === "fhir-gateway") {
    return <FhirGateway onBack={() => setView("dashboard")} />
  }

  if (view === "admin-audit") {
    return <AdminAudit onBack={() => setView("dashboard")} />
  }

  if (view === "pitch-hero") {
    return <PitchHero onBack={() => setView("dashboard")} />
  }

  return (
    <div className="flex h-screen overflow-hidden bg-[#f8fafc]">
      <Sidebar onNavigate={setView} current={view} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onNewAssessment={() => setView("patient-profile")} />

        <main className="flex-1 overflow-y-auto px-8 py-6">
          {/* KPI row */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={Ic.Users} label="Total Patients Assessed" value="1,248"
              iconBg="#eff6ff" iconFg="#1e40af"
              foot={<span className="inline-flex items-center gap-1 font-semibold text-emerald-600"><Ic.Trend className="h-3.5 w-3.5" /> +12% this week</span>}
            />
            <KpiCard
              icon={Ic.Alert} label="Critical Interactions Blocked" value="42"
              iconBg="#fee2e2" iconFg="#991b1b" accent="#ef4444"
              badge={{ text: "Urgent Action Required", bg: "#fee2e2", fg: "#991b1b", br: "#ef4444" }}
              foot={<span className="text-slate-500">Auto-blocked at order entry</span>}
            />
            <KpiCard
              icon={Ic.Layers} label="Polypharmacy Alert Rate" value="34.8%"
              iconBg="#fef9c3" iconFg="#854d0e"
              foot={<span className="text-slate-500">Regimens flagged with &gt;5 drugs</span>}
            />
            <KpiCard
              icon={Ic.Sparkles} label="Active Deprescribing Insights" value="19"
              iconBg="#dcfce7" iconFg="#166534" accent="#22c55e"
              foot={<span className="font-semibold text-[#166534]">Pending physician review</span>}
            />
          </div>

          {/* Split view */}
          <div className="mt-6 grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-8">
              <AssessmentsTable onReview={() => setSbarOpen(true)} />
            </div>
            <div className="space-y-6 xl:col-span-4">
              <UrgentQueue onLaunchGraph={() => setView("network-graph")} />
              <EvidenceFeed />
            </div>
          </div>
        </main>

        {/* Regulatory bar */}
        <footer className="flex items-center gap-3 border-t border-[#e2e8f0] bg-white px-8 py-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500"><Ic.Shield className="h-4 w-4" /></span>
          <p className="text-[11px] leading-[14px] text-slate-500">
            <span className="font-semibold text-slate-700">MediGuard clinical decision-support prototype — </span>
            intended to assist healthcare professionals. It does not replace professional clinical judgment or independently prescribe or modify therapy.
          </p>
          <span className="ml-auto hidden shrink-0 items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500 md:inline-flex">
            <span className="h-2 w-2 rounded-full bg-emerald-500" /> Engine Online · v2.4
          </span>
        </footer>
      </div>

      {sbarOpen && <SbarReport onClose={() => setSbarOpen(false)} />}
    </div>
  )
}
