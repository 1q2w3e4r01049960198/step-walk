import { useEffect, useState } from "react";
import { saveStopwatchNum } from "./stepwalk-store";

export type Snapshot = {
  sw: { running: boolean; baseMs: number; startedAt: number };
  tm: { running: boolean; durationMs: number; endAt: number };
};

const KEY = "stepwalk_timers_v1";
const initial: Snapshot = {
  sw: { running: false, baseMs: 0, startedAt: 0 },
  tm: { running: false, durationMs: 0, endAt: 0 },
};

let state: Snapshot = initial;
let loaded = false;
const subs = new Set<() => void>();

function persist() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
}
function emit() { subs.forEach((s) => s()); }
function ensureLoaded() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) state = { ...initial, ...JSON.parse(raw) };
  } catch {}
}

export function getSnapshot(): Snapshot { ensureLoaded(); return state; }

export function swElapsedMs(s: Snapshot = getSnapshot()) {
  return s.sw.running ? s.sw.baseMs + (Date.now() - s.sw.startedAt) : s.sw.baseMs;
}
export function tmRemainingMs(s: Snapshot = getSnapshot()) {
  if (!s.tm.running) return Math.max(0, s.tm.durationMs);
  return Math.max(0, s.tm.endAt - Date.now());
}

export function msToStopwatchNum(total: number): number {
  // Match displayed value exactly (floor, not round) to avoid 0.01s drift
  const cs = Math.floor(Math.max(0, total) / 10);
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return parseInt(`${m}${String(s).padStart(2, "0")}${String(c).padStart(2, "0")}`, 10) || 0;
}

export const timerActions = {
  swStart() {
    ensureLoaded();
    if (state.sw.running) return;
    state = { ...state, sw: { ...state.sw, running: true, startedAt: Date.now() } };
    persist(); emit();
  },
  swStop(displayedMs?: number): number {
    ensureLoaded();
    // Prefer the exact value the UI is showing so the saved/loaded
    // number matches what the user sees the moment they tap Stop.
    const total = displayedMs ?? swElapsedMs();
    state = { ...state, sw: { running: false, baseMs: total, startedAt: 0 } };
    persist(); emit();
    const num = msToStopwatchNum(total);
    saveStopwatchNum(num);
    return num;
  },
  swReset() {
    ensureLoaded();
    state = { ...state, sw: { running: false, baseMs: 0, startedAt: 0 } };
    persist(); emit();
  },
  tmStart(durationMs: number) {
    ensureLoaded();
    if (durationMs <= 0) return;
    state = { ...state, tm: { running: true, durationMs, endAt: Date.now() + durationMs } };
    persist(); emit();
  },
  tmPause() {
    ensureLoaded();
    if (!state.tm.running) return;
    const remaining = tmRemainingMs();
    state = { ...state, tm: { running: false, durationMs: remaining, endAt: 0 } };
    persist(); emit();
  },
  tmReset() {
    ensureLoaded();
    state = { ...state, tm: { running: false, durationMs: 0, endAt: 0 } };
    persist(); emit();
  },
};

export function useTimers(): Snapshot {
  const [, force] = useState(0);
  useEffect(() => {
    ensureLoaded();
    const l = () => force((x) => x + 1);
    subs.add(l);
    force((x) => x + 1);
    let id: ReturnType<typeof setInterval> | null = null;
    const tick = () => force((x) => x + 1);
    const check = () => {
      const anyRun = state.sw.running || state.tm.running;
      if (anyRun && !id) id = setInterval(tick, 200);
      else if (!anyRun && id) { clearInterval(id); id = null; }
    };
    const l2 = () => check();
    subs.add(l2);
    check();
    return () => { subs.delete(l); subs.delete(l2); if (id) clearInterval(id); };
  }, []);
  return state;
}

export function fmtClock(ms: number): string {
  const s = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
export function fmtClockCs(ms: number): string {
  const cs = Math.max(0, Math.floor(ms / 10));
  const m = Math.floor(cs / 6000);
  const s = Math.floor((cs % 6000) / 100);
  const c = cs % 100;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}
