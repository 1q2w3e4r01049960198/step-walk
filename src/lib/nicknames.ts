const KO = {
  pre: ["수현", "민지", "지훈", "유나", "도윤", "서연", "건우", "하린", "예준"],
  mom: ["맘", "아빠"],
  vibe: ["빡런", "공원지박령", "치킨금지", "동네바퀴", "퇴근후걷기", "헬창준비생", "날새는쏘닉", "새벽산책러", "걷는도롱뇽", "만보기노예", "런닝중독자", "야식참기"],
};
const EN = {
  vibe: ["GymRatJoe", "ParkGhost", "NoChickenZoe", "BlockLooper", "AfterWorkWalker", "GymNoob", "NightOwlSonic", "DawnStroller", "WalkingSalamander", "StepSlave", "RunAddict", "NoMidnightSnack", "TrailMixTed", "PavementPro", "MorningMiler"],
};
const rand = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export function randomNick(lang: string): string {
  if (lang === "ko") {
    const style = Math.random();
    if (style < 0.4) return rand(KO.pre) + rand(KO.mom) + Math.floor(Math.random() * 90 + 10);
    if (style < 0.8) return rand(KO.vibe) + Math.floor(Math.random() * 90 + 10);
    return rand(KO.vibe);
  }
  return rand(EN.vibe) + Math.floor(Math.random() * 90 + 10);
}

export function randomRanking(lang: string, count: number, min = 6000, max = 22000) {
  const seen = new Set<string>();
  const out: { name: string; steps: number }[] = [];
  while (out.length < count) {
    const n = randomNick(lang);
    if (seen.has(n)) continue;
    seen.add(n);
    out.push({ name: n, steps: Math.floor(Math.random() * (max - min) + min) });
  }
  return out.sort((a, b) => b.steps - a.steps);
}
