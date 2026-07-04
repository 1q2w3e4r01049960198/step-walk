import { useEffect, useState } from "react";
import type { Lang } from "./i18n";

export type Genre = "food" | "life" | "music" | "art" | "movie" | "actor" | "place" | "country" | "book";

export const ALL_GENRES: Genre[] = ["food", "life", "music", "art", "movie", "actor", "place", "country", "book"];

export type WikiSource = "wikipedia" | "namu" | "google";

export interface Settings {
  theme: "light" | "dark";
  lang: Lang;
  autoSync: boolean;
  height: number;
  weight: number;
  age: number;
  gender: "male" | "female" | "other";
  nickname: string;
  targetTopName: string;
  presetSteps: number;
  // QR helper:
  defaultWord: Record<Genre, string>;
  wordLists: Record<Genre, string[]>;
  wikiSource: WikiSource;
  // Leisure quiz preset:
  leisurePresetType: "date" | "word";
  leisurePresetDate: string; // YYYY-MM-DD
  leisurePresetWord: string;
  // Behavior toggles:
  showLeisurePopup: boolean;
  realPedometer: boolean;
}

const DEFAULT_WORDS_KO: Record<Genre, string[]> = {
  food: ["타코", "피자", "햄버거", "스무디", "아이스크림", "핫도그", "스파게티", "샐러드", "치킨", "라멘"],
  life: ["명상", "산책", "독서", "요가", "정리정돈", "요리", "수면", "글쓰기", "사진", "여행"],
  music: ["재즈", "록", "클래식", "힙합", "K-POP", "EDM", "발라드", "재즈", "인디", "트로트"],
  art: ["인상주의", "초현실주의", "추상화", "팝아트", "르네상스", "조각", "현대미술", "수채화", "유화", "판화"],
  movie: ["인셉션", "기생충", "타이타닉", "매트릭스", "라라랜드", "어벤져스", "조커", "인터스텔라", "올드보이", "센과 치히로의 행방불명"],
  actor: ["송강호", "전도연", "이병헌", "마동석", "윤여정", "박서준", "김혜수", "공유", "수지", "정우성"],
  place: ["에펠탑", "콜로세움", "만리장성", "타지마할", "마추픽추", "피라미드", "그랜드캐니언", "산토리니", "후지산", "오로라"],
  country: ["일본", "프랑스", "이탈리아", "스페인", "독일", "태국", "베트남", "미국", "캐나다", "호주"],
  book: ["1984", "데미안", "어린왕자", "노인과 바다", "위대한 개츠비", "이방인", "변신", "호밀밭의 파수꾼", "죄와 벌", "햄릿"],
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "light",
  lang: "ko",
  autoSync: false,
  height: 170,
  weight: 65,
  age: 28,
  gender: "other",
  nickname: "나",
  targetTopName: "나",
  presetSteps: 8423,
  defaultWord: {
    food: "피자", life: "명상", music: "재즈", art: "인상주의",
    movie: "인셉션", actor: "송강호", place: "에펠탑", country: "일본", book: "1984",
  },
  wordLists: DEFAULT_WORDS_KO,
  wikiSource: "wikipedia",
  leisurePresetType: "word",
  leisurePresetDate: "2000-01-01",
  leisurePresetWord: "마술",
  showLeisurePopup: true,
  realPedometer: false,
};

// Live step counter (persists across navigation)
const STEP_KEY = "stepwalk_steps_v1";
export function loadSteps(): number {
  if (typeof window === "undefined") return 0;
  try { return parseInt(localStorage.getItem(STEP_KEY) || "0", 10) || 0; } catch { return 0; }
}
export function saveSteps(n: number) {
  try { localStorage.setItem(STEP_KEY, String(n)); } catch {}
}
export function useLiveSteps(): [number, (n: number | ((p: number) => number)) => void] {
  const [n, setN] = useState<number>(0);
  useEffect(() => {
    setN(loadSteps());
    const onEvt = (e: Event) => {
      const detail = (e as CustomEvent<number>).detail;
      if (typeof detail === "number") setN(detail);
      else setN(loadSteps());
    };
    window.addEventListener("stepwalk:steps", onEvt);
    return () => window.removeEventListener("stepwalk:steps", onEvt);
  }, []);
  const update = (v: number | ((p: number) => number)) => {
    setN((prev) => {
      const nv = typeof v === "function" ? (v as (p: number) => number)(prev) : v;
      saveSteps(nv);
      try { window.dispatchEvent(new CustomEvent("stepwalk:steps", { detail: nv })); } catch {}
      return nv;
    });
  };
  return [n, update];
}
// Broadcast helper so multiple hooks in same page stay in sync.
export function bumpSteps(delta: number) {
  const cur = loadSteps();
  const nv = cur + delta;
  saveSteps(nv);
  try { window.dispatchEvent(new CustomEvent("stepwalk:steps", { detail: nv })); } catch {}
}

const KEY = "stepwalk_v1";

export function loadSettings(): Settings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(s: Settings) {
  try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {}
}

export function useSettings() {
  const [s, setS] = useState<Settings>(DEFAULT_SETTINGS);
  useEffect(() => { setS(loadSettings()); }, []);
  useEffect(() => {
    if (typeof document === "undefined") return;
    document.documentElement.classList.toggle("dark", s.theme === "dark");
  }, [s.theme]);
  const update = (patch: Partial<Settings>) => {
    setS((p) => {
      const n = { ...p, ...patch };
      saveSettings(n);
      return n;
    });
  };
  return [s, update] as const;
}

export function wikiUrl(word: string, src: WikiSource, lang: Lang) {
  const q = encodeURIComponent(word);
  if (src === "namu") return `https://namu.wiki/w/${q}`;
  if (src === "google") return `https://www.google.com/search?q=${q}`;
  return lang === "en" ? `https://en.wikipedia.org/wiki/${q}` : `https://ko.wikipedia.org/wiki/${q}`;
}

// Long-press hook
export function useLongPress(onLong: () => void, ms = 600) {
  let t: ReturnType<typeof setTimeout> | null = null;
  const start = () => { t = setTimeout(onLong, ms); };
  const cancel = () => { if (t) { clearTimeout(t); t = null; } };
  return {
    onPointerDown: start,
    onPointerUp: cancel,
    onPointerLeave: cancel,
    onPointerCancel: cancel,
  };
}

// Single vs double tap discriminator
export function makeTapHandler(onSingle: () => void, onDouble: () => void, gap = 260) {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return () => {
    if (timer) {
      clearTimeout(timer); timer = null;
      onDouble();
    } else {
      timer = setTimeout(() => { timer = null; onSingle(); }, gap);
    }
  };
}

// Stopwatch saved number storage
const SW_KEY = "stepwalk_sw_num";
export function loadStopwatchNum(): number {
  if (typeof window === "undefined") return 0;
  try { return parseInt(localStorage.getItem(SW_KEY) || "0", 10) || 0; } catch { return 0; }
}
export function saveStopwatchNum(n: number) {
  try { localStorage.setItem(SW_KEY, String(n)); } catch {}
}
