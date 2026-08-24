import { useMemo, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 13: Admin · Audit Trail & DPDP Compliance
   WORM audit log + pseudonymized patient hashing (1440×900, light)
------------------------------------------------------------------- */

const display = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }
const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }

/* ================= Audit schema (WORM append-only row) ================= */
export type AuditAction = "auth" | "assessment" | "override" | "export" | "config"
export type AuditRow = {
  time: string; date: string; user: string; role: string
  action: string; actionType: AuditAction; hash: string; version: string; ip: string; risk?: boolean
}

const ROWS: AuditRow[] = [
  { time: "10:45:02 AM", date: "2026-08-23", user: "Dr. A. Sharma", role: "MD", action: "Triggered Polypharmacy Assessment", actionType: "assessment", hash: "HASH-9A4B2F7C", version: "v2.4.1", ip: "192.168.1.4" },
  { time: "10:48:19 AM", date: "2026-08-23", user: "Dr. A. Sharma", role: "MD", action: "Overrode CRITICAL Alert (Hyperkalemia)", actionType: "override", hash: "HASH-9A4B2F7C", version: "v2.4.1", ip: "192.168.1.4", risk: true },
  { time: "10:51:44 AM", date: "2026-08-23", user: "S. Nair", role: "Pharmacist", action: "Verified LASA Resolution (GNAP-10 → Enalapril)", actionType: "assessment", hash: "HASH-1C88D3E0", version: "v2.4.1", ip: "192.168.1.9" },
  { time: "11:02:07 AM", date: "2026-08-23", user: "admin.ops", role: "Admin", action: "Exported Audit Report (CSV, 412 rows)", actionType: "export", hash: "—", version: "v2.4.1", ip: "10.0.0.2" },
  { time: "11:15:33 AM", date: "2026-08-23", user: "Dr. P. Mehta", role: "MD", action: "Logged in via SMART on FHIR OAuth2", actionType: "auth", hash: "—", version: "v2.4.1", ip: "192.168.1.22" },
  { time: "11:20:51 AM", date: "2026-08-23", user: "Dr. P. Mehta", role: "MD", action: "Overrode HIGH Alert (QT prolongation)", actionType: "override", hash: "HASH-77BE9AA1", version: "v2.4.1", ip: "192.168.1.22", risk: true },
  { time: "11:34:12 AM", date: "2026-08-23", user: "admin.ops", role: "Admin", action: "Updated Evidence DB → CDSCO 2026.08", actionType: "config", hash: "—", version: "v2.4.1", ip: "10.0.0.2" },
  { time: "11:41:28 AM", date: "2026-08-23", user: "S. Nair", role: "Pharmacist", action: "Triggered Polypharmacy Assessment", actionType: "assessment", hash: "HASH-3D2A6B54", version: "v2.4.1", ip: "192.168.1.9" },
]

const ACTION_TONE: Record<AuditAction, string> = {
  auth: "bg-slate-100 text-slate-600", assessment: "bg-sky-50 text-sky-700",
  override: "bg-amber-50 text-amber-700", export: "bg-violet-50 text-violet-700", config: "bg-emerald-50 text-emerald-700",
}
const ACTION_LABEL: Record<AuditAction, string> = {
  auth: "Auth", assessment: "Assessment", override: "Override", export: "Export", config: "Config",
}

function Kpi({ icon, tone, label, value, sub }: { icon: React.ReactNode; tone: string; label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-[12px] font-semibold uppercase tracking-wide text-slate-400">{label}</div>
          <div style={display} className="mt-2 text-[26px] font-bold leading-none text-slate-900">{value}</div>
          <div className="mt-1.5 text-[12px] text-slate-500">{sub}</div>
        </div>
        <span className={`grid h-11 w-11 place-items-center rounded-xl ${tone}`}>{icon}</span>
      </div>
    </div>
  )
}

const ROLES = ["All Roles", "MD", "Pharmacist", "Admin"] as const
const ACTIONS = ["All Actions", "assessment", "override", "auth", "export", "config"] as const

export default function AdminAudit({ onBack }: { onBack?: () => void }) {
  const [role, setRole] = useState<(typeof ROLES)[number]>("All Roles")
  const [action, setAction] = useState<(typeof ACTIONS)[number]>("All Actions")
  const [query, setQuery] = useState("")

  const filtered = useMemo(() => ROWS.filter(r =>
    (role === "All Roles" || r.role === role) &&
    (action === "All Actions" || r.actionType === action) &&
    (query === "" || (r.user + r.action + r.hash).toLowerCase().includes(query.toLowerCase()))
  ), [role, action, query])

  const overrides = ROWS.filter(r => r.actionType === "override").length

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-800">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white px-6 py-3">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <button onClick={onBack} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50" aria-label="Back">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            )}
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-slate-900 text-white">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </span>
            <div>
              <h1 style={display} className="text-[15px] font-bold text-slate-900">Data Privacy, Security & Audit Trail</h1>
              <div style={mono} className="text-[10px] text-slate-500">WORM ledger · append-only · DPDP Act compliant</div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-[11px] font-semibold text-emerald-700" style={mono}>
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Immutable ledger sealed
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-[1440px] p-6">
        {/* KPI row */}
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <Kpi label="DPDP Compliance Status" value="100% Anonymized" sub="All PII pseudonymized before AI layer" tone="bg-emerald-50 text-emerald-600"
            icon={<svg viewBox="0 0 24 24" fill="none" className="h-6 w-6"><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>} />
          <Kpi label="Clinical Overrides" value={`${24}`} sub="24 this week · 2 flagged high-risk" tone="bg-amber-50 text-amber-600"
            icon={<svg viewBox="0 0 24 24" fill="none" className="h-6 w-6"><path d="M12 4l8.5 15H3.5L12 4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>} />
          <Kpi label="Database Version" value="CDSCO & RxNorm" sub="v2.4.1 · updated 2 days ago" tone="bg-sky-50 text-sky-600"
            icon={<svg viewBox="0 0 24 24" fill="none" className="h-6 w-6"><ellipse cx="12" cy="6" rx="7" ry="3" stroke="currentColor" strokeWidth="1.8" /><path d="M5 6v12c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12c0 1.7 3.1 3 7 3s7-1.3 7-3" stroke="currentColor" strokeWidth="1.8" /></svg>} />
        </div>

        {/* Filter bar */}
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
          <div className="relative">
            <svg viewBox="0 0 24 24" fill="none" className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="M20 20l-3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search user, action, hash…"
              className="w-64 rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-[13px] outline-none focus:border-slate-400 focus:bg-white" />
          </div>
          <input type="text" defaultValue="Aug 23, 2026" readOnly className="w-40 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-[13px] text-slate-600" />
          <select value={action} onChange={e => setAction(e.target.value as (typeof ACTIONS)[number])} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700">
            {ACTIONS.map(a => <option key={a} value={a}>{a === "All Actions" ? a : ACTION_LABEL[a as AuditAction]}</option>)}
          </select>
          <select value={role} onChange={e => setRole(e.target.value as (typeof ROLES)[number])} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-700">
            {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
          </select>
          <button className="ml-auto inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M12 3v12m0 0l-4-4m4 4l4-4M5 21h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
            Export CSV
          </button>
        </div>

        {/* Audit table */}
        <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                  <th className="px-4 py-3">Timestamp</th>
                  <th className="px-4 py-3">User / Role</th>
                  <th className="px-4 py-3">Action Taken</th>
                  <th className="px-4 py-3">Patient Hash</th>
                  <th className="px-4 py-3">Engine Ver.</th>
                  <th className="px-4 py-3">IP Address</th>
                </tr>
              </thead>
              <tbody style={mono} className="text-[12px]">
                {filtered.map((r, i) => (
                  <tr key={i} className={`border-b border-slate-100 transition ${r.risk ? "bg-[#fefce8] hover:bg-[#fef9c3]" : "hover:bg-slate-50"}`}>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-500">{r.time}</td>
                    <td className="px-4 py-3">
                      <span className="font-semibold text-slate-800">{r.user}</span>
                      <span className="ml-1.5 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">{r.role}</span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <span className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${ACTION_TONE[r.actionType]}`}>{ACTION_LABEL[r.actionType]}</span>
                        <span className={r.risk ? "font-semibold text-amber-800" : "text-slate-700"}>{r.action}</span>
                        {r.risk && <span className="rounded-full bg-amber-200 px-1.5 py-0.5 text-[9px] font-bold uppercase text-amber-800">high-risk</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500">{r.hash}</td>
                    <td className="px-4 py-3 text-slate-500">{r.version}</td>
                    <td className="px-4 py-3 text-slate-500">{r.ip}</td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan={6} className="px-4 py-12 text-center text-[13px] text-slate-400">No audit entries match the current filters.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between border-t border-slate-200 bg-slate-50 px-4 py-2.5 text-[11px] text-slate-500" style={mono}>
            <span>Showing {filtered.length} of {ROWS.length} sealed entries · {overrides} overrides logged</span>
            <span>WORM · SHA-256 chained · retention 7y (DPDP §8)</span>
          </div>
        </div>
      </main>
    </div>
  )
}
