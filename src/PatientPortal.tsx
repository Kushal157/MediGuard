import { useState } from "react"
import VoiceCompanion from "./VoiceCompanion"

/* ----------------------------------------------------------------
   MediGuard — Stage 8: Patient Portal (Mobile 390×844)
   Vernacular medication timeline + accessible safety guidance.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }

type Lang = "en" | "hi"

/* Bilingual content (mirrors VernacularTranslation payload) */
const T = {
  greeting: { en: "Good Morning, Rajesh", hi: "सुप्रभात, राजेश" },
  alertTitle: { en: "Safety Notice", hi: "सुरक्षा सूचना" },
  alert: {
    en: "A potential interaction was found in your recent prescription. Please show this to your doctor.",
    hi: "आपकी नई दवा में एक संभावित समस्या पाई गई है। कृपया अपने डॉक्टर से संपर्क करें।",
  },
  viewDetails: { en: "View Details for Doctor", hi: "डॉक्टर के लिए विवरण देखें" },
  schedule: { en: "Today's Schedule", hi: "आज का शेड्यूल" },
  date: { en: "14th August", hi: "14 अगस्त" },
  tablet: { en: "1 Tablet", hi: "1 गोली" },
  supplement: { en: "Supplement", hi: "पूरक आहार" },
  afterBreakfast: { en: "Take after breakfast", hi: "नाश्ते के बाद लें" },
  separated: { en: "Separated from BP medicine by 4 hours", hi: "बीपी दवा से 4 घंटे अलग रखें" },
  withWater: { en: "Take with plenty of water", hi: "खूब पानी के साथ लें" },
  nav: {
    home: { en: "Home", hi: "होम" },
    meds: { en: "My Medicines", hi: "मेरी दवाएं" },
    voice: { en: "Voice", hi: "आवाज़" },
    profile: { en: "Profile", hi: "प्रोफ़ाइल" },
  },
} as const

const tr = (o: { en: string; hi: string }, l: Lang) => o[l]

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  Bell: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M6 9a6 6 0 1112 0c0 5 2 6 2 6H4s2-1 2-6z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M10 19a2 2 0 004 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Warn: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 4l8.5 15H3.5L12 4z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M12 10v4M12 17h.01" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Home: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 11l8-7 8 7M6 10v9h12v-9" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Pill: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(45 12 12)" stroke="currentColor" strokeWidth="1.8" /><path d="M9.5 9.5l5 5" stroke="currentColor" strokeWidth="1.8" /></svg>),
  Mic: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" /><path d="M6 11a6 6 0 0012 0M12 17v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  User: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><circle cx="12" cy="8" r="3.5" stroke="currentColor" strokeWidth="1.8" /><path d="M5 20a7 7 0 0114 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Chevron: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
}

type Slot = {
  emoji: string; period: { en: string; hi: string }; time: string
  med: string; note: { en: string; hi: string }
  badge: { en: string; hi: string }; badgeIcon: string; warn?: boolean; accent: string
}
const SLOTS: Slot[] = [
  { emoji: "☀️", period: { en: "Morning", hi: "सुबह" }, time: "08:00 AM", med: "Metformin 500mg", note: T.tablet, badge: T.afterBreakfast, badgeIcon: "🍽️", accent: "#f59e0b" },
  { emoji: "🕛", period: { en: "Afternoon", hi: "दोपहर" }, time: "01:00 PM", med: "Ashwagandha", note: T.supplement, badge: T.separated, badgeIcon: "⚠️", warn: true, accent: "#14b8a6" },
  { emoji: "🌙", period: { en: "Evening", hi: "शाम" }, time: "08:00 PM", med: "Losartan 50mg", note: T.tablet, badge: T.withWater, badgeIcon: "💧", accent: "#6366f1" },
]

export default function PatientPortal({ onViewDoctor }: { onViewDoctor?: () => void }) {
  const [lang, setLang] = useState<Lang>("en")
  const [tab, setTab] = useState<"home" | "meds" | "voice" | "profile">("home")
  const [voiceOpen, setVoiceOpen] = useState(false)

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-[#eef2ff] via-[#f8fafc] to-[#ecfeff] p-6">
      {/* Phone frame */}
      <div className="relative h-[844px] w-[390px] overflow-hidden rounded-[44px] border-[12px] border-[#0f172a] bg-[#f7f9fc] shadow-2xl">
        {/* notch */}
        <div className="absolute left-1/2 top-0 z-30 h-6 w-36 -translate-x-1/2 rounded-b-2xl bg-[#0f172a]" />

        <div className="flex h-full flex-col">
          {/* status/header */}
          <div className="bg-white px-5 pb-3 pt-9">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-[#6366f1] to-[#1e40af] text-[15px] font-bold text-white">RV</span>
                <div>
                  <div className="text-[12px] text-slate-400">{lang === "en" ? "Welcome back" : "वापसी पर स्वागत है"}</div>
                  <div style={font} className="text-[17px] font-bold text-slate-900">{tr(T.greeting, lang)}</div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button className="relative grid h-10 w-10 place-items-center rounded-full bg-slate-100 text-slate-600" aria-label="Notifications">
                  <Ic.Bell className="h-5 w-5" />
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#f97316]" />
                </button>
              </div>
            </div>
            {/* language selector */}
            <div className="mt-3 inline-flex rounded-full bg-slate-100 p-1">
              <button onClick={() => setLang("en")} className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${lang === "en" ? "bg-white text-[#1e40af] shadow-sm" : "text-slate-500"}`}>A · English</button>
              <button onClick={() => setLang("hi")} className={`rounded-full px-3 py-1 text-[12px] font-semibold transition ${lang === "hi" ? "bg-white text-[#1e40af] shadow-sm" : "text-slate-500"}`}>अ · हिंदी</button>
            </div>
          </div>

          {/* scroll area */}
          <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5">
            {tab === "home" && (
              <>
                {/* Alert banner */}
                <div className="rounded-2xl border border-[#fed7aa] bg-[#fff7ed] p-4">
                  <div className="flex items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#ffedd5] text-[#ea580c]"><Ic.Warn className="h-6 w-6" /></span>
                    <div>
                      <div style={font} className="text-[14px] font-bold text-[#9a3412]">{tr(T.alertTitle, lang)}</div>
                      <p className="mt-1 text-[13px] leading-5 text-[#9a3412]">{tr(T.alert, lang)}</p>
                      {lang === "en" && <p className="mt-1.5 text-[12px] leading-4 text-[#c2620f]">{T.alert.hi}</p>}
                    </div>
                  </div>
                  <button onClick={onViewDoctor} className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#ea580c] py-3 text-[14px] font-bold text-white transition active:scale-[0.98]">
                    {tr(T.viewDetails, lang)} <Ic.Chevron className="h-4 w-4" />
                  </button>
                </div>

                {/* Timeline */}
                <div>
                  <div className="mb-3 flex items-baseline justify-between">
                    <h2 style={font} className="text-[16px] font-bold text-slate-900">{tr(T.schedule, lang)}</h2>
                    <span className="text-[12px] font-medium text-slate-400">{tr(T.date, lang)}</span>
                  </div>

                  <div className="relative space-y-4 pl-2">
                    <div className="absolute bottom-3 left-[13px] top-3 w-0.5 bg-slate-200" />
                    {SLOTS.map(s => (
                      <div key={s.med} className="relative flex gap-4">
                        <span className="z-10 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white text-[14px] shadow ring-2 ring-slate-100">{s.emoji}</span>
                        <div className="flex-1 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{tr(s.period, lang)}</span>
                            <span className="text-[12px] font-bold text-slate-500">{s.time}</span>
                          </div>
                          <div className="mt-1.5 flex items-center gap-2.5">
                            <span className="grid h-9 w-9 place-items-center rounded-xl" style={{ background: `${s.accent}1a`, color: s.accent }}><Ic.Pill className="h-5 w-5" /></span>
                            <div>
                              <div style={font} className="text-[15px] font-bold text-slate-900">{s.med}</div>
                              <div className="text-[12px] text-slate-500">{tr(s.note, lang)}</div>
                            </div>
                          </div>
                          <div className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-semibold ${s.warn ? "bg-[#fff7ed] text-[#9a3412]" : "bg-[#eff6ff] text-[#1e40af]"}`}>
                            <span>{s.badgeIcon}</span> {tr(s.badge, lang)}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}

            {tab === "meds" && (
              <div className="flex flex-col items-center justify-center gap-3 py-24 text-center">
                <span className="grid h-16 w-16 place-items-center rounded-3xl bg-[#eff6ff] text-[#1e40af]"><Ic.Pill className="h-8 w-8" /></span>
                <div style={font} className="text-[16px] font-bold text-slate-800">{tr(T.nav.meds, lang)}</div>
                <p className="max-w-[220px] text-[13px] text-slate-500">{lang === "en" ? "Scan a new prescription or view all your medicines." : "नई पर्ची स्कैन करें या अपनी सभी दवाएं देखें।"}</p>
                <button className="mt-2 rounded-full bg-[#1e40af] px-5 py-2.5 text-[13px] font-bold text-white">{lang === "en" ? "Scan Prescription" : "पर्ची स्कैन करें"}</button>
              </div>
            )}
            {tab === "voice" && (
              <div className="flex flex-col items-center justify-center gap-4 py-24 text-center">
                <span className="grid h-20 w-20 place-items-center rounded-full bg-[#ecfeff] text-[#0e7490] ring-8 ring-cyan-100"><Ic.Mic className="h-9 w-9" /></span>
                <div style={font} className="text-[16px] font-bold text-slate-800">{lang === "en" ? "Ask in your language" : "अपनी भाषा में पूछें"}</div>
                <p className="max-w-[230px] text-[13px] text-slate-500">{lang === "en" ? "\"When should I take my BP medicine?\"" : "\"मुझे अपनी बीपी दवा कब लेनी चाहिए?\""}</p>
                <button onClick={() => setVoiceOpen(true)} className="mt-2 rounded-full bg-gradient-to-br from-[#06b6d4] to-[#10b981] px-5 py-2.5 text-[13px] font-bold text-white shadow-[0_0_24px_rgba(16,185,129,0.4)]">{lang === "en" ? "Start Voice Companion" : "वॉइस कंपैनियन शुरू करें"}</button>
              </div>
            )}
            {tab === "profile" && (
              <div className="space-y-3 py-4">
                <div className="rounded-2xl bg-white p-5 text-center shadow-sm">
                  <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-gradient-to-br from-[#6366f1] to-[#1e40af] text-[20px] font-bold text-white">RV</span>
                  <div style={font} className="mt-2 text-[16px] font-bold text-slate-900">Rajesh Verma</div>
                  <div className="text-[12px] text-slate-500">62 · PID-9042 · ABHA linked</div>
                </div>
                {[
                  { en: "My Doctors", hi: "मेरे डॉक्टर" },
                  { en: "Health Records", hi: "स्वास्थ्य रिकॉर्ड" },
                  { en: "Language & Accessibility", hi: "भाषा और सुगमता" },
                ].map(r => (
                  <button key={r.en} className="flex w-full items-center justify-between rounded-2xl bg-white px-4 py-3.5 text-[14px] font-medium text-slate-700 shadow-sm">
                    {tr(r, lang)} <Ic.Chevron className="h-4 w-4 text-slate-300" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Bottom nav */}
          <div className="border-t border-slate-100 bg-white px-2 pb-6 pt-2">
            <div className="flex items-center justify-around">
              {([
                ["home", Ic.Home, T.nav.home],
                ["meds", Ic.Pill, T.nav.meds],
                ["voice", Ic.Mic, T.nav.voice],
                ["profile", Ic.User, T.nav.profile],
              ] as const).map(([key, Icon, label]) => {
                const active = tab === key
                return (
                  <button key={key} onClick={() => setTab(key)} className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-1.5 transition ${active ? "text-[#1e40af]" : "text-slate-400"}`}>
                    <span className={`grid h-9 w-9 place-items-center rounded-xl ${active ? "bg-[#eff6ff]" : ""}`}><Icon className="h-[22px] w-[22px]" /></span>
                    <span className="text-[10px] font-semibold">{tr(label, lang)}</span>
                  </button>
                )
              })}
            </div>
          </div>
        </div>

        {voiceOpen && <VoiceCompanion onClose={() => setVoiceOpen(false)} />}
      </div>
    </div>
  )
}
