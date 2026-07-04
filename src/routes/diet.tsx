import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Settings as SettingsIcon, X } from "lucide-react";
import { useSettings, useLongPress, loadSettings, saveSettings } from "@/lib/stepwalk-store";
import { useT } from "@/lib/i18n";
import { TopBanner } from "@/components/TopBanner";
import { BottomNav } from "@/components/BottomNav";
import { UsageGuide } from "@/components/UsageGuide";
import { mealOf, labelOf, gramsOf, kcalOf } from "@/lib/meals";

export const Route = createFileRoute("/diet")({
  head: () => ({ meta: [{ title: "Diet" }] }),
  component: DietPage,
});

const DIET_KEY = "stepwalk_diet_state";
type DietState = { lastViewedDay: number; revealActive: boolean };
function loadDiet(): DietState {
  if (typeof window === "undefined") return { lastViewedDay: 0, revealActive: false };
  try { return { lastViewedDay: 0, revealActive: false, ...JSON.parse(localStorage.getItem(DIET_KEY) || "{}") }; }
  catch { return { lastViewedDay: 0, revealActive: false }; }
}
function saveDiet(s: DietState) { try { localStorage.setItem(DIET_KEY, JSON.stringify(s)); } catch {} }

function DietPage() {
  const [settings] = useSettings();
  const t = useT(settings.lang);
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth()); // 0-indexed
  const [popupDay, setPopupDay] = useState<number | null>(null);
  const [openGuide, setOpenGuide] = useState(false);
  const [showBanner, setShowBanner] = useState(true);
  const [diet, setDiet] = useState<DietState>({ lastViewedDay: 0, revealActive: false });
  useEffect(() => { setDiet(loadDiet()); }, []);

  const guideLong = useLongPress(() => setOpenGuide(true), 600);

  const todayDay = today.getDate();
  const todayMeal = mealOf(todayDay);
  const revealOverlap = diet.revealActive && diet.lastViewedDay > 0;
  const overlapFoods = revealOverlap ? new Set(mealOf(diet.lastViewedDay).filter((x) => todayMeal.includes(x))) : new Set<string>();

  // Same-tab "Diet" press toggles reveal
  const onSameTab = (k: string) => {
    if (k !== "diet") return;
    if (popupDay !== null) return;
    const next = { ...diet, revealActive: !diet.revealActive };
    setDiet(next); saveDiet(next);
  };

  const closePopup = () => {
    if (popupDay !== null) {
      const next = { lastViewedDay: popupDay, revealActive: false };
      setDiet(next); saveDiet(next);
    }
    setPopupDay(null);
  };

  // Calendar grid
  const first = new Date(year, month, 1);
  const startDow = first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < startDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const prevMonth = () => { const m = month - 1; if (m < 0) { setMonth(11); setYear(year - 1); } else setMonth(m); };
  const nextMonth = () => { const m = month + 1; if (m > 11) { setMonth(0); setYear(year + 1); } else setMonth(m); };

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg pb-24">
      <TopBanner lang={settings.lang} steps={0} visible={showBanner} onClose={() => setShowBanner(false)} />

      <div className="max-w-md mx-auto px-5 pt-16">
        <div className="flex items-center justify-between mb-4">
          <Link to="/" className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <ChevronLeft className="size-4" />
          </Link>
          <div className="text-sm font-semibold">{t.diet}</div>
          <button {...guideLong} className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <SettingsIcon className="size-4 text-pedo-muted" />
          </button>
        </div>

        {/* Calendar */}
        <div className="bg-pedo-card border border-pedo-border rounded-2xl p-4">
          <div className="flex items-center justify-between mb-3">
            <button onClick={prevMonth} className="size-8 rounded-full bg-pedo-bg flex items-center justify-center"><ChevronLeft className="size-4" /></button>
            <div className="font-bold">{year} {t.monthNames[month]}</div>
            <button onClick={nextMonth} className="size-8 rounded-full bg-pedo-bg flex items-center justify-center"><ChevronRight className="size-4" /></button>
          </div>
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-pedo-muted mb-1">
            {t.weekShort.map((w) => <div key={w}>{w}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              const isToday = d === todayDay && year === today.getFullYear() && month === today.getMonth();
              return (
                <button key={i} disabled={!d} onClick={() => d && setPopupDay(d)}
                  className={`aspect-square text-xs rounded-lg font-semibold ${!d ? "" : isToday ? "bg-pedo-accent text-white" : "bg-pedo-bg hover:bg-pedo-border"}`}>
                  {d ?? ""}
                </button>
              );
            })}
          </div>
        </div>

        {/* Today's meal */}
        <div className="mt-4 bg-pedo-card border border-pedo-border rounded-2xl p-4">
          <div className="text-sm font-bold mb-3">{t.dietToday} · {today.getMonth()+1}/{todayDay}</div>
          <div className="space-y-2">
            {todayMeal.map((f) => {
              const kcal = kcalOf(f);
              const hide = overlapFoods.has(f);
              const kcalStr = hide ? String(kcal) : kcal.toLocaleString();
              return (
                <div key={f} className="flex items-center justify-between px-3 py-2 rounded-lg bg-pedo-bg">
                  <div className="text-sm font-semibold">{labelOf(f, settings.lang)}</div>
                  <div className="text-xs text-pedo-muted tabular-nums">{gramsOf(f)}{t.grams} · <span className="font-bold text-pedo-fg">{kcalStr}</span> {t.kcal}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <BottomNav lang={settings.lang} onSameTabPress={onSameTab} />

      {/* Day popup — draggable down to peek at today's menu behind */}
      {popupDay !== null && (
        <DraggableSheet onClose={closePopup}>
          <div className="flex items-center justify-between mb-3">
            <div className="font-bold">{year}.{month+1}.{popupDay}</div>
            <button onClick={closePopup} className="size-8 rounded-full bg-pedo-bg flex items-center justify-center"><X className="size-4" /></button>
          </div>
          <div className="space-y-2">
            {mealOf(popupDay).map((f) => (
              <div key={f} className="flex items-center justify-between px-3 py-2 rounded-lg bg-pedo-bg">
                <div className="text-sm font-semibold">{labelOf(f, settings.lang)}</div>
                <div className="text-xs text-pedo-muted tabular-nums">{gramsOf(f)}{t.grams} · {kcalOf(f).toLocaleString()} {t.kcal}</div>
              </div>
            ))}
          </div>
        </DraggableSheet>
      )}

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

function DraggableSheet({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  const [y, setY] = useState(0);
  const dragging = useRef(false);
  const startY = useRef(0);
  const startVal = useRef(0);
  const lastY = useRef(0);
  const lastT = useRef(0);
  const velocity = useRef(0);

  const onDown = (e: React.PointerEvent) => {
    dragging.current = true;
    startY.current = e.clientY; startVal.current = y;
    lastY.current = e.clientY; lastT.current = performance.now();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent) => {
    if (!dragging.current) return;
    const raw = e.clientY - startY.current + startVal.current;
    // rubber-band above 0 (don't go negative)
    const dy = raw < 0 ? -Math.sqrt(-raw) * 3 : raw;
    setY(dy);
    const now = performance.now();
    const dt = Math.max(1, now - lastT.current);
    velocity.current = (e.clientY - lastY.current) / dt; // px per ms
    lastY.current = e.clientY; lastT.current = now;
  };
  const onUp = () => {
    if (!dragging.current) return;
    dragging.current = false;
    const v = velocity.current;
    // Snap: dismiss if flicked down fast or dragged past 40% viewport
    const dismissThreshold = Math.min(260, (typeof window !== "undefined" ? window.innerHeight * 0.35 : 240));
    if (y > dismissThreshold || v > 0.6) onClose();
    else if (v < -0.5) setY(0);
    else setY(y > 90 ? 140 : 0); // half-peek snap
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" onClick={onClose} style={{ touchAction: "none" }}>
      <div className="absolute inset-0 bg-black/40" style={{ opacity: Math.max(0.1, 0.55 - y / 700) }} />
      <div
        className="relative bg-pedo-card text-pedo-fg border border-pedo-border w-full max-w-md rounded-t-3xl p-5 pb-8 shadow-2xl"
        style={{
          transform: `translateY(${y}px)`,
          transition: dragging.current ? "none" : "transform 0.28s cubic-bezier(.2,.9,.3,1.2)",
          touchAction: "none",
        }}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
      >
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-12 h-1.5 rounded-full bg-pedo-border" />
        <div className="pt-3">{children}</div>
      </div>
    </div>
  );
}

// silence unused
void loadSettings; void saveSettings;
