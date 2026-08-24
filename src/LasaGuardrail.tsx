import { useMemo, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 5: Indian Brand Normalization & LASA Guardrails
   Maps local brands → RxNorm/SNOMED and flags Look-Alike/Sound-Alike
   dispensing risks via Jaro-Winkler string similarity.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

/* ================= String similarity (Jaro-Winkler) ================= */
export function jaro(a: string, b: string): number {
  a = a.toLowerCase(); b = b.toLowerCase()
  if (a === b) return 1
  if (!a.length || !b.length) return 0
  const range = Math.max(0, Math.floor(Math.max(a.length, b.length) / 2) - 1)
  const aM = new Array(a.length).fill(false)
  const bM = new Array(b.length).fill(false)
  let matches = 0
  for (let i = 0; i < a.length; i++) {
    const lo = Math.max(0, i - range), hi = Math.min(i + range + 1, b.length)
    for (let j = lo; j < hi; j++) {
      if (!bM[j] && a[i] === b[j]) { aM[i] = bM[j] = true; matches++; break }
    }
  }
  if (!matches) return 0
  let t = 0, k = 0
  for (let i = 0; i < a.length; i++) {
    if (aM[i]) { while (!bM[k]) k++; if (a[i] !== b[k]) t++; k++ }
  }
  t /= 2
  return (matches / a.length + matches / b.length + (matches - t) / matches) / 3
}
export function jaroWinkler(a: string, b: string, p = 0.1): number {
  const j = jaro(a, b)
  let l = 0
  while (l < 4 && a[l]?.toLowerCase() === b[l]?.toLowerCase()) l++
  return j + l * p * (1 - j)
}

/* ================= Reference data ================= */
type Ingredient = { rxcui: string; name: string; strength?: string; snomed: string; drugClass: string }
type BrandEntry = { brand: string; ingredients: Ingredient[] }

const BRAND_DB: BrandEntry[] = [
  { brand: "GNAP-10", ingredients: [{ rxcui: "315891", name: "Enalapril Maleate", strength: "10 mg", snomed: "ACE Inhibitor", drugClass: "ACE Inhibitor" }] },
  { brand: "Medzol", ingredients: [{ rxcui: "6960", name: "Midazolam", strength: "5 mg", snomed: "Benzodiazepine Sedative", drugClass: "Sedative" }] },
  { brand: "Medzole", ingredients: [{ rxcui: "6922", name: "Metronidazole", strength: "400 mg", snomed: "Nitroimidazole Antibiotic", drugClass: "Antibiotic" }] },
  { brand: "Zovirax", ingredients: [{ rxcui: "281", name: "Acyclovir", strength: "400 mg", snomed: "Antiviral", drugClass: "Antiviral" }] },
  { brand: "Storax", ingredients: [{ rxcui: "42347", name: "Citicoline", strength: "500 mg", snomed: "Nootropic / Neuroprotectant", drugClass: "Nootropic" }] },
  { brand: "Telma-H", ingredients: [{ rxcui: "854933", name: "Telmisartan", strength: "40 mg", snomed: "Angiotensin II Antagonist", drugClass: "ARB" }] },
]

/* High-risk LASA confusable pairs (bidirectional) */
const LASA_PAIRS: [string, string][] = [
  ["Medzol", "Medzole"],
  ["Storax", "Zovirax"],
  ["Losartan", "Lorazepam"],
]

/* ================= Normalization + LASA engine ================= */
export type LasaWarning = {
  confusableBrand: string
  confusableIngredient: string
  confusableClass: string
  similarity: number
  level: "critical" | "high"
}
export type NormalizationResult = {
  raw: string
  brand: string
  ingredients: Ingredient[]
  lasa: LasaWarning | null
}

const stripStrength = (s: string) => s.replace(/\d+(?:\.\d+)?\s?(?:mg|mcg|g|ml|iu).*$/i, "").trim()

export function normalizeAndCheck(raw: string): NormalizationResult {
  const brand = stripStrength(raw)
  const entry = BRAND_DB.find(b => b.brand.toLowerCase() === brand.toLowerCase())
  const ingredients = entry?.ingredients ?? []

  // find LASA partner
  let lasa: LasaWarning | null = null
  for (const [x, y] of LASA_PAIRS) {
    const partner = brand.toLowerCase() === x.toLowerCase() ? y : brand.toLowerCase() === y.toLowerCase() ? x : null
    if (partner) {
      const pEntry = BRAND_DB.find(b => b.brand.toLowerCase() === partner.toLowerCase())
      const sim = jaroWinkler(brand, partner)
      lasa = {
        confusableBrand: partner,
        confusableIngredient: pEntry?.ingredients[0]?.name ?? "Unknown",
        confusableClass: pEntry?.ingredients[0]?.drugClass ?? "Unknown",
        similarity: sim,
        level: sim >= 0.9 ? "critical" : "high",
      }
      break
    }
  }
  return { raw, brand, ingredients, lasa }
}

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  X: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Stop: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 3l9 16H3l9-16z" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>),
  Arrow: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 12h15m0 0l-5-5m5 5l-5 5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Check: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M5 12l4.5 4.5L19 7" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Shield: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Pill: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(45 12 12)" stroke="currentColor" strokeWidth="1.7" /><path d="M9.5 9.5l5 5" stroke="currentColor" strokeWidth="1.7" /></svg>),
}

/* ================= Row components ================= */
function LasaRow({ r, choice, onChoose }: { r: NormalizationResult; choice: string | null; onChoose: (name: string) => void }) {
  const w = r.lasa!
  const mine = r.ingredients[0]
  return (
    <div className="overflow-hidden rounded-2xl border-2" style={{ borderColor: "#991b1b", background: "#fee2e2" }}>
      <div className="grid grid-cols-1 md:grid-cols-[220px_1fr]">
        {/* left */}
        <div className="border-b border-[#fecaca] p-5 md:border-b-0 md:border-r">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#b91c1c]">Entered Brand</div>
          <div style={font} className="mt-1 text-[18px] font-bold text-[#991b1b]">{r.raw}</div>
          <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-semibold text-[#991b1b]">
            <span className="h-2 w-2 rounded-full bg-[#dc2626]" /> LASA Match {(w.similarity * 100).toFixed(0)}%
          </span>
        </div>
        {/* right — guardrail */}
        <div className="p-5">
          <div className="flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#991b1b] text-white"><Ic.Stop className="h-6 w-6" /></span>
            <div>
              <h4 style={font} className="text-[15px] font-bold text-[#991b1b]">Severe LASA (Look-Alike / Sound-Alike) Conflict Detected</h4>
              <p className="mt-1 text-[13px] leading-5 text-[#7f1d1d]">
                The brand name <span className="font-semibold">&ldquo;{r.brand}&rdquo;</span> is used for <span className="font-semibold">{mine?.name} ({mine?.drugClass})</span>.
                It is frequently confused with <span className="font-semibold">&ldquo;{w.confusableBrand}&rdquo; ({w.confusableIngredient} / {w.confusableClass})</span>.
              </p>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-[#991b1b]">Confirm active ingredient to proceed</div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {[{ name: mine?.name ?? "", cls: mine?.drugClass ?? "" }, { name: w.confusableIngredient, cls: w.confusableClass }].map(opt => {
                const active = choice === opt.name
                return (
                  <button key={opt.name} onClick={() => onChoose(opt.name)}
                    className={`flex items-center justify-between rounded-xl border-2 px-4 py-3 text-left transition ${active ? "border-[#166534] bg-[#dcfce7]" : "border-[#991b1b] bg-white hover:bg-red-50"}`}>
                    <span>
                      <span className="block text-[14px] font-bold" style={{ color: active ? "#166534" : "#991b1b" }}>Confirm: {opt.name}</span>
                      <span className="block text-[12px] text-slate-500">{opt.cls}</span>
                    </span>
                    {active && <span className="grid h-6 w-6 place-items-center rounded-full bg-[#166534] text-white"><Ic.Check className="h-4 w-4" /></span>}
                  </button>
                )
              })}
            </div>
            {choice && <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-lg bg-[#166534] px-3 py-1.5 text-[12px] font-semibold text-white"><Ic.Check className="h-3.5 w-3.5" /> Locked to {choice} — dispensing guardrail satisfied</div>}
          </div>
        </div>
      </div>
    </div>
  )
}

function NormalRow({ r }: { r: NormalizationResult }) {
  const ing = r.ingredients[0]
  return (
    <div className="overflow-hidden rounded-2xl border border-[#bbf7d0] bg-[#f0fdf4]">
      <div className="grid grid-cols-1 items-center gap-4 p-5 md:grid-cols-[200px_1fr]">
        <div className="border-b border-[#bbf7d0] pb-3 md:border-b-0 md:border-r md:pb-0 md:pr-4">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-[#15803d]">Entered Brand</div>
          <div style={font} className="mt-1 text-[18px] font-bold text-[#166534]">{r.raw}</div>
        </div>
        {ing ? (
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg border border-[#e2e8f0] bg-white px-3 py-2 text-[14px] font-semibold text-slate-700">{r.brand}</span>
            <Ic.Arrow className="h-5 w-5 text-[#22c55e]" />
            <span className="inline-flex items-center gap-2 rounded-lg bg-[#166534] px-3 py-2 text-[14px] font-bold text-white">
              <Ic.Pill className="h-4 w-4" /> {ing.name} {ing.strength}
            </span>
            <span className="rounded-md border border-[#bfdbfe] bg-[#eff6ff] px-2.5 py-1 text-[12px] font-semibold text-[#1e40af]">RxCUI: {ing.rxcui}</span>
            <span className="rounded-md border border-[#bbf7d0] bg-white px-2.5 py-1 text-[12px] font-semibold text-[#166534]">{ing.drugClass}</span>
            <span className="rounded-md border border-[#e2e8f0] bg-white px-2.5 py-1 text-[12px] font-medium text-slate-500">SNOMED: {ing.snomed}</span>
          </div>
        ) : (
          <div className="text-[13px] text-slate-500">No RxNorm mapping found — manual verification required.</div>
        )}
      </div>
    </div>
  )
}

/* ================= Modal ================= */
export default function LasaGuardrail({ inputs, onClose, onConfirm }: { inputs: string[]; onClose: () => void; onConfirm?: (choices: Record<string, string>) => void }) {
  const results = useMemo(() => inputs.map(normalizeAndCheck), [inputs])
  const lasaResults = results.filter(r => r.lasa)
  const [choices, setChoices] = useState<Record<string, string>>({})

  const criticalCount = lasaResults.filter(r => r.lasa!.level === "critical").length
  const allResolved = lasaResults.every(r => choices[r.raw])

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm sm:p-8">
      <div className="w-full max-w-3xl rounded-2xl bg-white shadow-2xl">
        {/* header */}
        <div className="flex items-center justify-between border-b border-[#e2e8f0] px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#eff6ff] text-[#1e40af]"><Ic.Shield className="h-5 w-5" /></span>
            <div>
              <h3 style={font} className="text-[17px] font-bold text-slate-900">Brand Normalization &amp; Dispensing Safety Check</h3>
              <p className="text-[12px] text-slate-500">RxNorm / SNOMED CT mapping · CDSCO LASA guardrail</p>
            </div>
          </div>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label="Close"><Ic.X className="h-5 w-5" /></button>
        </div>

        {/* status badge */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e2e8f0] bg-[#f8fafc] px-6 py-3">
          {criticalCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#991b1b] bg-[#fee2e2] px-3 py-1 text-[12px] font-bold text-[#991b1b]">
              <Ic.Stop className="h-4 w-4" /> {criticalCount} Critical LASA Alert{criticalCount > 1 ? "s" : ""} Detected
            </span>
          ) : lasaResults.length > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#f97316] bg-[#ffedd5] px-3 py-1 text-[12px] font-bold text-[#9a3412]"><Ic.Stop className="h-4 w-4" /> {lasaResults.length} LASA Alert(s)</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#22c55e] bg-[#dcfce7] px-3 py-1 text-[12px] font-bold text-[#166534]"><Ic.Check className="h-4 w-4" /> All brands normalized cleanly</span>
          )}
          <span className="text-[12px] text-slate-500">{results.length} brand{results.length > 1 ? "s" : ""} checked</span>
        </div>

        {/* rows */}
        <div className="max-h-[60vh] space-y-4 overflow-y-auto p-6">
          {results.map(r => r.lasa
            ? <LasaRow key={r.raw} r={r} choice={choices[r.raw] ?? null} onChoose={name => setChoices(c => ({ ...c, [r.raw]: name }))} />
            : <NormalRow key={r.raw} r={r} />
          )}
        </div>

        {/* footer */}
        <div className="flex items-center justify-between gap-3 border-t border-[#e2e8f0] px-6 py-4">
          <p className="text-[11px] leading-4 text-slate-500">
            {lasaResults.length > 0 && !allResolved
              ? "Resolve all LASA conflicts by confirming the active ingredient before continuing."
              : "Verify normalized ingredients against the physical prescription prior to dispensing."}
          </p>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="rounded-lg border border-[#e2e8f0] bg-white px-4 py-2.5 text-[14px] font-semibold text-slate-700 hover:bg-slate-50">Cancel</button>
            <button
              disabled={lasaResults.length > 0 && !allResolved}
              onClick={() => onConfirm?.(choices)}
              className="rounded-lg bg-[#1e40af] px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-[#1d3a9e] disabled:cursor-not-allowed disabled:opacity-50">
              Accept &amp; Continue
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
