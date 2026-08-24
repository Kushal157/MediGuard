import { useMemo, useState } from "react"
import LasaGuardrail, { normalizeAndCheck } from "./LasaGuardrail"

/* ----------------------------------------------------------------
   MediGuard — Stage 4: Medication Regimen Entry, Bulk Input & OCR
   Structured manual entry · Smart OCR upload · Bulk fast-paste
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= Domain model ================= */
export type Category = "prescription" | "otc" | "herbal" | "supplement"
export type Route = "oral" | "iv" | "topical" | "inhalation" | "sublingual"

export type MedicationItem = {
  id: string
  raw: string
  brand: string
  actives: string[]
  strength: string
  dose: string
  route: Route
  frequency: string
  category: Category
}

const CAT_META: Record<Category, { label: string; tag: string; bg: string; fg: string; br: string }> = {
  prescription: { label: "Prescription", tag: "Prescription", bg: "#eff6ff", fg: "#1e40af", br: "#bfdbfe" },
  otc: { label: "OTC", tag: "OTC Analgesic", bg: "#f1f5f9", fg: "#475569", br: "#cbd5e1" },
  herbal: { label: "Ayurvedic / Herbal", tag: "Ayurvedic / Herbal", bg: "#f0fdf4", fg: "#166534", br: "#bbf7d0" },
  supplement: { label: "Vitamin / Supplement", tag: "Supplement", bg: "#fef9c3", fg: "#854d0e", br: "#fde68a" },
}

const ROUTE_LABEL: Record<Route, string> = { oral: "Oral", iv: "Intravenous", topical: "Topical", inhalation: "Inhalation", sublingual: "Sublingual" }

/* ================= NER-style parser (bulk paste / OCR) =================
   Lightweight regex extraction mirroring the backend NER agent. */
const FREQ_MAP: Record<string, string> = {
  od: "Once daily", bd: "Twice daily", bid: "Twice daily", tid: "Three times daily",
  tds: "Three times daily", qid: "Four times daily", hs: "Bedtime", sos: "SOS (as needed)", stat: "Immediately",
}
export function parseRxLine(line: string, id: string): MedicationItem | null {
  const raw = line.trim()
  if (!raw) return null
  const strength = raw.match(/(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu)(?:\s?\/\s?\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu))?)/i)?.[1] ?? ""
  const freqKey = raw.toLowerCase().match(/\b(od|bd|bid|tid|tds|qid|hs|sos|stat)\b/)?.[1]
  const frequency = freqKey ? FREQ_MAP[freqKey] : "Once daily"
  const brand = raw.replace(/(\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu)).*$/i, "").replace(/\b(od|bd|bid|tid|tds|qid|hs|sos|stat)\b/gi, "").trim() || raw
  return { id, raw, brand, actives: [], strength, dose: "1 tablet", route: "oral", frequency, category: "prescription" }
}

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  Chevron: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Down: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Plus: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Search: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="1.8" /><path d="M20 20l-3.5-3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Edit: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 20h4L18 10l-4-4L4 16v4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M14 6l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Trash: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Drag: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="currentColor" className={p.className} aria-hidden><circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" /></svg>),
  Camera: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.7" /></svg>),
  Doc: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 3h8l4 4v14H6z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M14 3v4h4M9 13h6M9 16h4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Upload: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 16V4m0 0l-4 4m4-4l4 4M5 20h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Grid3: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M3 9h18M9 3v18" stroke="currentColor" strokeWidth="1.4" /></svg>),
  Paste: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="5" y="4" width="14" height="17" rx="2" stroke="currentColor" strokeWidth="1.7" /><path d="M9 4a2 2 0 014 0M8 11h8M8 15h5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg>),
  Check: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M5 12l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Alert: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Layers: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 5-9 5-9-5 9-5z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M3 13l9 5 9-5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>),
  Engine: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.8" /><path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Shield: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
}

/* ================= Seed regimen ================= */
const SEED: MedicationItem[] = [
  { id: "m1", raw: "Telma-H 40/12.5", brand: "Telma-H", actives: ["Telmisartan 40mg", "HCTZ 12.5mg"], strength: "40mg + 12.5mg", dose: "1 tablet", route: "oral", frequency: "Once daily (Morning)", category: "prescription" },
  { id: "m2", raw: "Metformin Hydrochloride 500mg", brand: "Metformin Hydrochloride", actives: ["Metformin 500mg"], strength: "500 mg", dose: "1 tablet", route: "oral", frequency: "Twice daily", category: "prescription" },
  { id: "m3", raw: "Ecosprin 75", brand: "Ecosprin", actives: ["Aspirin 75mg"], strength: "75 mg", dose: "1 tablet", route: "oral", frequency: "Once daily", category: "prescription" },
  { id: "m4", raw: "Combiflam", brand: "Combiflam", actives: ["Ibuprofen 400mg", "Paracetamol 325mg"], strength: "400mg + 325mg", dose: "1 tablet", route: "oral", frequency: "SOS (as needed)", category: "otc" },
  { id: "m5", raw: "Ashwagandha Churna", brand: "Ashwagandha Churna", actives: ["Withania somnifera 500mg"], strength: "500 mg", dose: "1 tsp", route: "oral", frequency: "Bedtime", category: "herbal" },
]

const DRUG_SUGGESTIONS = ["Ecosprin", "Losartan", "Ashwagandha", "Atorvastatin", "Pantoprazole", "Amlodipine", "Rosuvastatin", "Clopidogrel"]

/* ================= UI primitives ================= */
const inputCls = "w-full rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-blue-500/10"

function Dropdown({ value, onChange, options, className = "" }: { value: string; onChange: (v: string) => void; options: { v: string; label: string }[]; className?: string }) {
  const [open, setOpen] = useState(false)
  const label = options.find(o => o.v === value)?.label ?? value
  return (
    <div className={`relative ${className}`}>
      <button type="button" onClick={() => setOpen(o => !o)} className={`${inputCls} flex items-center justify-between text-left`}>
        <span className="truncate">{label}</span><Ic.Down className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? "rotate-180" : ""}`} />
      </button>
      {open && (
        <ul className="absolute z-20 mt-1 max-h-56 w-full overflow-auto rounded-lg border border-[#e2e8f0] bg-white py-1 shadow-lg">
          {options.map(o => (
            <li key={o.v}><button onClick={() => { onChange(o.v); setOpen(false) }} className={`block w-full px-3 py-2 text-left text-[14px] hover:bg-slate-50 ${o.v === value ? "font-semibold text-[#1e40af]" : "text-slate-700"}`}>{o.label}</button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CatTag({ cat }: { cat: Category }) {
  const m = CAT_META[cat]
  return <span className="inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold" style={{ background: m.bg, color: m.fg, border: `1px solid ${m.br}` }}>{m.tag}</span>
}

/* ================= Main screen ================= */
type Mode = "manual" | "ocr" | "bulk"

export default function MedicationEntry({ onBack, onRun }: { onBack?: () => void; onRun?: () => void }) {
  const [mode, setMode] = useState<Mode>("manual")
  const [meds, setMeds] = useState<MedicationItem[]>(SEED)

  // quick-add form
  const [qName, setQName] = useState("")
  const [qStrength, setQStrength] = useState("50 mg")
  const [qRoute, setQRoute] = useState<Route>("oral")
  const [qFreq, setQFreq] = useState("Once daily")
  const [qCat, setQCat] = useState<Category>("prescription")

  // bulk paste
  const [bulk, setBulk] = useState("Atorvastatin 20mg HS\nPantoprazole 40mg OD\nClopidogrel 75mg OD")

  // ocr
  const [scanned, setScanned] = useState(false)
  const [scanning, setScanning] = useState(false)

  // drag reorder
  const [dragId, setDragId] = useState<string | null>(null)

  // LASA guardrail overlay
  const [lasaInputs, setLasaInputs] = useState<string[] | null>(null)
  // live LASA detection on the quick-add field
  const qLasa = qName.trim().length > 2 ? normalizeAndCheck(qName).lasa : null

  const counts = useMemo(() => {
    const rx = meds.filter(m => m.category === "prescription").length
    const otc = meds.filter(m => m.category === "otc").length
    const herbal = meds.filter(m => m.category === "herbal" || m.category === "supplement").length
    return { rx, otc, herbal, total: meds.length }
  }, [meds])

  const matches = qName.length > 0 ? DRUG_SUGGESTIONS.filter(d => d.toLowerCase().includes(qName.toLowerCase())).slice(0, 5) : []

  const addManual = () => {
    if (!qName.trim()) return
    setMeds(m => [...m, {
      id: crypto.randomUUID(), raw: qName.trim(), brand: qName.trim(), actives: [],
      strength: qStrength, dose: "1 tablet", route: qRoute, frequency: qFreq, category: qCat,
    }])
    setQName("")
  }

  const removeMed = (id: string) => setMeds(m => m.filter(x => x.id !== id))

  const reorder = (targetId: string) => {
    if (!dragId || dragId === targetId) return
    setMeds(list => {
      const from = list.findIndex(m => m.id === dragId)
      const to = list.findIndex(m => m.id === targetId)
      const copy = [...list]
      const [moved] = copy.splice(from, 1)
      copy.splice(to, 0, moved)
      return copy
    })
  }

  const runOcr = () => { setScanning(true); setScanned(false); setTimeout(() => { setScanning(false); setScanned(true) }, 1600) }

  const appendOcr = () => {
    const extracted: MedicationItem[] = [
      { id: crypto.randomUUID(), raw: "Amlodipine 5mg", brand: "Amlodipine", actives: ["Amlodipine 5mg"], strength: "5 mg", dose: "1 tablet", route: "oral", frequency: "Once daily", category: "prescription" },
      { id: crypto.randomUUID(), raw: "Rosuvastatin 10mg", brand: "Rosuvastatin", actives: ["Rosuvastatin 10mg"], strength: "10 mg", dose: "1 tablet", route: "oral", frequency: "Bedtime", category: "prescription" },
    ]
    setMeds(m => [...m, ...extracted]); setScanned(false); setMode("manual")
  }

  const appendBulk = () => {
    const parsed = bulk.split("\n").map((l, i) => parseRxLine(l, crypto.randomUUID() + i)).filter(Boolean) as MedicationItem[]
    if (parsed.length) { setMeds(m => [...m, ...parsed]); setBulk(""); setMode("manual") }
  }

  const hasNsaidDup = meds.some(m => /ibuprofen|combiflam|diclofenac|naproxen/i.test(m.brand + m.actives.join())) &&
    meds.some(m => /aspirin|ecosprin/i.test(m.brand + m.actives.join()))

  const tabs: { v: Mode; label: string; icon: (p: IconProps) => React.ReactNode }[] = [
    { v: "manual", label: "Structured Manual Entry", icon: Ic.Grid3 },
    { v: "ocr", label: "Smart OCR Prescription Upload", icon: Ic.Camera },
    { v: "bulk", label: "Bulk Text / Rx Fast Paste", icon: Ic.Paste },
  ]

  return (
    <div className="flex h-screen flex-col bg-[#f8fafc]">
      {/* Header */}
      <header className="border-b border-[#e2e8f0] bg-white px-8 pt-4">
        <nav className="mb-1.5 flex items-center gap-1.5 text-[12px] text-slate-400">
          <button onClick={onBack} className="hover:text-[#1e40af]">Dashboard</button>
          <Ic.Chevron className="h-3.5 w-3.5" />
          <span>Patient PAT-IND-2026-0941</span>
          <Ic.Chevron className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-600">Medication Regimen Entry</span>
        </nav>
        <h1 style={font} className="text-[22px] font-bold leading-8 text-slate-900">Complete Patient Medication Regimen</h1>
        <p className="mt-0.5 max-w-2xl text-[13px] leading-5 text-slate-500">
          Enter all concurrent prescription, OTC, vitamins, and traditional/herbal medicines for polypharmacy analysis.
        </p>
        {/* Mode switcher */}
        <div className="mt-4 flex gap-1">
          {tabs.map(t => (
            <button key={t.v} onClick={() => setMode(t.v)}
              className={`inline-flex items-center gap-2 rounded-t-lg border-b-2 px-4 py-2.5 text-[13px] font-semibold transition ${mode === t.v ? "border-[#1e40af] text-[#1e40af]" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
              <t.icon className="h-4 w-4" /> {t.label}
            </button>
          ))}
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* LEFT (8) */}
          <div className="space-y-6 xl:col-span-8">
            {mode === "manual" && (
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                <h2 style={font} className="mb-3 text-[16px] font-semibold text-slate-900">Quick-Add Medication</h2>
                <div className="relative">
                  <div className="relative">
                    <Ic.Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input value={qName} onChange={e => setQName(e.target.value)} onKeyDown={e => { if (e.key === "Enter") addManual() }}
                      placeholder="Type Brand or Generic Name (e.g., Ecosprin, Losar, Ashwagandha)…"
                      className={`${inputCls} pl-9`} />
                  </div>
                  {matches.length > 0 && (
                    <ul className="absolute z-20 mt-1 w-full overflow-hidden rounded-lg border border-[#e2e8f0] bg-white shadow-lg">
                      {matches.map(m => (<li key={m}><button onClick={() => setQName(m)} className="block w-full px-3 py-2 text-left text-[14px] text-slate-700 hover:bg-slate-50">{m}</button></li>))}
                    </ul>
                  )}
                </div>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Dropdown value={qStrength} onChange={setQStrength} options={["10 mg", "25 mg", "50 mg", "75 mg", "100 mg", "500 mg"].map(v => ({ v, label: v }))} />
                  <Dropdown value={qRoute} onChange={v => setQRoute(v as Route)} options={(Object.keys(ROUTE_LABEL) as Route[]).map(v => ({ v, label: ROUTE_LABEL[v] }))} />
                  <Dropdown value={qFreq} onChange={setQFreq} options={["Once daily", "Twice daily", "Three times daily", "Four times daily", "Bedtime", "SOS (as needed)"].map(v => ({ v, label: v }))} />
                  <Dropdown value={qCat} onChange={v => setQCat(v as Category)} options={(Object.keys(CAT_META) as Category[]).map(v => ({ v, label: CAT_META[v].label }))} />
                </div>
                {qLasa && (
                  <div className="mt-3 flex items-center gap-2.5 rounded-xl border-2 border-[#991b1b] bg-[#fee2e2] px-3 py-2.5">
                    <Ic.Alert className="h-5 w-5 shrink-0 text-[#991b1b]" />
                    <p className="flex-1 text-[12px] leading-4 text-[#7f1d1d]">
                      <span className="font-bold">LASA risk:</span> &ldquo;{normalizeAndCheck(qName).brand}&rdquo; is confusable with
                      <span className="font-semibold"> {qLasa.confusableBrand} ({qLasa.confusableIngredient})</span>.
                    </p>
                    <button onClick={() => setLasaInputs([qName.trim()])} className="shrink-0 rounded-lg bg-[#991b1b] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[#7f1616]">Resolve</button>
                  </div>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button onClick={addManual} className="inline-flex items-center gap-2 rounded-lg bg-[#1e40af] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1d3a9e]">
                    <Ic.Plus className="h-4 w-4" /> Add to Regimen
                  </button>
                  <button onClick={() => setLasaInputs(["Medzol 5mg", "GNAP-10"])} className="inline-flex items-center gap-2 rounded-lg border border-[#e2e8f0] bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50">
                    <Ic.Shield className="h-4 w-4 text-[#1e40af]" /> Brand Normalization &amp; LASA Check
                  </button>
                </div>
              </div>
            )}

            {mode === "bulk" && (
              <div className="rounded-2xl border border-[#e2e8f0] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
                <h2 style={font} className="text-[16px] font-semibold text-slate-900">Bulk Rx Fast Paste</h2>
                <p className="mt-0.5 text-[12px] text-slate-500">One drug per line — the NER parser extracts strength &amp; frequency (OD/BD/TID/HS/SOS).</p>
                <textarea value={bulk} onChange={e => setBulk(e.target.value)} rows={7}
                  className={`${inputCls} mt-3 resize-y font-mono text-[13px]`} placeholder={"Atorvastatin 20mg HS\nPantoprazole 40mg OD"} />
                <button onClick={appendBulk} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1e40af] px-4 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1d3a9e]">
                  <Ic.Plus className="h-4 w-4" /> Parse &amp; Append {bulk.trim() ? `(${bulk.trim().split("\n").filter(Boolean).length})` : ""}
                </button>
              </div>
            )}

            {mode === "ocr" && (
              <div className="rounded-2xl border-2 border-dashed border-[#93c5fd] bg-[#eff6ff]/40 p-8 text-center">
                <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-white text-[#1e40af] shadow-sm"><Ic.Camera className="h-7 w-7" /></span>
                <div style={font} className="mt-3 text-[16px] font-semibold text-slate-900">Capture or drop a prescription</div>
                <p className="mt-1 text-[13px] text-slate-500">Switch to the OCR &amp; Digitizer panel on the right to upload and extract.</p>
                <button onClick={() => setMode("manual")} className="mt-4 rounded-lg border border-[#e2e8f0] bg-white px-4 py-2.5 text-[13px] font-semibold text-slate-700 hover:bg-slate-50">View current regimen</button>
              </div>
            )}

            {/* Active regimen table */}
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-center justify-between border-b border-[#e2e8f0] px-5 py-4">
                <h2 style={font} className="text-[16px] font-semibold text-slate-900">Active Medication Regimen</h2>
                <span className="text-[12px] text-slate-400">Drag <Ic.Drag className="inline h-3.5 w-3.5" /> to reorder</span>
              </div>
              <ul className="divide-y divide-[#eef2f6]">
                {meds.map(m => (
                  <li key={m.id}
                    draggable
                    onDragStart={() => setDragId(m.id)}
                    onDragOver={e => { e.preventDefault(); reorder(m.id) }}
                    onDragEnd={() => setDragId(null)}
                    className={`flex items-center gap-3 px-4 py-3 transition ${dragId === m.id ? "bg-blue-50/60" : "hover:bg-[#f8fafc]"}`}>
                    <button className="cursor-grab text-slate-300 hover:text-slate-500 active:cursor-grabbing" aria-label="Drag to reorder"><Ic.Drag className="h-5 w-5" /></button>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[14px] font-semibold text-slate-800">{m.brand}</span>
                        <CatTag cat={m.category} />
                      </div>
                      <div className="mt-0.5 text-[12px] text-slate-500">
                        {m.actives.length > 0 ? m.actives.join(" + ") : m.strength}
                        <span className="mx-1.5 text-slate-300">·</span>{ROUTE_LABEL[m.route]}
                        <span className="mx-1.5 text-slate-300">·</span>{m.frequency}
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1">
                      <button className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Edit"><Ic.Edit className="h-4 w-4" /></button>
                      <button onClick={() => removeMed(m.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-[#991b1b]" aria-label="Delete"><Ic.Trash className="h-4 w-4" /></button>
                    </div>
                  </li>
                ))}
                {meds.length === 0 && <li className="px-5 py-10 text-center text-[14px] text-slate-400">No medications added yet.</li>}
              </ul>
              {/* Metrics footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3.5">
                <div className="flex items-center gap-2 text-[13px] text-slate-600">
                  <Ic.Layers className="h-4 w-4 text-slate-400" />
                  <span className="font-semibold text-slate-800">Total Active Agents: {counts.total} Medicines</span>
                  <span className="text-slate-400">({counts.rx} Rx, {counts.otc} OTC, {counts.herbal} Herbal)</span>
                </div>
                {counts.total > 4 ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f97316] bg-[#ffedd5] px-2.5 py-1 text-[12px] font-semibold text-[#9a3412]">
                    <Ic.Alert className="h-3.5 w-3.5" /> High Polypharmacy Threshold
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22c55e] bg-[#dcfce7] px-2.5 py-1 text-[12px] font-semibold text-[#166534]">
                    <Ic.Check className="h-3.5 w-3.5" /> Within Safe Range
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT (4) */}
          <div className="space-y-6 xl:col-span-4">
            {/* OCR card */}
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-center gap-3 border-b border-[#e2e8f0] px-5 py-4">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#eff6ff] text-[#1e40af]"><Ic.Doc className="h-5 w-5" /></span>
                <h3 style={font} className="text-[16px] font-semibold text-slate-900">Instant Prescription OCR &amp; Digitizer</h3>
              </div>
              <div className="p-5">
                {!scanned ? (
                  <button onClick={runOcr} disabled={scanning}
                    className="flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed border-[#cbd5e1] bg-[#f8fafc] px-4 py-8 text-center transition hover:border-[#3b82f6] hover:bg-blue-50/40 disabled:opacity-70">
                    {scanning ? <span className="h-8 w-8 animate-spin rounded-full border-2 border-blue-200 border-t-[#1e40af]" /> : <Ic.Upload className="h-8 w-8 text-slate-400" />}
                    <span className="text-[13px] font-semibold text-slate-700">{scanning ? "Running OCR extraction…" : "Upload Prescription Image / PDF"}</span>
                    <span className="text-[11px] text-slate-400">Tesseract · Textract · Cloud Vision</span>
                  </button>
                ) : (
                  <div>
                    {/* mini preview with bounding boxes */}
                    <div className="relative overflow-hidden rounded-xl border border-[#e2e8f0] bg-[#fdfaf3] p-4">
                      <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Apollo Clinic · Rx</div>
                      <div className="mt-2 space-y-2">
                        {["Amlodipine 5mg — OD", "Rosuvastatin 10mg — HS", "Telma-H 40/12.5", "Ecosprin 75 — OD"].map((t, i) => (
                          <div key={t} className="relative">
                            <span className="text-[12px] text-slate-600">{t}</span>
                            <span className="absolute -inset-x-1 -inset-y-0.5 rounded border-2" style={{ borderColor: i < 2 ? "#22c55e" : "#3b82f6", background: `${i < 2 ? "#22c55e" : "#3b82f6"}12` }} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#22c55e] bg-[#dcfce7] px-2.5 py-1 text-[12px] font-semibold text-[#166534]">
                      <Ic.Check className="h-3.5 w-3.5" /> 4 Medicines Extracted from Image
                    </div>
                    <button onClick={appendOcr} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-[#1e40af] px-3 py-2.5 text-[13px] font-semibold text-[#1e40af] transition hover:bg-[#eff6ff]">
                      Review &amp; Append Extracted Drugs
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* LASA pre-check */}
            <div className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="border-b border-[#e2e8f0] px-5 py-4">
                <h3 style={font} className="text-[16px] font-semibold text-slate-900">LASA &amp; Formulation Pre-Check</h3>
                <div className="text-[12px] text-slate-500">Instant salt verification</div>
              </div>
              <div className="space-y-3 p-5">
                <div className="flex gap-2.5 rounded-xl border border-[#bbf7d0] bg-[#f0fdf4] p-3">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#22c55e] text-white"><Ic.Check className="h-3.5 w-3.5" /></span>
                  <p className="text-[12px] leading-4 text-[#166534]"><span className="font-semibold">{Math.min(3, counts.total)} of {counts.total}</span> active generic salts verified in CDSCO / RxNorm registry.</p>
                </div>
                {hasNsaidDup && (
                  <div className="flex gap-2.5 rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-3">
                    <Ic.Alert className="h-5 w-5 shrink-0 text-[#9a3412]" />
                    <p className="text-[12px] leading-4 text-[#9a3412]"><span className="font-semibold">Combiflam (Ibuprofen)</span> detected alongside <span className="font-semibold">Aspirin</span>. Potential duplicate NSAID / GI risk flagged for the next stage.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating action bar */}
      <footer className="flex flex-wrap items-center gap-4 border-t border-[#e2e8f0] bg-white px-8 py-3.5">
        <p className="text-[12px] text-slate-500">Ready to run multi-drug interaction and personalized risk screening.</p>
        <div className="ml-auto flex items-center gap-3">
          <button onClick={onBack} className="rounded-lg border border-[#e2e8f0] bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50">Back to Patient Profile</button>
          <button onClick={onRun} className="inline-flex items-center gap-2 rounded-xl bg-[#1e40af] px-6 py-3 text-[14px] font-bold text-white shadow-sm transition hover:bg-[#1d3a9e] focus:outline-none focus:ring-4 focus:ring-blue-500/20">
            <Ic.Engine className="h-5 w-5" /> Run Interaction &amp; Polypharmacy Engine <Ic.Chevron className="h-4 w-4" />
          </button>
        </div>
      </footer>

      {lasaInputs && (
        <LasaGuardrail
          inputs={lasaInputs}
          onClose={() => setLasaInputs(null)}
          onConfirm={() => setLasaInputs(null)}
        />
      )}
    </div>
  )
}
