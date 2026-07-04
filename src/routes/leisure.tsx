import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ChevronLeft, Loader2, Sparkles, Sun, CloudRain, Cloud, Snowflake, Wind, CloudLightning, CloudFog, CloudSun } from "lucide-react";

import { useSettings, useLongPress } from "@/lib/stepwalk-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/leisure")({
  head: () => ({ meta: [{ title: "Leisure" }] }),
  component: LeisurePage,
});

type Lang = string;

const TASTE_POOL_KO = [
  "여유로운", "활동적인", "창의적인", "사색적인", "사교적인", "혼자만의",
  "감각적인", "분석적인", "도전적인", "느긋한", "예술적인", "실용적인",
  "모험적인", "낭만적인", "지적인", "에너지 넘치는",
];
const TASTE_POOL_EN = [
  "Relaxed", "Active", "Creative", "Reflective", "Social", "Solo",
  "Sensory", "Analytical", "Challenging", "Easygoing", "Artistic", "Practical",
  "Adventurous", "Romantic", "Intellectual", "Energetic",
];

const WEATHER_KO = ["맑음", "흐림", "비", "눈", "바람", "안개", "더움", "쌀쌀"];
const WEATHER_EN = ["Sunny", "Cloudy", "Rainy", "Snowy", "Windy", "Foggy", "Hot", "Chilly"];
const WEATHER_ICONS = [Sun, Cloud, CloudRain, Snowflake, Wind, CloudFog, CloudSun, CloudLightning];

function pickN<T>(arr: T[], n: number): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, n);
}

// Parse stored leisurePresetDate ("MM-DD" or legacy "YYYY-MM-DD") → {m,d}
function parseMD(s: string): { m: number; d: number } {
  const parts = (s || "").split("-").map((x) => parseInt(x, 10));
  if (parts.length >= 3) return { m: parts[1] || 1, d: parts[2] || 1 };
  if (parts.length === 2) return { m: parts[0] || 1, d: parts[1] || 1 };
  return { m: 1, d: 1 };
}
const pad = (n: number) => String(n).padStart(2, "0");
const fmtMD = (m: number, d: number) => `${pad(m)}/${pad(d)}`;

function L(lang: Lang) {
  const ko = lang === "ko";
  return {
    back: ko ? "뒤로" : "Back",
    intro: ko
      ? "사용자님에게 맞춤형 여가, 취미를 추천·생성 후 보여드리겠습니다."
      : "We'll generate and recommend a personalized leisure activity for you.",
    start: ko ? "시작하기" : "Start",
    q1: ko ? "원하는 취향을 골라주세요" : "Pick a taste",
    q2: ko ? "오늘의 날씨는?" : "Today's weather?",
    q3: ko ? "오전 / 오후" : "AM / PM",
    am: ko ? "오전" : "AM",
    pm: ko ? "오후" : "PM",
    q4: ko ? "시간을 골라주세요" : "Pick the hour",
    qDate: ko ? "사용자님의 생일을 선택해주세요" : "Please select your birthday",
    qWord: ko ? "마음에 드시는 단어를 선택해주세요" : "Pick a word you like",
    month: ko ? "월" : "Month",
    day: ko ? "일" : "Day",
    next: ko ? "다음" : "Next",
    loading: ko ? "로딩중..." : "Loading...",
    thinking1: ko ? "추천된 취미를 보여드리겠습니다..." : "Showing your recommended hobby...",
    thinking2: ko ? "고민중.." : "Thinking..",
    tada: ko ? "짜잔!" : "Ta-da!",
    is: ko ? "입니다!" : "!",
    guideTitle: ko ? "여가 설정" : "Leisure Settings",
    presetType: ko ? "5번째 질문 유형" : "Step 5 type",
    preDate: ko ? "미리 설정된 날짜 (월/일)" : "Preset date (M/D)",
    preWord: ko ? "미리 설정된 단어" : "Preset word",
    typeDate: ko ? "날짜" : "Date",
    typeWord: ko ? "단어" : "Word",
  };
}

function LeisurePage() {
  const [settings, setSettings] = useSettings();
  const t = useT(settings.lang);
  const l = L(settings.lang);
  const navigate = useNavigate();
  const [openCfg, setOpenCfg] = useState(false);
  const cfgLong = useLongPress(() => setOpenCfg(true), 600);

  type Step =
    | "intro" | "taste" | "weather" | "ampm" | "hour"
    | "presetPrompt" | "presetGlitch" | "presetFlood"
    | "loading" | "typing" | "reveal";
  const [step, setStep] = useState<Step>("intro");
  const [taste, setTaste] = useState<string | null>(null);
  const [weather, setWeather] = useState<string | null>(null);
  const [ampm, setAmpm] = useState<"am" | "pm" | null>(null);
  const [hour, setHour] = useState<number | null>(null);
  const [, setBMonth] = useState<number | null>(null);
  const [, setBDay] = useState<number | null>(null);

  const tastePool = settings.lang === "ko" ? TASTE_POOL_KO : TASTE_POOL_EN;
  const weatherList = settings.lang === "ko" ? WEATHER_KO : WEATHER_EN;
  const [tasteOpts, setTasteOpts] = useState<string[]>([]);
  useEffect(() => { setTasteOpts(pickN(tastePool, 4)); }, [tastePool]);

  // typing animation: type phrase, erase, next phrase — sequentially
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (step !== "typing") return;
    const phrases = [l.loading, l.thinking1, l.thinking2];
    let pi = 0, ci = 0, dir: 1 | -1 = 1;
    setTyped("");
    const id = setInterval(() => {
      const cur = phrases[pi];
      ci += dir;
      if (ci > cur.length) {
        dir = -1; ci = cur.length;
      } else if (ci < 0) {
        dir = 1; ci = 0;
        if (pi < phrases.length - 1) pi += 1;
      }
      setTyped(cur.slice(0, Math.max(0, ci)));
    }, 85);
    const end = setTimeout(() => setStep("reveal"), 6500);
    return () => { clearInterval(id); clearTimeout(end); };

  }, [step, l.loading, l.thinking1, l.thinking2]);

  // Auto-advance presetGlitch → presetFlood → loading
  useEffect(() => {
    if (step === "presetGlitch") {
      const id = setTimeout(() => setStep("presetFlood"), 3800);
      return () => clearTimeout(id);
    }
    if (step === "presetFlood") {
      const id = setTimeout(() => setStep("loading"), 5000);
      return () => clearTimeout(id);
    }
    if (step === "loading") {
      const id = setTimeout(() => setStep("typing"), 2400);
      return () => clearTimeout(id);
    }
    if (step === "reveal") {
      const id = setTimeout(() => navigate({ to: "/" }), 8000);
      return () => clearTimeout(id);
    }
  }, [step, navigate]);

  // Prompt auto-advances for both word and date (no input fields shown)
  useEffect(() => {
    if (step === "presetPrompt") {
      const id = setTimeout(() => setStep("presetGlitch"), 3600);
      return () => clearTimeout(id);
    }
  }, [step]);


  const goLoading = (next: Step) => {
    setStep("loading");
    setTimeout(() => setStep(next), 900);
  };

  // Crazy flood uses the user's preset; the final reveal text is ALWAYS fixed.
  const presetMD = parseMD(settings.leisurePresetDate);
  const floodText = settings.leisurePresetType === "date"
    ? fmtMD(presetMD.m, presetMD.d)
    : settings.leisurePresetWord;
  const revealText = (settings.leisurePresetWord || (settings.lang === "ko" ? "마술" : "Magic")).trim();
  const editRevealWord = () => {
    const v = prompt(settings.lang === "ko" ? "마지막에 보여줄 단어를 입력하세요" : "Word to reveal at the end", revealText);
    if (v && v.trim()) setSettings({ leisurePresetWord: v.trim() });
  };

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg pb-24 relative overflow-hidden">
      <div className="max-w-md mx-auto px-5 pt-6">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <ChevronLeft className="size-4" />
          </Link>
          <div className="text-sm font-semibold">{t.leisure.cta}</div>
          <button {...cfgLong} className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center text-xs text-pedo-muted">
            ⚙
          </button>
        </div>

        {step === "intro" && (
          <div className="bg-pedo-card border border-pedo-border rounded-3xl p-6 text-center animate-fade-in">
            <Sparkles className="size-8 text-pedo-accent mx-auto mb-3" />
            <p className="text-sm leading-6">{l.intro}</p>
            <button onClick={() => setStep("taste")} className="mt-6 w-full bg-pedo-accent text-white font-bold py-3 rounded-full active:scale-95">
              {l.start}
            </button>
          </div>
        )}

        {step === "taste" && (
          <StepCard title={l.q1}>
            <div className="grid grid-cols-2 gap-2">
              {tasteOpts.map((x) => (
                <button key={x} onClick={() => { setTaste(x); goLoading("weather"); }}
                  className={`px-3 py-4 rounded-2xl border text-sm font-medium ${taste === x ? "bg-pedo-accent text-white border-pedo-accent" : "bg-pedo-bg border-pedo-border"}`}>
                  {x}
                </button>
              ))}
            </div>
          </StepCard>
        )}

        {step === "weather" && (
          <StepCard title={l.q2}>
            <div className="grid grid-cols-4 gap-2">
              {weatherList.map((w, i) => {
                const Ic = WEATHER_ICONS[i];
                return (
                  <button key={w} onClick={() => { setWeather(w); goLoading("ampm"); }}
                    className={`p-3 rounded-2xl border flex flex-col items-center gap-1 ${weather === w ? "bg-pedo-accent text-white border-pedo-accent" : "bg-pedo-bg border-pedo-border"}`}>
                    <Ic className="size-5" />
                    <span className="text-[11px] font-medium">{w}</span>
                  </button>
                );
              })}
            </div>
          </StepCard>
        )}

        {step === "ampm" && (
          <StepCard title={l.q3}>
            <div className="grid grid-cols-2 gap-3">
              {(["am", "pm"] as const).map((v) => (
                <button key={v} onClick={() => { setAmpm(v); goLoading("hour"); }}
                  className={`py-6 rounded-2xl border text-base font-bold ${ampm === v ? "bg-pedo-accent text-white border-pedo-accent" : "bg-pedo-bg border-pedo-border"}`}>
                  {v === "am" ? l.am : l.pm}
                </button>
              ))}
            </div>
          </StepCard>
        )}

        {step === "hour" && (
          <StepCard title={l.q4}>
            <div className="grid grid-cols-4 gap-2">
              {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                <button key={h} onClick={() => { setHour(h); goLoading("presetPrompt"); }}
                  className={`py-4 rounded-2xl border text-base font-bold tabular-nums ${hour === h ? "bg-pedo-accent text-white border-pedo-accent" : "bg-pedo-bg border-pedo-border"}`}>
                  {h}
                </button>
              ))}
            </div>
          </StepCard>
        )}

        {step === "presetPrompt" && settings.leisurePresetType === "date" && (
          <StepCard title={l.qDate}>
            <div className="text-center text-xs text-pedo-muted py-6 animate-pulse">...</div>
          </StepCard>
        )}

        {step === "presetPrompt" && settings.leisurePresetType === "word" && (
          <StepCard title={l.qWord}>
            <div className="text-center text-xs text-pedo-muted py-6 animate-pulse">...</div>
          </StepCard>
        )}

        {step === "loading" && (
          <div className="bg-pedo-card border border-pedo-border rounded-3xl p-10 flex flex-col items-center gap-3 animate-fade-in">
            <Loader2 className="size-8 text-pedo-accent animate-spin" />
            <div className="text-xs text-pedo-muted">{l.loading}</div>
          </div>
        )}

        {step === "typing" && (
          <div className="bg-pedo-card border border-pedo-border rounded-3xl p-10 flex flex-col items-center gap-3 animate-fade-in min-h-[180px] justify-center">
            <Loader2 className="size-6 text-pedo-accent animate-spin" />
            <div className="text-sm font-medium text-center min-h-[24px]">
              {typed}<span className="animate-pulse">|</span>
            </div>
          </div>
        )}
      </div>

      {/* Glitch overlay */}
      {step === "presetGlitch" && <FullscreenGlitch />}

      {/* Crazy flood of preset text */}
      {step === "presetFlood" && <FullscreenFlood text={floodText} />}

      {/* Final reveal: fullscreen fill of preset (word or date) + confetti */}
      {step === "reveal" && (
        <FullscreenReveal text={revealText} tada={l.tada} suffix={l.is} onLongPress={editRevealWord} />
      )}

      {openCfg && (
        <div className="fixed inset-0 z-[100] bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setOpenCfg(false)}>
          <div className="bg-pedo-card text-pedo-fg border border-pedo-border w-full max-w-md rounded-3xl p-5" onClick={(e) => e.stopPropagation()}>
            <div className="font-bold mb-3">{l.guideTitle}</div>
            <div className="space-y-3">
              <div>
                <div className="text-xs text-pedo-muted mb-1">{l.presetType}</div>
                <div className="inline-flex bg-pedo-bg border border-pedo-border rounded-full p-0.5">
                  {(["date", "word"] as const).map((v) => (
                    <button key={v} onClick={() => setSettings({ leisurePresetType: v })}
                      className={`px-3 py-1 text-xs rounded-full font-medium ${settings.leisurePresetType === v ? "bg-pedo-accent text-white" : "text-pedo-muted"}`}>
                      {v === "date" ? l.typeDate : l.typeWord}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-xs text-pedo-muted">{l.preDate}</label>
                <div className="grid grid-cols-2 gap-2 mt-1">
                  <select value={presetMD.m}
                    onChange={(e) => setSettings({ leisurePresetDate: `${pad(parseInt(e.target.value, 10))}-${pad(presetMD.d)}` })}
                    className="bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm">
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
                      <option key={m} value={m}>{m} {l.month}</option>
                    ))}
                  </select>
                  <select value={presetMD.d}
                    onChange={(e) => setSettings({ leisurePresetDate: `${pad(presetMD.m)}-${pad(parseInt(e.target.value, 10))}` })}
                    className="bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm">
                    {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                      <option key={d} value={d}>{d} {l.day}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div>
                <label className="text-xs text-pedo-muted">{l.preWord}</label>
                <input value={settings.leisurePresetWord}
                  onChange={(e) => setSettings({ leisurePresetWord: e.target.value })}
                  className="mt-1 w-full bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm" />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


function StepCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="bg-pedo-card border border-pedo-border rounded-3xl p-5 animate-fade-in">
      <div className="text-sm font-bold mb-4">{title}</div>
      {children}
    </div>
  );
}

/**
 * Fullscreen scrambling noise (auto-advances via parent timer).
 */
function FullscreenGlitch() {
  const [noise, setNoise] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setNoise((n) => n + 1), 55);
    return () => clearInterval(id);
  }, []);
  const chars = "▓▒░█▞▚▟▙#@%&*?!01:;.,/\\|-_=+";
  const lines = Array.from({ length: 60 }, () =>
    Array.from({ length: 80 }, () => chars[Math.floor(Math.random() * chars.length)]).join("")
  ).join("\n");
  const shift = (noise % 6) - 3;
  const scanY = (noise * 7) % 100;
  const flick = noise % 9 === 0 ? 0.35 : noise % 13 === 0 ? 0.85 : 1;
  return (
    <div className="fixed inset-0 z-[9999] bg-black overflow-hidden select-none" style={{ opacity: flick }}>
      <pre className="absolute inset-0 m-0 p-2 text-[10px] leading-[10px] font-mono text-white/85 whitespace-pre overflow-hidden"
        style={{ transform: `translate(${shift}px, ${shift * 2}px)`, filter: "grayscale(1) contrast(1.4)" }}>
        {lines}
      </pre>
      <div className="absolute inset-0 pointer-events-none mix-blend-overlay"
        style={{ background: "repeating-linear-gradient(to bottom, rgba(255,255,255,0.10) 0 1px, transparent 1px 3px)" }} />
      <div className="absolute left-0 right-0 bg-white/15 mix-blend-screen pointer-events-none"
        style={{ top: `${scanY}%`, height: "6%", boxShadow: "0 0 40px rgba(255,255,255,0.3)" }} />
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at center, transparent 35%, rgba(0,0,0,0.9) 100%)" }} />
      {noise % 5 === 0 && (
        <div className="absolute left-0 right-0 bg-white mix-blend-difference"
          style={{ top: `${(noise * 13) % 90}%`, height: 2 }} />
      )}
      {noise % 4 === 0 && (
        <div className="absolute left-0 right-0 bg-black"
          style={{ top: `${(noise * 23) % 90}%`, height: 8, transform: `translateX(${shift * 4}px)` }} />
      )}
    </div>
  );
}

/**
 * Computer-style ERROR screen: streams fake code lines, one per tick,
 * highlighting the preset text in yellow for readability.
 */
function FullscreenFlood({ text }: { text: string }) {
  const [lines, setLines] = useState<string[]>([]);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const TEMPLATES = [
      `>>> loading module "${text}" ...`,
      `panic: unhandled exception at 0x{HEX} ("${text}")`,
      `  at recommend.engine (core.js:{N})`,
      `  at hobby.match <${text}> (match.ts:{N})`,
      `WARN  segfault: token="${text}" expected <identifier>`,
      `[FATAL] ${text}: signal SIGTERM received`,
      `> retry attempt {N}/9 for "${text}" failed`,
      `assert(value === "${text}") // assertion failed`,
      `kernel: trap invalid opcode ip:{HEX} sp:{HEX} "${text}"`,
      `ERR_UNCAUGHT: ReferenceError("${text}" is not defined)`,
      `  stack: ${text} > pick() > shuffle() > main()`,
      `  -> dumping core ... ${text}.core (8192 bytes)`,
      `>>> rebuilding index for keyword="${text}"`,
      `[####------] 41% reconstructing "${text}"`,
      `socket closed unexpectedly: peer="${text}"`,
      `parse error near '${text}' (line {N}, col {N})`,
      `kill -9 PID={N}  cmd="recommend ${text}"`,
      `db.query("SELECT * FROM hobbies WHERE tag='${text}'") -> NULL`,
    ];
    const hex = () => Math.floor(Math.random() * 0xffffff).toString(16).toUpperCase().padStart(6, "0");
    const num = () => Math.floor(Math.random() * 9000) + 100;
    const id = setInterval(() => {
      const tpl = TEMPLATES[Math.floor(Math.random() * TEMPLATES.length)];
      const filled = tpl.replace(/\{HEX\}/g, hex).replace(/\{N\}/g, () => String(num()));
      setLines((prev) => [...prev.slice(-26), filled]);
      setTick((t) => t + 1);
    }, 110);
    return () => clearInterval(id);
  }, [text]);

  const renderLine = (line: string, i: number) => {
    const parts = line.split(`"${text}"`);
    return (
      <div key={i} className="whitespace-pre">
        {parts.map((seg, j) => (
          <span key={j}>
            {seg}
            {j < parts.length - 1 && (
              <span style={{ color: "#FFD400", textShadow: "0 0 8px rgba(255,212,0,0.7)" }}>
                "{text}"
              </span>
            )}
          </span>
        ))}
      </div>
    );
  };

  return (
    <div className="fixed inset-0 z-[9999] bg-black overflow-hidden font-mono text-white">
      {/* scanlines */}
      <div className="absolute inset-0 pointer-events-none mix-blend-overlay"
        style={{ background: "repeating-linear-gradient(to bottom, rgba(255,255,255,0.07) 0 1px, transparent 1px 3px)" }} />
      {/* header */}
      <div className="px-3 pt-3 pb-2 text-[11px] tracking-widest text-white/90 border-b border-white/20">
        ⚠ SYSTEM ERROR  0x{(tick * 7).toString(16).toUpperCase().padStart(6, "0")}  ·  SIGNAL_LOST
      </div>
      {/* streaming code */}
      <div className="px-3 py-2 text-[11px] leading-[15px] text-white/90 space-y-[1px]">
        {lines.map(renderLine)}
        <div className="inline-block w-2 h-3 bg-white animate-pulse align-middle ml-1" />
      </div>
      {/* CRT vignette */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.85) 100%)" }} />
    </div>
  );
}


/**
 * Fills the viewport with the text repeating in a grid (for the reveal bg).
 */
function FullscreenFill({ text, dim }: { text: string; dim?: boolean }) {
  const cells = Array.from({ length: 80 }, (_, i) => i);
  return (
    <div className="fixed inset-0 z-[9999] bg-black overflow-hidden">
      <div className="absolute inset-0 grid grid-cols-4 gap-2 p-3">
        {cells.map((i) => (
          <div key={i}
            className={`flex items-center justify-center text-pedo-accent font-extrabold text-xl text-center break-all ${dim ? "opacity-70" : ""}`}>
            {text}
          </div>
        ))}
      </div>
    </div>
  );
}


function FullscreenReveal({ text, tada, suffix, onLongPress }: { text: string; tada: string; suffix: string; onLongPress?: () => void }) {
  const colors = ["#FF4E50", "#F9D423", "#3DBE6F", "#3DA9FC", "#B66DFF", "#FF8FB1", "#FFB347"];
  const pieces = Array.from({ length: 60 }, (_, i) => ({
    i,
    left: Math.random() * 100,
    delay: Math.random() * 0.6,
    dur: 1.6 + Math.random() * 1.4,
    rot: Math.random() * 360,
    color: colors[i % colors.length],
    size: 6 + Math.random() * 8,
  }));
  return (
    <>
      <style>{`
        @keyframes lv-pop {
          0% { transform: scale(0.6); opacity: 0; }
          60% { transform: scale(1.12); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes lv-fall {
          0% { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; }
        }
      `}</style>
      <div className="fixed inset-0 z-[10000] pointer-events-none overflow-hidden">
        {pieces.map((p) => (
          <span key={p.i} style={{
            position: "absolute",
            left: `${p.left}%`,
            top: 0,
            width: p.size,
            height: p.size * 0.45,
            background: p.color,
            borderRadius: 2,
            transform: `rotate(${p.rot}deg)`,
            animation: `lv-fall ${p.dur}s linear ${p.delay}s infinite`,
          }} />
        ))}
        <div className="absolute inset-0 flex items-center justify-center px-6 pointer-events-auto">
          <button
            onContextMenu={(e) => { e.preventDefault(); onLongPress?.(); }}
            onPointerDown={(e) => {
              const target = e.currentTarget;
              const timer = window.setTimeout(() => onLongPress?.(), 600);
              const cancel = () => { window.clearTimeout(timer); target.removeEventListener("pointerup", cancel); target.removeEventListener("pointerleave", cancel); target.removeEventListener("pointercancel", cancel); };
              target.addEventListener("pointerup", cancel);
              target.addEventListener("pointerleave", cancel);
              target.addEventListener("pointercancel", cancel);
            }}
            className="text-center bg-transparent border-0 p-0"
            style={{ animation: "lv-pop 0.5s ease-out both", touchAction: "manipulation" }}
          >
            <div className="text-4xl font-bold text-pedo-fg mb-2 drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              {tada}
            </div>
            <div className="text-3xl font-extrabold text-pedo-fg drop-shadow-[0_2px_8px_rgba(0,0,0,0.6)]">
              "{text}"{suffix}
            </div>
          </button>
        </div>
      </div>
    </>
  );
}



