import { Footprints, Timer as TimerIcon, X, StopCircle } from "lucide-react";
import { useTimers, swElapsedMs, tmRemainingMs, fmtClock } from "@/lib/timer-store";
import { useT, type Lang } from "@/lib/i18n";

export function TopBanner({
  lang,
  steps,
  visible,
  onClose,
}: {
  lang: Lang;
  steps: number;
  visible: boolean;
  onClose: () => void;
}) {
  const t = useT(lang);
  const snap = useTimers();
  if (!visible) return null;

  const tmActive = snap.tm.running || (snap.tm.durationMs > 0 && !snap.tm.running);
  const swActive = !tmActive && (snap.sw.running || snap.sw.baseMs > 0);

  let Icon: typeof Footprints = Footprints;
  let title: string = t.notif.title;
  let body: string = t.notif.body(steps);
  let tag: string = t.notif.now;
  let accent = "bg-pedo-accent/90";

  if (tmActive) {
    const ms = tmRemainingMs(snap);
    Icon = ms === 0 ? StopCircle : TimerIcon;
    title = lang === "ko" ? "타이머" : "Timer";
    body = ms === 0 ? (lang === "ko" ? "시간 종료" : "Time's up") : fmtClock(ms);
    tag = snap.tm.running
      ? lang === "ko" ? "진행" : "running"
      : lang === "ko" ? "정지" : "paused";
    accent = ms === 0 ? "bg-rose-500" : "bg-amber-500";
  } else if (swActive) {
    Icon = TimerIcon;
    title = lang === "ko" ? "스톱워치" : "Stopwatch";
    body = fmtClock(swElapsedMs(snap));
    tag = snap.sw.running
      ? lang === "ko" ? "진행" : "running"
      : lang === "ko" ? "정지" : "paused";
    accent = "bg-sky-500";
  }

  return (
    <div className="fixed top-0 left-0 right-0 z-40 px-3 pt-3">
      <div className="mx-auto max-w-md bg-black/85 backdrop-blur-xl text-white rounded-2xl px-4 py-3 flex items-center gap-3 shadow-2xl border border-white/10 animate-slide-down">
        <div className={`size-9 rounded-lg ${accent} flex items-center justify-center shrink-0`}>
          <Icon className="size-5 text-white" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-white/90">{title}</span>
            <span className="text-[10px] text-white/50">{tag}</span>
          </div>
          <div className="text-sm font-medium truncate tabular-nums">{body}</div>
        </div>
        <button
          type="button"
          className="size-8 rounded-full bg-white/10 hover:bg-white/20 active:scale-90 flex items-center justify-center shrink-0"
          aria-label="close"
          onClick={onClose}
        >
          <X className="size-4 text-white" />
        </button>
      </div>
    </div>
  );
}
