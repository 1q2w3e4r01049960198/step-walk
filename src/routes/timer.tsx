import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, Play, Pause, Square, RotateCcw, Plus, Minus } from "lucide-react";
import { useSettings, useLongPress } from "@/lib/stepwalk-store";
import { useTimers, timerActions, swElapsedMs, tmRemainingMs, fmtClockCs, fmtClock } from "@/lib/timer-store";
import { useT } from "@/lib/i18n";
import { TopBanner } from "@/components/TopBanner";
import { BottomNav } from "@/components/BottomNav";
import { UsageGuide } from "@/components/UsageGuide";
import { Settings as SettingsIcon, X } from "lucide-react";

export const Route = createFileRoute("/timer")({
  head: () => ({ meta: [{ title: "Timer & Stopwatch" }] }),
  component: TimerPage,
});

type Mode = "sw" | "tm";

function TimerPage() {
  const [settings] = useSettings();
  const t = useT(settings.lang);
  const snap = useTimers();
  const [mode, setMode] = useState<Mode>("sw");
  const [showBanner, setShowBanner] = useState(true);
  const [openGuide, setOpenGuide] = useState(false);
  const guideLong = useLongPress(() => setOpenGuide(true), 600);

  // Timer config (minutes/seconds when stopped)
  const [tMin, setTMin] = useState(1);
  const [tSec, setTSec] = useState(0);

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg pb-24">
      <TopBanner lang={settings.lang} steps={0} visible={showBanner} onClose={() => setShowBanner(false)} />

      <div className="max-w-md mx-auto px-5 pt-16">
        <div className="flex items-center justify-between mb-4">
          <Link to="/" className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <ChevronLeft className="size-4" />
          </Link>
          <div className="text-sm font-semibold">{mode === "sw" ? t.stopwatch : t.timer}</div>
          <button {...guideLong} className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <SettingsIcon className="size-4 text-pedo-muted" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="bg-pedo-card border border-pedo-border rounded-full p-1 grid grid-cols-2 mb-6">
          {(["sw","tm"] as Mode[]).map((m) => (
            <button key={m} onClick={() => setMode(m)}
              className={`py-2 rounded-full text-xs font-bold ${mode===m ? "bg-pedo-accent text-white" : "text-pedo-muted"}`}>
              {m === "sw" ? t.stopwatch : t.timer}
            </button>
          ))}
        </div>

        {mode === "sw" ? <StopwatchView snap={snap} t={t} /> : <TimerView snap={snap} t={t} tMin={tMin} tSec={tSec} setTMin={setTMin} setTSec={setTSec} />}
      </div>

      <BottomNav lang={settings.lang} />

      {openGuide && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={() => setOpenGuide(false)}>
          <div className="bg-pedo-card text-pedo-fg border border-pedo-border w-full max-w-md rounded-3xl p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-3">
              <div className="font-bold">{t.guideTitle}</div>
              <button onClick={() => setOpenGuide(false)} className="size-8 rounded-full bg-pedo-bg flex items-center justify-center"><X className="size-4" /></button>
            </div>
            <UsageGuide lang={settings.lang} />
          </div>
        </div>
      )}
    </div>
  );
}

function StopwatchView({ snap, t }: { snap: ReturnType<typeof useTimers>; t: ReturnType<typeof useT> }) {
  // re-render at high rate while running
  const [, force] = useState(0);
  const raf = useRef<number | null>(null);
  useEffect(() => {
    if (!snap.sw.running) return;
    const tick = () => { force((x) => x + 1); raf.current = requestAnimationFrame(tick); };
    raf.current = requestAnimationFrame(tick);
    return () => { if (raf.current) cancelAnimationFrame(raf.current); };
  }, [snap.sw.running]);
  const ms = swElapsedMs(snap);
  return (
    <div className="bg-gradient-to-br from-pedo-card to-pedo-bg border border-pedo-border rounded-3xl p-8 flex flex-col items-center shadow-sm">
      <div className="text-[44px] font-bold tabular-nums tracking-tight">{fmtClockCs(ms)}</div>
      <div className="mt-6 flex items-center gap-3">
        {!snap.sw.running ? (
          <button onClick={timerActions.swStart} className="px-6 py-3 rounded-full bg-pedo-accent text-white font-bold flex items-center gap-2 active:scale-95">
            <Play className="size-4" /> {t.start}
          </button>
        ) : (
          <button onClick={() => timerActions.swStop(ms)} className="px-6 py-3 rounded-full bg-rose-500 text-white font-bold flex items-center gap-2 active:scale-95">
            <Square className="size-4" /> {t.stop}
          </button>
        )}
        <button onClick={timerActions.swReset} className="px-5 py-3 rounded-full bg-pedo-bg border border-pedo-border font-bold flex items-center gap-2 active:scale-95">
          <RotateCcw className="size-4" /> {t.reset}
        </button>
      </div>
    </div>
  );
}

function TimerView({ snap, t, tMin, tSec, setTMin, setTSec }: { snap: ReturnType<typeof useTimers>; t: ReturnType<typeof useT>; tMin: number; tSec: number; setTMin: (n: number) => void; setTSec: (n: number) => void }) {
  const [, force] = useState(0);
  useEffect(() => {
    if (!snap.tm.running) return;
    const id = setInterval(() => force((x) => x + 1), 200);
    return () => clearInterval(id);
  }, [snap.tm.running]);
  const ms = tmRemainingMs(snap);
  const idle = !snap.tm.running && snap.tm.durationMs === 0;
  const paused = !snap.tm.running && snap.tm.durationMs > 0 && ms > 0;

  return (
    <div className="bg-gradient-to-br from-pedo-card to-pedo-bg border border-pedo-border rounded-3xl p-8 flex flex-col items-center shadow-sm">
      {idle ? (
        <div className="flex items-end gap-4">
          <NumStepper label={t.minLabel} value={tMin} setValue={setTMin} max={59} />
          <div className="text-3xl font-bold pb-2">:</div>
          <NumStepper label={t.secLabel} value={tSec} setValue={setTSec} max={59} />
        </div>
      ) : (
        <div className="text-[44px] font-bold tabular-nums tracking-tight">{fmtClock(ms)}</div>
      )}
      <div className="mt-6 flex items-center gap-3">
        {idle && (
          <button onClick={() => timerActions.tmStart((tMin * 60 + tSec) * 1000)} className="px-6 py-3 rounded-full bg-pedo-accent text-white font-bold flex items-center gap-2 active:scale-95">
            <Play className="size-4" /> {t.start}
          </button>
        )}
        {snap.tm.running && (
          <button onClick={timerActions.tmPause} className="px-6 py-3 rounded-full bg-amber-500 text-white font-bold flex items-center gap-2 active:scale-95">
            <Pause className="size-4" /> {t.pause}
          </button>
        )}
        {paused && (
          <button onClick={() => timerActions.tmStart(snap.tm.durationMs)} className="px-6 py-3 rounded-full bg-pedo-accent text-white font-bold flex items-center gap-2 active:scale-95">
            <Play className="size-4" /> {t.resume}
          </button>
        )}
        {!idle && (
          <button onClick={timerActions.tmReset} className="px-5 py-3 rounded-full bg-pedo-bg border border-pedo-border font-bold flex items-center gap-2 active:scale-95">
            <RotateCcw className="size-4" /> {t.reset}
          </button>
        )}
      </div>
    </div>
  );
}

function NumStepper({ label, value, setValue, max }: { label: string; value: number; setValue: (n: number) => void; max: number }) {
  return (
    <div className="flex flex-col items-center">
      <button onClick={() => setValue(Math.min(max, value + 1))} className="size-8 rounded-full bg-pedo-bg border border-pedo-border flex items-center justify-center active:scale-95"><Plus className="size-3.5" /></button>
      <div className="text-4xl font-bold tabular-nums my-1 w-16 text-center">{String(value).padStart(2, "0")}</div>
      <button onClick={() => setValue(Math.max(0, value - 1))} className="size-8 rounded-full bg-pedo-bg border border-pedo-border flex items-center justify-center active:scale-95"><Minus className="size-3.5" /></button>
      <div className="text-[10px] text-pedo-muted mt-1">{label}</div>
    </div>
  );
}
