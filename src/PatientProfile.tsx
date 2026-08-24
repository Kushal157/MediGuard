import { useMemo, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 3: Patient Profile, Comorbidities & Organ Lab Scoring
   Clinical intake screen with live CKD-EPI 2021, BMI, BSA, Child-Pugh
   and contextual vulnerability scoring.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= Clinical scoring engine ================= */

export type Sex = "male" | "female" | "other"

/** CKD-EPI (2021, creatinine, race-free) — mL/min/1.73m² */
export function ckdEpi2021(scr: number, age: number, sex: Sex): number {
  if (!scr || scr <= 0 || !age) return 0
  const female = sex === "female"
  const kappa = female ? 0.7 : 0.9
  const alpha = female ? -0.241 : -0.302
  const ratio = scr / kappa
  const egfr =
    142 *
    Math.pow(Math.min(ratio, 1), alpha) *
    Math.pow(Math.max(ratio, 1), -1.2) *
    Math.pow(0.9938, age) *
    (female ? 1.012 : 1)
  return egfr
}

export type RenalStage = {
  key: "normal" | "mild" | "moderate" | "severe" | "esrd"
  stage: string
  label: string
  sev: Sev
  toxMultiplier: number
}

export function stageEgfr(egfr: number): RenalStage {
  if (egfr >= 90) return { key: "normal", stage: "Stage 1", label: "Normal / High", sev: "low", toxMultiplier: 1.0 }
  if (egfr >= 60) return { key: "mild", stage: "Stage 2", label: "Mildly Decreased", sev: "low", toxMultiplier: 1.1 }
  if (egfr >= 45) return { key: "moderate", stage: "Stage 3a", label: "Mild to Moderate Impairment", sev: "moderate", toxMultiplier: 1.4 }
  if (egfr >= 30) return { key: "moderate", stage: "Stage 3b", label: "Moderate to Severe Impairment", sev: "high", toxMultiplier: 1.8 }
  if (egfr >= 15) return { key: "severe", stage: "Stage 4", label: "Severely Decreased", sev: "critical", toxMultiplier: 2.4 }
  return { key: "esrd", stage: "Stage 5 (ESRD)", label: "Kidney Failure", sev: "critical", toxMultiplier: 3.0 }
}

/** BMI kg/m² */
export function bmi(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm) return 0
  const m = heightCm / 100
  return weightKg / (m * m)
}
export function bmiClass(b: number): { label: string; sev: Sev } {
  if (b < 18.5) return { label: "Underweight", sev: "moderate" }
  if (b < 25) return { label: "Normal", sev: "low" }
  if (b < 30) return { label: "Overweight", sev: "moderate" }
  return { label: "Obese", sev: "high" }
}

/** Du Bois body surface area (m²) */
export function bsaDuBois(weightKg: number, heightCm: number): number {
  if (!weightKg || !heightCm) return 0
  return 0.007184 * Math.pow(weightKg, 0.425) * Math.pow(heightCm, 0.725)
}

/* Child-Pugh point mapping from quick labs */
export function childPughFromLabs(bili: number, albumin: number, inr: number, ascites: number, enceph: number): { points: number; cls: "A" | "B" | "C" } {
  const p = (bili < 2 ? 1 : bili <= 3 ? 2 : 3)
    + (albumin > 3.5 ? 1 : albumin >= 2.8 ? 2 : 3)
    + (inr < 1.7 ? 1 : inr <= 2.3 ? 2 : 3)
    + ascites + enceph
  const cls = p <= 6 ? "A" : p <= 9 ? "B" : "C"
  return { points: p, cls }
}

/* ================= Severity tokens ================= */
const SEV = {
  critical: { fg: "#991b1b", bg: "#fee2e2", br: "#ef4444", dot: "#dc2626" },
  high: { fg: "#9a3412", bg: "#ffedd5", br: "#f97316", dot: "#ea580c" },
  moderate: { fg: "#854d0e", bg: "#fef9c3", br: "#eab308", dot: "#ca8a04" },
  low: { fg: "#166534", bg: "#dcfce7", br: "#22c55e", dot: "#16a34a" },
  neutral: { fg: "#475569", bg: "#f1f5f9", br: "#94a3b8", dot: "#64748b" },
} as const
type Sev = keyof typeof SEV

function Pill({ sev, children }: { sev: Sev; children: React.ReactNode }) {
  const s = SEV[sev]
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full pl-2 pr-2.5 py-1 text-[12px] font-semibold" style={{ background: s.bg, color: s.fg, border: `1px solid ${s.br}` }}>
      <span className="h-2 w-2 rounded-full" style={{ background: s.dot }} />
      {children}
    </span>
  )
}

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  Shield: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Check: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M5 12l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Plus: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  X: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Chevron: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Down: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Kidney: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M8 4C5 4 3 6.5 3 10s2 6 5 6c2 0 2-1.5 2-3s1-3 1-5-1-4-3-4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M16 4c3 0 5 2.5 5 6s-2 6-5 6c-2 0-2-1.5-2-3s-1-3-1-5 1-4 3-4z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /></svg>),
  Liver: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M3 8c5-2 12-3 18-1 0 5-3 9-8 9-3 0-4-2-6-2s-3 1-4-1V8z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><path d="M14 9c1 1 3 1.5 5 1.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>),
  Gauge: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 18a8 8 0 1116 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /><path d="M12 18l4-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Alert: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
}

/* ================= Small UI primitives ================= */

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-[12px] font-semibold text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

const inputCls =
  "w-full rounded-lg border border-[#e2e8f0] bg-white px-3 py-2.5 text-[14px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-[#3b82f6] focus:ring-4 focus:ring-blue-500/10"

function TextInput({ value, onChange, suffix, ...rest }: { value: string; onChange: (v: string) => void; suffix?: string } & Record<string, unknown>) {
  return (
    <div className="relative">
      <input value={value} onChange={e => onChange(e.target.value)} className={`${inputCls} ${suffix ? "pr-12" : ""}`} {...rest} />
      {suffix && <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[12px] font-medium text-slate-400">{suffix}</span>}
    </div>
  )
}

function Segmented({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { v: string; label: string }[] }) {
  return (
    <div className="inline-flex rounded-lg border border-[#e2e8f0] bg-[#f1f5f9] p-1">
      {options.map(o => (
        <button
          key={o.v}
          type="button"
          onClick={() => onChange(o.v)}
          className={`rounded-md px-4 py-1.5 text-[13px] font-semibold transition ${value === o.v ? "bg-white text-[#1e40af] shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Switch({ label, sub, on, onToggle, disabled }: { label: string; sub?: string; on: boolean; onToggle: () => void; disabled?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-4 rounded-xl border border-[#e2e8f0] px-4 py-3 ${disabled ? "opacity-50" : "bg-white"}`}>
      <div>
        <div className="text-[14px] font-medium text-slate-800">{label}</div>
        {sub && <div className="text-[12px] text-slate-500">{sub}</div>}
      </div>
      <button
        role="switch" aria-checked={on} aria-label={label} disabled={disabled}
        onClick={onToggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${disabled ? "cursor-not-allowed bg-slate-200" : on ? "bg-[#1e40af]" : "bg-slate-300"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${on ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </div>
  )
}

/* Tag / multi-select input */
type Tag = { text: string; note?: string }
function TagInput({ tags, onAdd, onRemove, placeholder, suggestions, danger }: {
  tags: Tag[]; onAdd: (t: Tag) => void; onRemove: (i: number) => void; placeholder: string; suggestions?: string[]; danger?: boolean
}) {
  const [q, setQ] = useState("")
  const matches = q.length > 0 && suggestions ? suggestions.filter(s => s.toLowerCase().includes(q.toLowerCase()) && !tags.some(t => t.text === s)).slice(0, 5) : []
  const commit = (text: string) => { const v = text.trim(); if (v) onAdd({ text: v }); setQ("") }
  const tagBg = danger ? "#fef2f2" : "#eff6ff"
  const tagFg = danger ? "#991b1b" : "#1e40af"
  const tagBr = danger ? "#fecaca" : "#bfdbfe"
  return (
    <div>
      <div className={`flex flex-wrap items-center gap-1.5 rounded-xl border bg-white p-2 focus-within:ring-4 ${danger ? "border-[#fecaca] focus-within:border-[#ef4444] focus-within:ring-red-500/10" : "border-[#e2e8f0] focus-within:border-[#3b82f6] focus-within:ring-blue-500/10"}`}>
        {tags.map((t, i) => (
          <span key={t.text + i} className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium" style={{ background: tagBg, color: tagFg, border: `1px solid ${tagBr}` }}>
            {t.text}{t.note && <span className="font-normal opacity-70">({t.note})</span>}
            <button onClick={() => onRemove(i)} className="opacity-60 hover:opacity-100" aria-label={`Remove ${t.text}`}><Ic.X className="h-3.5 w-3.5" /></button>
          </span>
        ))}
        <input
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") { e.preventDefault(); commit(q) } }}
          placeholder={placeholder}
          className="min-w-[130px] flex-1 bg-transparent px-1 py-1 text-[14px] outline-none placeholder:text-slate-400"
        />
      </div>
      {matches.length > 0 && (
        <ul className="mt-1.5 overflow-hidden rounded-xl border border-[#e2e8f0] bg-white shadow-lg">
          {matches.map(m => (
            <li key={m}><button onClick={() => commit(m)} className="block w-full px-3 py-2 text-left text-[14px] text-slate-700 hover:bg-slate-50">{m}</button></li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Card({ icon: Icon, title, sub, accent, children }: { icon: (p: IconProps) => React.ReactNode; title: string; sub?: string; accent?: string; children: React.ReactNode }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e2e8f0] bg-white shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
      <div className="flex items-center gap-3 border-b border-[#e2e8f0] px-5 py-4">
        <span className="grid h-9 w-9 place-items-center rounded-lg" style={{ background: accent ?? "#eff6ff", color: "#1e40af" }}><Icon className="h-5 w-5" /></span>
        <div>
          <h3 style={font} className="text-[16px] font-semibold text-slate-900">{title}</h3>
          {sub && <div className="text-[12px] text-slate-500">{sub}</div>}
        </div>
      </div>
      <div className="p-5">{children}</div>
    </section>
  )
}

/* ================= Main screen ================= */

const COMORBIDITY_SUGGESTIONS = [
  "Type 2 Diabetes Mellitus", "Hypertension", "Chronic Kidney Disease Stage 3b", "Atrial Fibrillation",
  "Congestive Heart Failure", "COPD", "Hypothyroidism", "Ischemic Heart Disease", "Dyslipidemia", "Osteoarthritis",
]
const ALLERGY_SUGGESTIONS = ["Penicillin", "Sulfonamides", "Aspirin", "Cephalosporins", "NSAIDs", "Iodinated Contrast", "Statins", "Codeine"]

export default function PatientProfile({ onCancel, onProceed }: { onCancel?: () => void; onProceed?: () => void }) {
  // Demographics
  const [patientId] = useState("PAT-IND-2026-0941")
  const [abha, setAbha] = useState("91-2345-6789-0123")
  const [fullName, setFullName] = useState("Rajesh Verma")
  const [age, setAge] = useState("62")
  const [sex, setSex] = useState<Sex>("male")
  const [weight, setWeight] = useState("68.5")
  const [height, setHeight] = useState("170")

  // Conditions
  const [comorbidities, setComorbidities] = useState<Tag[]>([
    { text: "Type 2 Diabetes Mellitus" }, { text: "Hypertension" }, { text: "CKD Stage 3b" },
  ])
  const [allergies, setAllergies] = useState<Tag[]>([
    { text: "Penicillin", note: "Severe Anaphylaxis" }, { text: "Sulfonamides" },
  ])

  // Toggles
  const [pregnancy, setPregnancy] = useState(false)
  const [lactation, setLactation] = useState(false)
  const [substance, setSubstance] = useState(true)

  // Renal
  const [scr, setScr] = useState("1.8")

  // Hepatic
  const [childPugh, setChildPugh] = useState<"A" | "B" | "C">("A")
  const [bili, setBili] = useState("0.9")
  const [alt, setAlt] = useState("24")
  const [ast, setAst] = useState("28")
  const [albumin, setAlbumin] = useState("4.1")

  const [fetching, setFetching] = useState(false)

  const ageN = parseFloat(age) || 0
  const weightN = parseFloat(weight) || 0
  const heightN = parseFloat(height) || 0
  const scrN = parseFloat(scr) || 0

  /* Live computed values */
  const egfr = useMemo(() => ckdEpi2021(scrN, ageN, sex), [scrN, ageN, sex])
  const renal = useMemo(() => stageEgfr(egfr), [egfr])
  const bmiVal = useMemo(() => bmi(weightN, heightN), [weightN, heightN])
  const bmiC = bmiClass(bmiVal)
  const bsaVal = useMemo(() => bsaDuBois(weightN, heightN), [weightN, heightN])

  const hepatic = useMemo(() => childPughFromLabs(parseFloat(bili) || 0, parseFloat(albumin) || 0, 1.1, childPugh === "A" ? 1 : childPugh === "B" ? 2 : 3, childPugh === "A" ? 1 : childPugh === "B" ? 2 : 3), [bili, albumin, childPugh])

  const ageMultiplier = ageN >= 80 ? 1.5 : ageN >= 60 ? 1.2 : 1.0
  const organBurden = renal.toxMultiplier * ageMultiplier
  const burdenLabel = organBurden >= 2.5 ? "High" : organBurden >= 1.8 ? "Moderate-High" : organBurden >= 1.3 ? "Moderate" : "Low"
  const burdenSev: Sev = organBurden >= 2.5 ? "critical" : organBurden >= 1.8 ? "high" : organBurden >= 1.3 ? "moderate" : "low"

  // eGFR gauge: 0..120 scale
  const gaugePct = Math.max(0, Math.min(100, (egfr / 120) * 100))

  const autoFetch = () => { setFetching(true); setTimeout(() => setFetching(false), 1400) }

  const childPughOpts = {
    A: "Class A (Mild / Normal clearance)",
    B: "Class B (Moderate impairment)",
    C: "Class C (Severe impairment)",
  } as const
  const [cpOpen, setCpOpen] = useState(false)

  return (
    <div className="flex h-screen flex-col bg-[#f8fafc]">
      {/* Header */}
      <header className="border-b border-[#e2e8f0] bg-white px-8 py-4">
        <nav className="mb-1.5 flex items-center gap-1.5 text-[12px] text-slate-400">
          <button onClick={onCancel} className="hover:text-[#1e40af]">Dashboard</button>
          <Ic.Chevron className="h-3.5 w-3.5" />
          <span className="hover:text-slate-600">Patient Directory</span>
          <Ic.Chevron className="h-3.5 w-3.5" />
          <span className="font-medium text-slate-600">New Patient Assessment ({patientId})</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 style={font} className="text-[22px] font-bold leading-8 text-slate-900">Patient Context &amp; Physiological Vitals</h1>
            <p className="mt-0.5 max-w-2xl text-[13px] leading-5 text-slate-500">
              Input baseline renal, hepatic, and metabolic factors to dynamically calibrate medication interaction thresholds.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50">Save Draft</button>
            <button onClick={autoFetch} disabled={fetching} className="inline-flex items-center gap-2 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-[14px] font-semibold text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-70">
              {fetching ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-emerald-300 border-t-emerald-600" /> : <span className="grid h-4 w-4 place-items-center rounded-full bg-emerald-600 text-white"><Ic.Check className="h-3 w-3" /></span>}
              {fetching ? "Fetching…" : "Auto-Fetch from ABHA ID"}
            </button>
          </div>
        </div>
      </header>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6">
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
          {/* LEFT — form (7) */}
          <div className="space-y-6 xl:col-span-7">
            {/* Demographics */}
            <Card icon={Ic.Shield} title="Demographics" sub="Section 1 · Patient identity & anthropometrics">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Patient ID"><TextInput value={patientId} onChange={() => {}} readOnly /></Field>
                <Field label="ABHA Health ID"><TextInput value={abha} onChange={setAbha} /></Field>
                <div className="sm:col-span-2"><Field label="Full Name"><TextInput value={fullName} onChange={setFullName} /></Field></div>
                <Field label="Age"><TextInput value={age} onChange={setAge} suffix="years" inputMode="numeric" /></Field>
                <Field label="Biological Sex">
                  <Segmented value={sex} onChange={v => setSex(v as Sex)} options={[{ v: "male", label: "Male" }, { v: "female", label: "Female" }, { v: "other", label: "Other" }]} />
                </Field>
                <Field label="Weight"><TextInput value={weight} onChange={setWeight} suffix="kg" inputMode="decimal" /></Field>
                <Field label="Height"><TextInput value={height} onChange={setHeight} suffix="cm" inputMode="decimal" /></Field>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-3 rounded-xl bg-[#f8fafc] px-4 py-3">
                <span className="text-[12px] font-semibold text-slate-500">Auto-computed:</span>
                <Pill sev={bmiC.sev}>BMI {bmiVal ? bmiVal.toFixed(1) : "—"} kg/m² · {bmiC.label}</Pill>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2e8f0] bg-white px-2.5 py-1 text-[12px] font-medium text-slate-600">BSA {bsaVal ? bsaVal.toFixed(2) : "—"} m²</span>
              </div>
            </Card>

            {/* Comorbidities */}
            <Card icon={Ic.Plus} title="Comorbidities &amp; Pre-existing Conditions" sub="Section 2 · Type to search, Enter to add">
              <TagInput tags={comorbidities} placeholder="+ Add Condition" suggestions={COMORBIDITY_SUGGESTIONS}
                onAdd={t => setComorbidities(c => [...c, t])} onRemove={i => setComorbidities(c => c.filter((_, idx) => idx !== i))} />
            </Card>

            {/* Allergies */}
            <Card icon={Ic.Alert} title="Allergies &amp; Sensitivities" sub="Section 3 · Documented adverse reactions" accent="#fee2e2">
              <TagInput danger tags={allergies} placeholder="+ Add Allergy" suggestions={ALLERGY_SUGGESTIONS}
                onAdd={t => setAllergies(a => [...a, t])} onRemove={i => setAllergies(a => a.filter((_, idx) => idx !== i))} />
              <p className="mt-2 text-[11px] text-slate-400">Allergies are surfaced as hard-stops during medication entry.</p>
            </Card>

            {/* Toggles */}
            <Card icon={Ic.Shield} title="Special Status Flags" sub="Section 4 · Physiological modifiers">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Switch label="Pregnancy Status" sub={sex === "male" ? "Not applicable" : "Applies category rules"} on={pregnancy} onToggle={() => setPregnancy(v => !v)} disabled={sex === "male"} />
                <Switch label="Lactation" sub={sex === "male" ? "Not applicable" : "Excretion-based caution"} on={lactation} onToggle={() => setLactation(v => !v)} disabled={sex === "male"} />
                <Switch label="Smoker / Alcohol Use" sub="CYP1A2 & hepatic load" on={substance} onToggle={() => setSubstance(v => !v)} />
              </div>
            </Card>
          </div>

          {/* RIGHT — organ calculators (5) */}
          <div className="space-y-6 xl:col-span-5">
            {/* Renal */}
            <Card icon={Ic.Kidney} title="Renal Function Engine" sub="CKD-EPI 2021 · Creatinine (race-free)">
              <Field label="Serum Creatinine">
                <TextInput value={scr} onChange={setScr} suffix="mg/dL" inputMode="decimal" />
              </Field>

              <div className="mt-5 rounded-xl border border-[#e2e8f0] bg-[#f8fafc] p-4">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Calculated eGFR</div>
                    <div style={font} className="text-[28px] font-bold leading-9 text-slate-900">{egfr ? egfr.toFixed(1) : "—"} <span className="text-[13px] font-medium text-slate-400">mL/min/1.73m²</span></div>
                  </div>
                  <Ic.Gauge className="h-8 w-8 text-slate-300" />
                </div>
                {/* gauge */}
                <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-200">
                  <div className="h-full rounded-full transition-all duration-500" style={{ width: `${gaugePct}%`, background: SEV[renal.sev].dot }} />
                </div>
                <div className="mt-1 flex justify-between text-[10px] font-medium text-slate-400">
                  <span>0</span><span>15</span><span>30</span><span>60</span><span>90</span><span>120+</span>
                </div>
                <div className="mt-3">
                  <Pill sev={renal.sev}>CKD {renal.stage} — {renal.label}</Pill>
                </div>
              </div>

              <div className="mt-3 flex gap-2 rounded-xl border border-[#fed7aa] bg-[#fff7ed] p-3">
                <Ic.Alert className="h-4 w-4 shrink-0 text-[#9a3412]" />
                <p className="text-[12px] leading-4 text-[#9a3412]">
                  Renally cleared drugs (e.g., <span className="font-semibold">Metformin, Enoxaparin</span>) require automatic dose &amp; interaction-risk amplification (<span className="font-semibold">{renal.toxMultiplier.toFixed(1)}×</span>).
                </p>
              </div>
            </Card>

            {/* Hepatic */}
            <Card icon={Ic.Liver} title="Hepatic Impairment Classifier" sub="Child-Pugh scoring">
              <Field label="Child-Pugh Score / Clinical Assessment">
                <div className="relative">
                  <button type="button" onClick={() => setCpOpen(o => !o)} className={`${inputCls} flex items-center justify-between text-left`}>
                    {childPughOpts[childPugh]}
                    <Ic.Down className={`h-4 w-4 text-slate-400 transition ${cpOpen ? "rotate-180" : ""}`} />
                  </button>
                  {cpOpen && (
                    <ul className="absolute z-10 mt-1 w-full overflow-hidden rounded-lg border border-[#e2e8f0] bg-white py-1 shadow-lg">
                      {(Object.keys(childPughOpts) as (keyof typeof childPughOpts)[]).map(k => (
                        <li key={k}><button onClick={() => { setChildPugh(k); setCpOpen(false) }} className={`block w-full px-3 py-2 text-left text-[14px] hover:bg-slate-50 ${k === childPugh ? "font-semibold text-[#1e40af]" : "text-slate-700"}`}>{childPughOpts[k]}</button></li>
                      ))}
                    </ul>
                  )}
                </div>
              </Field>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <Field label="Total Bilirubin"><TextInput value={bili} onChange={setBili} suffix="mg/dL" inputMode="decimal" /></Field>
                <Field label="Albumin"><TextInput value={albumin} onChange={setAlbumin} suffix="g/dL" inputMode="decimal" /></Field>
                <Field label="ALT"><TextInput value={alt} onChange={setAlt} suffix="U/L" inputMode="numeric" /></Field>
                <Field label="AST"><TextInput value={ast} onChange={setAst} suffix="U/L" inputMode="numeric" /></Field>
              </div>
              <div className="mt-4 flex items-center justify-between rounded-xl bg-[#f8fafc] px-4 py-3">
                <span className="text-[12px] font-semibold text-slate-500">Computed class</span>
                <Pill sev={hepatic.cls === "A" ? "low" : hepatic.cls === "B" ? "moderate" : "critical"}>Child-Pugh {hepatic.cls} · {hepatic.points} pts</Pill>
              </div>
            </Card>

            {/* Vulnerability summary */}
            <section className="overflow-hidden rounded-2xl border border-[#fde68a] bg-[#fffbeb] shadow-[0_1px_3px_rgba(15,23,42,0.05)]">
              <div className="flex items-center gap-3 border-b border-[#fde68a] px-5 py-4">
                <span className="grid h-9 w-9 place-items-center rounded-lg bg-[#fef3c7] text-[#854d0e]"><Ic.Alert className="h-5 w-5" /></span>
                <h3 style={font} className="text-[16px] font-semibold text-[#854d0e]">Contextual Vulnerability Summary</h3>
              </div>
              <div className="space-y-2.5 p-5">
                {[
                  { k: "Age Factor", v: ageN >= 60 ? `>60 Years (${ageMultiplier.toFixed(1)}× Risk Multiplier)` : `${ageN} Years (${ageMultiplier.toFixed(1)}× Multiplier)` },
                  { k: "Renal Clearance", v: `${renal.key === "normal" ? "Normal" : "Impaired"} (${renal.toxMultiplier.toFixed(1)}× Toxicity Multiplier)` },
                  { k: "Hepatic Clearance", v: `Child-Pugh ${hepatic.cls}` },
                ].map(r => (
                  <div key={r.k} className="flex items-center justify-between rounded-lg border border-[#fde68a] bg-white/70 px-4 py-2.5">
                    <span className="text-[13px] font-medium text-[#713f12]">{r.k}</span>
                    <span className="text-[13px] font-semibold text-[#854d0e]">{r.v}</span>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-lg bg-[#854d0e] px-4 py-3">
                  <span className="text-[13px] font-semibold text-amber-50">Organ Burden Index</span>
                  <span className="inline-flex items-center gap-2 text-[14px] font-bold text-white">{burdenLabel} <span className="rounded-md bg-white/20 px-2 py-0.5 text-[12px]">{organBurden.toFixed(1)}×</span></span>
                </div>
                <p className="pt-1 text-[11px] leading-4 text-[#92610f]">
                  {burdenSev === "critical" || burdenSev === "high" ? "Elevated susceptibility to adverse drug reactions — interaction thresholds tightened." : "Standard interaction thresholds applied."}
                </p>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* Footer */}
      <footer className="flex flex-wrap items-center gap-4 border-t border-[#e2e8f0] bg-white px-8 py-3.5">
        <p className="flex items-center gap-2 text-[11px] leading-[14px] text-slate-500">
          <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-500"><Ic.Shield className="h-3.5 w-3.5" /></span>
          MediGuard is a decision-support prototype. Verify clinical labs prior to finalizing therapy.
        </p>
        <div className="ml-auto flex items-center gap-3">
          <button onClick={onCancel} className="rounded-lg border border-[#e2e8f0] bg-white px-5 py-2.5 text-[14px] font-semibold text-slate-700 transition hover:bg-slate-50">Cancel</button>
          <button onClick={onProceed} className="inline-flex items-center gap-2 rounded-lg bg-[#4f46e5] px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:bg-[#4338ca] focus:outline-none focus:ring-4 focus:ring-indigo-500/20">
            Proceed to Medication Entry <Ic.Chevron className="h-4 w-4" />
          </button>
        </div>
      </footer>
    </div>
  )
}
