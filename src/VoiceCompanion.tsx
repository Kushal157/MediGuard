import { useEffect, useRef, useState } from "react"

/* ----------------------------------------------------------------
   MediGuard — Stage 9: Autonomous Voice Agentic Companion
   Empathetic voice-first assistant. Explains & reminds only — a hard
   guardrail blocks any request to alter/stop medication.
------------------------------------------------------------------- */

const font = { fontFamily: "'Plus Jakarta Sans','Inter',sans-serif" }
type Lang = "en" | "hi"

/* ================= Agentic intent router + guardrails ================= */
export type Intent = "reminder_query" | "interaction_query" | "education" | "symptom_log" | "medical_advice" | "greeting"
export type AgentReply = { intent: Intent; text: string; hi: string; guardrail: boolean; escalate: boolean }

/** Mirrors LangGraph routing: classify → if medical advice, force fallback. */
export function routeQuery(transcript: string): AgentReply {
  const q = transcript.toLowerCase()
  const asksToChange = /\b(stop|quit|discontinue|should i (stop|take|not)|reduce|increase|double|skip|change my dose|can i stop|is it safe to stop)\b/.test(q)
  if (asksToChange) {
    return {
      intent: "medical_advice", guardrail: true, escalate: true,
      text: "I cannot change your medication. Please consult your doctor before stopping or adjusting any medicine.",
      hi: "मैं आपकी दवा नहीं बदल सकता। कृपया कोई भी दवा रोकने या बदलने से पहले अपने डॉक्टर से सलाह लें।",
    }
  }
  if (/(with milk|with food|with water|empty stomach|before|after meal|खाने)/.test(q)) {
    return { intent: "education", guardrail: false, escalate: false,
      text: "It is best to take Metformin with water after your meal to avoid stomach upset.",
      hi: "पेट की परेशानी से बचने के लिए मेटफॉर्मिन को भोजन के बाद पानी के साथ लेना सबसे अच्छा है।" }
  }
  if (/(with|together|gap|same time|ashwagandha|interaction)/.test(q)) {
    return { intent: "interaction_query", guardrail: false, escalate: false,
      text: "Your doctor has reviewed this combination. Please keep a 4-hour gap between Ashwagandha and your BP medicine.",
      hi: "आपके डॉक्टर ने इस संयोजन की समीक्षा की है। कृपया अश्वगंधा और अपनी बीपी दवा के बीच 4 घंटे का अंतर रखें।" }
  }
  if (/(when|what time|remind|schedule|kab|समय)/.test(q)) {
    return { intent: "reminder_query", guardrail: false, escalate: false,
      text: "Your next dose is Losartan 50mg this evening at 8:00 PM. Take it with plenty of water.",
      hi: "आपकी अगली खुराक आज शाम 8:00 बजे लोसार्टन 50mg है। इसे खूब पानी के साथ लें।" }
  }
  if (/(pain|dizzy|nausea|feel|symptom|दर्द|चक्कर)/.test(q)) {
    return { intent: "symptom_log", guardrail: false, escalate: true,
      text: "I've logged that you're feeling unwell and shared it with your care team. If symptoms are severe, please contact your doctor.",
      hi: "मैंने दर्ज कर लिया है कि आप ठीक महसूस नहीं कर रहे हैं और इसे आपकी देखभाल टीम के साथ साझा किया है।" }
  }
  return { intent: "greeting", guardrail: false, escalate: false,
    text: "I'm here to help you understand your medicines and reminders. What would you like to know?",
    hi: "मैं आपकी दवाओं और अनुस्मारकों को समझने में मदद के लिए यहाँ हूँ। आप क्या जानना चाहेंगे?" }
}

const SAMPLE_QUERIES = [
  "Can I take my diabetes pill with milk?",
  "Can I take Ashwagandha with my BP medicine?",
  "When should I take my next medicine?",
  "Should I stop taking Losartan?",
]

/* ================= Icons ================= */
type IconProps = { className?: string }
const Ic = {
  Back: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M15 6l-6 6 6 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Mic: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.9" /><path d="M6 11a6 6 0 0012 0M12 17v4" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" /></svg>),
  Keyboard: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" /><path d="M7 10h.01M11 10h.01M15 10h.01M8 14h8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>),
  Stop: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor" /></svg>),
  Globe: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.7" /><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" stroke="currentColor" strokeWidth="1.4" /></svg>),
  Shield: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M12 2l7 3v6c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V5l7-3z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>),
  Send: (p: IconProps) => (<svg viewBox="0 0 24 24" fill="none" className={p.className} aria-hidden><path d="M4 12l16-8-6 16-3-6-7-2z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>),
}

type Msg = { role: "user" | "ai"; text: string; hi?: string; guardrail?: boolean }

export default function VoiceCompanion({ onClose }: { onClose?: () => void }) {
  const [lang, setLang] = useState<Lang>("en")
  const [listening, setListening] = useState(false)
  const [typing, setTyping] = useState(false)
  const [draft, setDraft] = useState("")
  const [qIndex, setQIndex] = useState(0)
  const [msgs, setMsgs] = useState<Msg[]>([
    { role: "user", text: "Can I take my diabetes pill with milk?" },
    { role: "ai", text: "It is best to take Metformin with water after your meal to avoid stomach upset.", hi: "पेट की परेशानी से बचने के लिए मेटफॉर्मिन को भोजन के बाद पानी के साथ लेना सबसे अच्छा है।" },
  ])
  const scrollRef = useRef<HTMLDivElement>(null)

  useEffect(() => { scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" }) }, [msgs])

  const submit = (text: string) => {
    if (!text.trim()) return
    const reply = routeQuery(text)
    setMsgs(m => [...m, { role: "user", text }, { role: "ai", text: reply.text, hi: reply.hi, guardrail: reply.guardrail }])
    setDraft("")
  }

  // simulate STT: hold-to-listen cycles through sample queries
  const startListening = () => {
    setListening(true)
    const query = SAMPLE_QUERIES[qIndex % SAMPLE_QUERIES.length]
    setQIndex(i => i + 1)
    setTimeout(() => { setListening(false); submit(query) }, 1900)
  }

  return (
    <div className="absolute inset-0 z-40 flex flex-col bg-gradient-to-b from-[#312e81] via-[#1e1b4b] to-[#0f172a] text-white">
      {/* header */}
      <div className="flex items-center justify-between px-4 pb-2 pt-9">
        <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white" aria-label="Back"><Ic.Back className="h-5 w-5" /></button>
        <h2 style={font} className="text-[15px] font-bold">MediGuard Voice Companion</h2>
        <button onClick={() => setLang(l => l === "en" ? "hi" : "en")} className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-1.5 text-[11px] font-semibold">
          <Ic.Globe className="h-3.5 w-3.5" /> {lang === "en" ? "EN" : "हिं"}
        </button>
      </div>

      {/* orb canvas */}
      <div className="flex flex-1 flex-col items-center justify-center">
        <div className="mb-6 text-center">
          <div style={font} className="text-[16px] font-semibold text-cyan-200">
            {listening ? "Listening…" : "Tap to speak"}
          </div>
          <div className="text-[13px] text-indigo-200/70">{listening ? "सुन रहा हूँ…" : "बोलने के लिए टैप करें"}</div>
        </div>

        <div className="relative grid place-items-center">
          {/* pulsing rings */}
          {listening && [0, 1, 2].map(i => (
            <span key={i} className="absolute rounded-full border border-cyan-400/40" style={{ width: 150 + i * 40, height: 150 + i * 40, animation: `vcping 2s ${i * 0.4}s ease-out infinite` }} />
          ))}
          {/* orb */}
          <div className={`relative grid h-40 w-40 place-items-center rounded-full bg-gradient-to-br from-[#06b6d4] to-[#10b981] shadow-[0_0_60px_rgba(6,182,212,0.5)] transition-transform ${listening ? "scale-105" : ""}`}>
            <div className="absolute inset-3 rounded-full bg-gradient-to-br from-cyan-300/40 to-emerald-400/20 blur-md" />
            {/* waveform */}
            <div className="flex items-end gap-1">
              {[14, 26, 20, 34, 18, 30, 16].map((h, i) => (
                <span key={i} className="w-1.5 rounded-full bg-white/90" style={{ height: h, animation: listening ? `vcwave 0.8s ${i * 0.09}s ease-in-out infinite` : undefined }} />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* glassmorphic chat card */}
      <div className="rounded-t-3xl border-t border-white/15 bg-white/10 backdrop-blur-xl">
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-white/30" />
        <div ref={scrollRef} className="max-h-[220px] space-y-3 overflow-y-auto px-4 py-4">
          {msgs.map((m, i) => (
            m.role === "user" ? (
              <div key={i} className="flex justify-end">
                <div className="max-w-[80%] rounded-2xl rounded-br-md bg-white/90 px-3.5 py-2.5 text-[13px] font-medium text-slate-800">{m.text}</div>
              </div>
            ) : (
              <div key={i} className="flex justify-start">
                <div className={`max-w-[85%] rounded-2xl rounded-bl-md px-3.5 py-2.5 text-[13px] ${m.guardrail ? "border border-amber-300/50 bg-amber-400/20 text-amber-50" : "bg-indigo-500/30 text-indigo-50"}`}>
                  {m.guardrail && <div className="mb-1 flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-amber-200"><Ic.Shield className="h-3 w-3" /> Safety Guardrail</div>}
                  <p className="leading-5">{m.text}</p>
                  {m.hi && <p className="mt-1 text-[12px] leading-4 opacity-75">{m.hi}</p>}
                </div>
              </div>
            )
          ))}
        </div>

        {/* controls */}
        {typing ? (
          <div className="flex items-center gap-2 px-4 pb-8 pt-1">
            <input autoFocus value={draft} onChange={e => setDraft(e.target.value)} onKeyDown={e => e.key === "Enter" && submit(draft)}
              placeholder="Type your question…" className="flex-1 rounded-full bg-white/90 px-4 py-3 text-[14px] text-slate-800 outline-none placeholder:text-slate-400" />
            <button onClick={() => submit(draft)} className="grid h-11 w-11 place-items-center rounded-full bg-[#06b6d4] text-white" aria-label="Send"><Ic.Send className="h-5 w-5" /></button>
            <button onClick={() => setTyping(false)} className="grid h-11 w-11 place-items-center rounded-full bg-white/15 text-white" aria-label="Voice"><Ic.Mic className="h-5 w-5" /></button>
          </div>
        ) : (
          <div className="flex items-center justify-around px-4 pb-8 pt-1">
            <button onClick={() => setTyping(true)} className="grid h-12 w-12 place-items-center rounded-full bg-white/10 text-white" aria-label="Keyboard"><Ic.Keyboard className="h-6 w-6" /></button>
            <button onClick={startListening} disabled={listening}
              className={`relative grid h-[72px] w-[72px] place-items-center rounded-full bg-gradient-to-br from-[#06b6d4] to-[#10b981] text-white shadow-[0_0_30px_rgba(16,185,129,0.6)] transition active:scale-95 ${listening ? "animate-pulse" : ""}`} aria-label="Record">
              <Ic.Mic className="h-8 w-8" />
            </button>
            <button onClick={onClose} className="grid h-12 w-12 place-items-center rounded-full bg-red-500/80 text-white" aria-label="End chat"><Ic.Stop className="h-6 w-6" /></button>
          </div>
        )}
      </div>

      <style>{`
        @keyframes vcping { 0% { opacity: 0.6; transform: scale(0.85); } 100% { opacity: 0; transform: scale(1.25); } }
        @keyframes vcwave { 0%,100% { transform: scaleY(0.5); } 50% { transform: scaleY(1.4); } }
      `}</style>
    </div>
  )
}
