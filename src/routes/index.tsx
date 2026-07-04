import { createFileRoute, Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Footprints, X, Coins, RotateCw, Flame, MapPin, Clock, Target,
  Settings as SettingsIcon, QrCode, Sparkles, RefreshCcw,
} from "lucide-react";
import { useSettings, useLongPress, makeTapHandler, loadStopwatchNum, saveStopwatchNum, useLiveSteps, bumpSteps, type Settings } from "@/lib/stepwalk-store";
import { useT, LANGS, type Lang } from "@/lib/i18n";
import { randomNick } from "@/lib/nicknames";
import { TopBanner } from "@/components/TopBanner";
import { BottomNav } from "@/components/BottomNav";
import { UsageGuide } from "@/components/UsageGuide";
import { isActivated } from "@/lib/gate-client";
import { requestMotionPermission, useRealPedometer } from "@/lib/pedometer";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StepWalk — 걸음수 트래커" },
      { name: "description", content: "오늘의 걸음수를 확인하고 랭킹에 도전하세요." },
    ],
  }),
  component: Index,
});

const GOAL = 10000;
const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

function StatCard({ icon, label, value, unit }: { icon: React.ReactNode; label: string; value: string; unit: string }) {
  return (
    <div className="bg-pedo-card border border-pedo-border rounded-2xl p-4">
      <div className="flex items-center gap-1.5 text-pedo-muted text-xs">{icon}<span>{label}</span></div>
      <div className="mt-2 flex items-baseline gap-1">
        <span className="text-2xl font-bold tabular-nums">{value}</span>
        <span className="text-xs text-pedo-muted">{unit}</span>
      </div>
    </div>
  );
}

function Index() {
  const [settings, setSettings] = useSettings();
  const t = useT(settings.lang);
  const navigate = useNavigate();
  const hash = useRouterState({ select: (s) => s.location.hash });
  const tab: "home" | "rank" = hash === "rank" ? "rank" : "home";

  // Activation gate
  useEffect(() => {
    if (!isActivated()) navigate({ to: "/gate", replace: true });
  }, [navigate]);

  const [steps, setSteps] = useLiveSteps();
  const [bankedPoints, setBankedPoints] = useState(0);
  const [showBanner, setShowBanner] = useState(true);
  const [hidden, setHidden] = useState(false);
  const [digits, setDigits] = useState([0, 0, 0, 0, 0]);
  const [taps, setTaps] = useState([0, 0, 0, 0, 0]);
  const [openSettings, setOpenSettings] = useState(false);
  const [openGuide, setOpenGuide] = useState(false);
  const [openRankCfg, setOpenRankCfg] = useState(false);
  const [showLeisure, setShowLeisure] = useState(false);
  const [secretRank, setSecretRank] = useState(false);
  useEffect(() => {
    if (settings.showLeisurePopup) setShowLeisure(true);
  }, [settings.showLeisurePopup]);

  // Real pedometer
  useRealPedometer(settings.realPedometer, () => bumpSteps(1));

  const pct = Math.min(100, (steps / GOAL) * 100);
  const circ = 2 * Math.PI * 52;
  const dash = (pct / 100) * circ;
  const kcal = Math.round(steps * 0.04);
  const km = (steps * 0.0007).toFixed(2);
  const minutes = Math.round(steps / 100);

  const logoLong = useLongPress(() => {
    setTaps([0, 0, 0, 0, 0]); setDigits([0, 0, 0, 0, 0]);
    setHidden(true);
  }, 600);

  const settingsLong = useLongPress(() => setOpenGuide(true), 600);
  const rankLong = useLongPress(() => setOpenRankCfg(true), 600);

  const bump = (i: number) => {
    setTaps((tArr) => {
      const next = [...tArr]; next[i] = tArr[i] + 1; return next;
    });
    setDigits((d) => d.map((v, k) => (k === i ? (taps[i] + 1) % 10 : v)));
  };
  const confirmHidden = () => {
    const n = digits[0] * 10000 + digits[1] * 1000 + digits[2] * 100 + digits[3] * 10 + digits[4];
    setSettings({ presetSteps: n });
    setHidden(false);
  };

  const points = bankedPoints + Math.floor(steps / 10);

  const refreshTap = useMemo(() => makeTapHandler(
    () => setSteps((s) => s + rand(1, 35)),
    () => {
      const sw = loadStopwatchNum();
      setSteps(sw > 0 ? sw : settings.presetSteps);
    },
  ), [settings.presetSteps]);

  const pointTap = useMemo(() => makeTapHandler(
    () => { setBankedPoints((b) => b + Math.floor(steps / 10)); setSteps(0); },
    () => { setBankedPoints(0); setSteps(0); },
  ), [steps]);

  const pedoReset = () => {
    setSteps(0);
    saveStopwatchNum(0);
    setSettings({ presetSteps: 0 });
  };

  // Same-tab rank press toggles secret mode
  const onSameTab = (k: string) => {
    if (k === "rank") setSecretRank((v) => !v);
  };

  if (hidden) {
    return (
      <div className="fixed inset-0 z-[9999] bg-black grid grid-cols-2 grid-rows-3" style={{ touchAction: "manipulation" }}>
        <button aria-hidden onClick={() => bump(0)} className="bg-black" />
        <button aria-hidden onClick={() => bump(1)} className="bg-black" />
        <button aria-hidden onClick={() => bump(2)} className="bg-black" />
        <button aria-hidden onClick={() => bump(3)} className="bg-black" />
        <button aria-hidden onClick={() => bump(4)} className="bg-black" />
        <button aria-hidden onClick={confirmHidden} className="bg-black" />
      </div>
    );
  }

  const initial = (settings.nickname || "?").slice(0, 1);

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg relative pb-24">
      <TopBanner lang={settings.lang} steps={steps} visible={showBanner} onClose={() => setShowBanner(false)} />

      <div className="max-w-md mx-auto px-5 pt-16">
        {/* Profile card */}
        <div className="bg-pedo-card border border-pedo-border rounded-2xl px-4 py-3 flex items-center gap-3">
          <div className="size-10 rounded-full bg-pedo-accent text-white flex items-center justify-center font-bold">{initial}</div>
          <div className="flex-1 text-sm font-bold truncate">{settings.nickname}</div>
          <button onClick={pointTap} className="flex items-center gap-1.5 bg-pedo-accent/10 text-pedo-accent px-3 py-1.5 rounded-full text-xs font-bold active:scale-95">
            <Coins className="size-3.5" />
            <span className="tabular-nums">{points}</span>
            <span className="text-pedo-muted font-medium">P</span>
          </button>
        </div>

        {/* StepWalk header */}
        <div className="mt-3 flex items-center justify-between">
          <button {...logoLong} className="flex items-center gap-3 active:scale-95 transition-transform">
            <div className="size-11 rounded-2xl bg-pedo-accent flex items-center justify-center">
              <Footprints className="size-5 text-white" />
            </div>
            <span className="font-extrabold text-xl tracking-tight text-pedo-accent">StepWalk</span>
          </button>
          <div className="flex items-center gap-2">
            <Link to="/today" className="size-10 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center active:scale-95" aria-label={t.today}>
              <QrCode className="size-4 text-pedo-muted" />
            </Link>
            <button onClick={() => setOpenSettings(true)} {...settingsLong}
              className="size-10 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center active:scale-95"
              aria-label={t.settings}>
              <SettingsIcon className="size-4 text-pedo-muted" />
            </button>
          </div>
        </div>
      </div>

      {tab === "home" && (
        <div className="max-w-md mx-auto">
          <div className="px-5 mt-4">
            <div className="relative bg-pedo-card rounded-3xl border border-pedo-border p-6 flex flex-col items-center">
              <h1 className="text-xs text-pedo-muted mb-2">{t.todaySteps}</h1>
              <div className="relative size-56 my-2">
                <svg viewBox="0 0 120 120" className="size-full -rotate-90">
                  <circle cx="60" cy="60" r="52" className="stroke-pedo-border" strokeWidth="10" fill="none" />
                  <circle cx="60" cy="60" r="52" stroke="url(#g)" strokeWidth="10" fill="none" strokeLinecap="round" strokeDasharray={`${dash} ${circ}`} className="transition-all duration-700" />
                  <defs>
                    <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
                      <stop offset="0%" stopColor="oklch(0.72 0.18 150)" />
                      <stop offset="100%" stopColor="oklch(0.68 0.16 175)" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <div className="flex items-center gap-2">
                    <div className="text-5xl font-bold tabular-nums tracking-tight">{steps.toLocaleString()}</div>
                    <button aria-label="refresh" onClick={refreshTap} className="size-8 rounded-full bg-pedo-bg border border-pedo-border flex items-center justify-center active:rotate-180 transition-transform duration-500">
                      <RotateCw className="size-4 text-pedo-muted" />
                    </button>
                  </div>
                  <div className="text-xs text-pedo-muted mt-1">/ {GOAL.toLocaleString()} {t.steps}</div>
                </div>
              </div>
              <div className="text-xs text-pedo-muted">{t.goalLeft(Math.max(0, GOAL - steps))}</div>
              <button onClick={pedoReset}
                className="mt-4 px-4 py-2 rounded-full bg-pedo-bg border border-pedo-border text-xs font-bold flex items-center gap-1.5 active:scale-95 text-pedo-muted">
                <RefreshCcw className="size-3.5" /> {t.pedoReset}
              </button>
            </div>
          </div>

          <div className="px-5 mt-4 grid grid-cols-2 gap-3">
            <StatCard icon={<Flame className="size-4" />} label={t.calories} value={kcal.toString()} unit="kcal" />
            <StatCard icon={<MapPin className="size-4" />} label={t.distance} value={km} unit="km" />
            <StatCard icon={<Clock className="size-4" />} label={t.activeTime} value={minutes.toString()} unit={settings.lang === "ko" ? "분" : "min"} />
            <StatCard icon={<Target className="size-4" />} label={t.rate} value={Math.round(pct).toString()} unit="%" />
          </div>
        </div>
      )}

      {tab === "rank" && (
        <div className="max-w-md mx-auto px-5 mt-4">
          <div className="flex items-center justify-between mb-2 px-1">
            <div className="text-sm font-bold">{t.myRank}</div>
            <button {...rankLong} className="text-[11px] text-pedo-muted px-2 py-1 rounded-full bg-pedo-card border border-pedo-border">
              {secretRank ? "● " : ""}{t.settings}
            </button>
          </div>
          <RankingList lang={settings.lang} targetTop={settings.targetTopName} secret={secretRank} />
        </div>
      )}

      <BottomNav lang={settings.lang} onSameTabPress={onSameTab} />

      {showLeisure && <LeisurePopup t={t} onClose={() => setShowLeisure(false)} />}

      {openSettings && (
        <Modal onClose={() => setOpenSettings(false)} title={t.settings}>
          <SettingsForm s={settings} setS={setSettings} t={t} />
        </Modal>
      )}
      {openGuide && (
        <Modal onClose={() => setOpenGuide(false)} title={t.guideTitle}>
          <UsageGuide lang={settings.lang} />
          <div className="mt-4">
            <label className="text-xs text-pedo-muted">{t.preset}</label>
            <input type="number" defaultValue={settings.presetSteps}
              onBlur={(e) => setSettings({ presetSteps: parseInt(e.target.value || "0", 10) || 0 })}
              className="mt-1 w-full bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm" />
          </div>
        </Modal>
      )}
      {openRankCfg && (
        <Modal onClose={() => setOpenRankCfg(false)} title={t.targetTopNick}>
          <input value={settings.targetTopName}
            onChange={(e) => setSettings({ targetTopName: e.target.value })}
            className="w-full bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm" />
          <div className="mt-2 text-[11px] text-pedo-muted">
            {settings.lang === "ko"
              ? "랭킹 탭을 한 번 더 누르면 비밀 모드가 켜지고, 스크롤이 멈춘 순간 화면 맨 위 닉네임이 이 값으로 바뀝니다."
              : "Tap Ranking again to toggle secret mode. When scrolling stops, the top visible nickname becomes this value."}
          </div>
          <div className="mt-4">
            <UsageGuide lang={settings.lang} />
          </div>
        </Modal>
      )}
    </div>
  );
}

function RankingList({ lang, targetTop, secret }: { lang: string; targetTop: string; secret: boolean }) {
  const [rows, setRows] = useState<{ name: string; steps: number }[]>([]);
  const [topIdx, setTopIdx] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  // generate 300 ranks starting at 99999 descending
  useEffect(() => {
    const seen = new Set<string>();
    const out: { name: string; steps: number }[] = [];
    let cur = 99999;
    while (out.length < 300) {
      let n = randomNick(lang);
      let g = 0;
      while (seen.has(n) && g++ < 5) n = randomNick(lang) + (g + 1);
      seen.add(n);
      out.push({ name: n, steps: cur });
      cur -= Math.floor(Math.random() * 250) + 50;
      if (cur < 1) cur = Math.floor(Math.random() * 900) + 100;
    }
    setRows(out);
  }, [lang]);

  useEffect(() => { setTopIdx(0); }, [secret]);

  // Track the first fully-visible row; after ~1.2s of no scrolling, snap so
  // that row aligns flush with the container top — guarantees no clipped row
  // sits above the secret nickname.
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    let stopTimer: ReturnType<typeof setTimeout> | null = null;

    const firstFullyVisibleIdx = () => {
      const cRect = el.getBoundingClientRect();
      const rows = el.querySelectorAll<HTMLElement>("[data-rrow]");
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].getBoundingClientRect();
        if (r.top >= cRect.top - 0.5 && r.bottom <= cRect.bottom + 0.5) return i;
      }
      return 0;
    };

    const snap = () => {
      const cRect = el.getBoundingClientRect();
      const rows = el.querySelectorAll<HTMLElement>("[data-rrow]");
      let target = 0;
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i].getBoundingClientRect();
        if (r.top - cRect.top > -2) { target = i; break; }
      }
      const tr = rows[target];
      if (!tr) return;
      const offset = tr.getBoundingClientRect().top - cRect.top;
      if (Math.abs(offset) > 0.5) el.scrollBy({ top: offset, behavior: "smooth" });
      setTopIdx(target);
    };

    const onScroll = () => {
      setTopIdx(firstFullyVisibleIdx());
      if (stopTimer) clearTimeout(stopTimer);
      stopTimer = setTimeout(snap, 1200);
    };

    setTopIdx(firstFullyVisibleIdx());
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      el.removeEventListener("scroll", onScroll);
      if (stopTimer) clearTimeout(stopTimer);
    };
  }, [rows.length]);


  return (
    <div ref={containerRef} className="bg-pedo-card border border-pedo-border rounded-2xl overflow-y-auto"
      style={{ maxHeight: "calc(100vh - 280px)" }}>
      {rows.map((r, i) => {
        const top = i + 1 <= 3;
        // Top 1-7 nicknames are fixed; secret only swaps from rank 8+
        const isTopVisible = secret && i === topIdx && i >= 7;
        const display = isTopVisible ? targetTop : r.name;
        return (
          <div key={i} data-rrow className={`flex items-center gap-3 px-4 py-2.5 ${i > 0 ? "border-t border-pedo-border" : ""}`}>
            <div className={`size-7 rounded-full text-[11px] font-bold flex items-center justify-center shrink-0 ${top ? "bg-pedo-accent text-white" : "bg-pedo-bg text-pedo-muted"}`}>{i + 1}</div>
            <div className="flex-1 text-sm font-medium truncate">{display}</div>
            <div className="text-sm font-bold tabular-nums">{r.steps.toLocaleString()}</div>
          </div>
        );
      })}
    </div>
  );
}



function LeisurePopup({ t, onClose }: { t: ReturnType<typeof useT>; onClose: () => void }) {
  const navigate = useNavigate();
  const go = () => { onClose(); navigate({ to: "/leisure" }); };
  return (
    <div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm bg-gradient-to-br from-pedo-accent to-pedo-accent2 text-white rounded-[28px] p-6 shadow-2xl">
        <button onClick={onClose} className="absolute top-3 right-3 size-8 rounded-full bg-white/20 flex items-center justify-center"><X className="size-4" /></button>
        <div className="inline-block bg-white/20 text-[10px] font-bold px-2 py-0.5 rounded-full mb-3">{t.leisure.badge}</div>
        <h2 className="text-2xl font-extrabold leading-tight">{t.leisure.title1} <br /> {t.leisure.title2} <br /> {t.leisure.title3}</h2>
        <p className="mt-4 text-sm text-white/90 leading-6">{t.leisure.body1}<br />{t.leisure.body2} {t.leisure.body3}</p>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {t.leisure.chips.map((c) => (
            <span key={c} className="text-[10px] font-bold bg-white/20 px-2 py-1 rounded-full">{c}</span>
          ))}
        </div>
        <button onClick={go} className="mt-5 w-full bg-white text-pedo-accent font-bold py-3 rounded-full flex items-center justify-center gap-2">
          <Sparkles className="size-4" /> {t.leisure.cta}
        </button>
      </div>
    </div>
  );
}

function Modal({ children, onClose, title }: { children: React.ReactNode; onClose: () => void; title: string }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-end sm:items-center justify-center p-3" onClick={onClose}>
      <div className="bg-pedo-card text-pedo-fg border border-pedo-border w-full max-w-md rounded-3xl p-5 max-h-[85vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-3">
          <div className="font-bold">{title}</div>
          <button onClick={onClose} className="size-8 rounded-full bg-pedo-bg flex items-center justify-center"><X className="size-4" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function SettingsForm({ s, setS, t }: { s: Settings; setS: (p: Partial<Settings>) => void; t: ReturnType<typeof useT> }) {
  return (
    <div className="space-y-4">
      <Row label={t.theme}>
        <Seg value={s.theme} onChange={(v) => setS({ theme: v as "light" | "dark" })} opts={[["light", t.light], ["dark", t.dark]]} />
      </Row>
      <div>
        <div className="text-sm mb-2">{t.language}</div>
        <div className="flex flex-wrap gap-1.5">
          {LANGS.map((l) => (
            <button key={l.code} onClick={() => setS({ lang: l.code })}
              className={`px-3 py-1 text-xs rounded-full font-medium border ${s.lang === l.code ? "bg-pedo-accent text-white border-pedo-accent" : "bg-pedo-bg text-pedo-muted border-pedo-border"}`}>
              {l.label}
            </button>
          ))}
        </div>
      </div>
      <Row label={t.autoSync}>
        <Seg value={s.autoSync ? "on" : "off"} onChange={(v) => setS({ autoSync: v === "on" })} opts={[["off", "OFF"], ["on", "ON"]]} />
      </Row>
      <Row label={s.lang === "ko" ? "여가 추천 팝업" : "Leisure popup"}>
        <Seg value={s.showLeisurePopup ? "on" : "off"}
          onChange={(v) => setS({ showLeisurePopup: v === "on" })}
          opts={[["off", "OFF"], ["on", "ON"]]} />
      </Row>
      <Row label={s.lang === "ko" ? "실제 만보기" : "Real pedometer"}>
        <Seg value={s.realPedometer ? "on" : "off"}
          onChange={async (v) => {
            if (v === "on") {
              const ok = await requestMotionPermission();
              if (!ok) { alert(s.lang === "ko" ? "모션 권한이 거부되었어요." : "Motion permission denied."); return; }
            }
            setS({ realPedometer: v === "on" });
          }}
          opts={[["off", "OFF"], ["on", "ON"]]} />
      </Row>
      <div className="grid grid-cols-3 gap-2">
        <Num label={t.height} value={s.height} onChange={(v) => setS({ height: v })} />
        <Num label={t.weight} value={s.weight} onChange={(v) => setS({ weight: v })} />
        <Num label={t.age} value={s.age} onChange={(v) => setS({ age: v })} />
      </div>
      <Row label={t.gender}>
        <Seg value={s.gender} onChange={(v) => setS({ gender: v as Settings["gender"] })} opts={[["male", t.male], ["female", t.female], ["other", t.other]]} />
      </Row>
      <div>
        <label className="text-xs text-pedo-muted">{t.nickname}</label>
        <input value={s.nickname} onChange={(e) => setS({ nickname: e.target.value })}
          className="mt-1 w-full bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm" />
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (<div className="flex items-center justify-between gap-3"><div className="text-sm">{label}</div><div>{children}</div></div>);
}
function Seg<T extends string>({ value, onChange, opts }: { value: T; onChange: (v: T) => void; opts: [T, string][] }) {
  return (
    <div className="inline-flex bg-pedo-bg border border-pedo-border rounded-full p-0.5 flex-wrap">
      {opts.map(([v, label]) => (
        <button key={v} onClick={() => onChange(v)}
          className={`px-3 py-1 text-xs rounded-full font-medium ${value === v ? "bg-pedo-accent text-white" : "text-pedo-muted"}`}>
          {label}
        </button>
      ))}
    </div>
  );
}
function Num({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <div>
      <label className="text-xs text-pedo-muted">{label}</label>
      <input type="number" value={value} onChange={(e) => onChange(parseInt(e.target.value || "0", 10) || 0)}
        className="mt-1 w-full bg-pedo-bg border border-pedo-border rounded-lg px-2 py-1.5 text-sm tabular-nums" />
    </div>
  );
}
