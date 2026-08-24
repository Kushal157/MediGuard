import { useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 12: Enterprise Interoperability
   HL7 FHIR R4 API Portal & Sandbox (1440×900, light dev-docs)
------------------------------------------------------------------- */

const display = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }
const mono = { fontFamily: "'JetBrains Mono', ui-monospace, monospace" }

/* ================= FHIR schema (mirrors Pydantic mocks) ================= */
export type CodeableConcept = { system: string; code: string; display: string }
export type DetectedIssue = {
  resourceType: "DetectedIssue"; status: string; code: { coding: CodeableConcept[] }
  severity: string; patient: { reference: string }
  detail: string; mitigation: { action: { text: string } }[]
}

const REQUEST_PAYLOAD = {
  resourceType: "Bundle",
  type: "collection",
  entry: [
    { resource: { resourceType: "Patient", id: "example", name: [{ text: "Rajesh Verma" }], birthDate: "1963-04-12" } },
    { resource: { resourceType: "MedicationRequest", status: "active", intent: "order",
      medicationCodeableConcept: { coding: [{ system: "http://www.nlm.nih.gov/research/umls/rxnorm", code: "860975", display: "Metformin 500 MG" }] },
      subject: { reference: "Patient/example" }, requester: { reference: "Practitioner/dr-mehta" } } },
    { resource: { resourceType: "MedicationRequest", status: "active", intent: "order",
      medicationCodeableConcept: { coding: [{ system: "http://mediguard.io/herbal", code: "HB-021", display: "Ashwagandha 300 MG" }] },
      subject: { reference: "Patient/example" }, requester: { reference: "Practitioner/dr-mehta" } } },
  ],
}

const RESPONSE_PAYLOAD: DetectedIssue = {
  resourceType: "DetectedIssue",
  status: "preliminary",
  code: { coding: [{ system: "http://snomed.info/sct", code: "79899007", display: "Drug interaction" }] },
  severity: "high",
  patient: { reference: "Patient/example" },
  detail: "Ashwagandha may potentiate hypoglycemic effect of Metformin — altered glycemic control.",
  mitigation: [
    { action: { text: "Monitor serum potassium levels." } },
    { action: { text: "Advise 4-hour dosing gap; recheck fasting glucose in 7 days." } },
  ],
}

/* ================= Minimal JSON syntax highlighter ================= */
function JsonBlock({ data, highlightFields = [] }: { data: unknown; highlightFields?: string[] }) {
  const text = JSON.stringify(data, null, 2)
  const lines = text.split("\n")
  return (
    <pre style={mono} className="overflow-x-auto p-4 text-[12px] leading-[1.7]">
      {lines.map((line, i) => {
        const hot = highlightFields.some(f => line.includes(`"${f}"`))
        // tokenize key: value
        const m = line.match(/^(\s*)"([^"]+)":\s*(.*)$/)
        let body: React.ReactNode = line
        if (m) {
          const [, indent, key, val] = m
          body = (
            <>
              {indent}<span className="text-sky-600">"{key}"</span><span className="text-slate-400">: </span>{colorVal(val)}
            </>
          )
        } else {
          body = <span className="text-slate-500">{line}</span>
        }
        return (
          <div key={i} className={hot ? "-mx-4 rounded bg-orange-50 px-4 ring-1 ring-inset ring-orange-200" : ""}>
            <span className="mr-3 inline-block w-6 select-none text-right text-slate-300">{i + 1}</span>
            {body}
          </div>
        )
      })}
    </pre>
  )
}

function colorVal(val: string): React.ReactNode {
  const trailing = val.endsWith(",") ? "," : ""
  const core = trailing ? val.slice(0, -1) : val
  if (/^".*"$/.test(core)) {
    const hi = /"(high|preliminary)"/.test(core)
    return <><span className={hi ? "font-semibold text-orange-600" : "text-emerald-600"}>{core}</span><span className="text-slate-400">{trailing}</span></>
  }
  if (/^(true|false|null)$/.test(core)) return <><span className="text-purple-600">{core}</span><span className="text-slate-400">{trailing}</span></>
  if (/^-?\d/.test(core)) return <><span className="text-amber-700">{core}</span><span className="text-slate-400">{trailing}</span></>
  return <span className="text-slate-500">{val}</span>
}

/* ================= Sidebar endpoints ================= */
const ENDPOINTS = [
  { group: "Auth", items: [{ m: "POST", p: "/oauth2/token" }] },
  { group: "Patients", items: [{ m: "GET", p: "/fhir/Patient/{id}" }, { m: "POST", p: "/fhir/Patient" }] },
  { group: "MedicationRequest", items: [{ m: "POST", p: "/fhir/MedicationRequest/$evaluate", active: true }, { m: "GET", p: "/fhir/MedicationRequest" }] },
  { group: "DetectedIssue (CDS Hooks)", items: [{ m: "POST", p: "/cds-services/med-safety" }, { m: "GET", p: "/fhir/DetectedIssue" }] },
]
const METHOD_TONE: Record<string, string> = {
  POST: "bg-emerald-100 text-emerald-700", GET: "bg-sky-100 text-sky-700", PUT: "bg-amber-100 text-amber-700",
}

export default function FhirGateway({ onBack }: { onBack?: () => void }) {
  const [sent, setSent] = useState(true)
  const [loading, setLoading] = useState(false)
  const [tab, setTab] = useState<"sandbox" | "docs" | "keys" | "webhooks">("sandbox")

  const send = () => {
    setLoading(true); setSent(false)
    setTimeout(() => { setLoading(false); setSent(true) }, 700)
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800">
      {/* Top header */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 px-6 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between">
          <div className="flex items-center gap-3">
            {onBack && (
              <button onClick={onBack} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50" aria-label="Back">
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            )}
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-gradient-to-br from-[#1e40af] to-[#3b82f6] text-white">
              <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5"><path d="M4 7h16M4 12h16M4 17h10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </span>
            <h1 style={display} className="text-[15px] font-bold text-slate-900">MediGuard FHIR Developer Gateway</h1>
          </div>
          <nav className="flex items-center gap-1 text-[13px] font-medium">
            {([["docs", "Documentation"], ["sandbox", "Sandbox"], ["keys", "API Keys"], ["webhooks", "Webhook Logs"]] as const).map(([k, l]) => (
              <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 transition ${tab === k ? "bg-[#eff6ff] text-[#1e40af]" : "text-slate-500 hover:text-slate-800"}`}>{l}</button>
            ))}
            <span style={mono} className="ml-3 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">FHIR R4</span>
          </nav>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        {/* Left endpoints sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
          <div className="p-4">
            <div className="mb-3 px-2 text-[11px] font-bold uppercase tracking-wider text-slate-400">API Reference</div>
            <div className="space-y-4">
              {ENDPOINTS.map(g => (
                <div key={g.group}>
                  <div className="mb-1.5 px-2 text-[12px] font-semibold text-slate-700">{g.group}</div>
                  <div className="space-y-0.5">
                    {g.items.map(it => (
                      <button key={it.p} className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition ${it.active ? "bg-[#eff6ff]" : "hover:bg-slate-50"}`}>
                        <span style={mono} className={`rounded px-1.5 py-0.5 text-[9px] font-bold ${METHOD_TONE[it.m]}`}>{it.m}</span>
                        <span style={mono} className={`truncate text-[11px] ${it.active ? "text-[#1e40af]" : "text-slate-500"}`}>{it.p}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* Main */}
        <main className="min-w-0 flex-1 p-6">
          {/* Integration banner */}
          <div className="mb-5 flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <h2 style={display} className="text-[16px] font-bold text-slate-900">Simulate EMR / Hospital Integration</h2>
              <p className="mt-0.5 text-[13px] text-slate-500">Send a MedicationRequest bundle and receive a linked FHIR DetectedIssue in real time.</p>
            </div>
            <div className="flex items-center gap-5 opacity-40 grayscale">
              {["Epic", "Cerner", "ABDM"].map(l => (
                <span key={l} style={display} className="text-[18px] font-extrabold tracking-tight text-slate-600">{l}</span>
              ))}
            </div>
          </div>

          {/* Split workspace */}
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            {/* Request */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
                <span style={mono} className="rounded bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">POST</span>
                <span style={mono} className="truncate text-[12px] font-medium text-slate-700">/api/v1/fhir/MedicationRequest/$evaluate</span>
              </div>
              <div className="flex-1 bg-[#fcfdff]">
                <div className="border-b border-slate-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Request Body · Metformin + Ashwagandha</div>
                <JsonBlock data={REQUEST_PAYLOAD} />
              </div>
              <div className="border-t border-slate-100 bg-white p-4">
                <button onClick={send} disabled={loading}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1e40af] py-3 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#1e3a8a] active:scale-[0.99] disabled:opacity-70">
                  {loading ? (<><svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 animate-spin"><circle cx="12" cy="12" r="8" stroke="currentColor" strokeOpacity="0.3" strokeWidth="3" /><path d="M20 12a8 8 0 00-8-8" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg> Evaluating…</>)
                    : (<>Send to MediGuard Engine <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4"><path d="M4 12l16-8-6 16-3-6-7-2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg></>)}
                </button>
              </div>
            </div>

            {/* Response */}
            <div className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">
              <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50 px-4 py-3">
                <div className="flex items-center gap-2">
                  {sent ? (
                    <><span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700"><span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> 200 OK</span>
                    <span style={mono} className="text-[12px] text-slate-500">425ms</span></>
                  ) : (
                    <span style={mono} className="text-[12px] text-slate-400">{loading ? "awaiting response…" : "—"}</span>
                  )}
                </div>
                <span style={mono} className="text-[11px] text-slate-400">DetectedIssue</span>
              </div>
              <div className="flex-1 bg-[#fcfdff]">
                {sent ? (
                  <>
                    <div className="border-b border-slate-100 px-4 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">HL7 FHIR R4 · DetectedIssue</div>
                    <JsonBlock data={RESPONSE_PAYLOAD} highlightFields={["severity", "mitigation"]} />
                  </>
                ) : (
                  <div className="flex h-full items-center justify-center py-24 text-[13px] text-slate-400">
                    {loading ? "Running interaction engine…" : "Send a request to see the response."}
                  </div>
                )}
              </div>
              {sent && (
                <div className="grid grid-cols-3 divide-x divide-slate-100 border-t border-slate-100 bg-white text-center">
                  {[["severity", "high", "text-orange-600"], ["status", "preliminary", "text-slate-700"], ["mitigations", "2", "text-slate-700"]].map(([k, v, c]) => (
                    <div key={k} className="px-3 py-3">
                      <div style={display} className={`text-[15px] font-bold ${c}`}>{v}</div>
                      <div className="text-[10px] uppercase tracking-wide text-slate-400">{k}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <p style={mono} className="mt-4 text-[11px] text-slate-400">CDS Hooks compatible · SMART on FHIR OAuth2 · SNOMED CT coded · returns DetectedIssue linked to Patient/example</p>
        </main>
      </div>
    </div>
  )
}
