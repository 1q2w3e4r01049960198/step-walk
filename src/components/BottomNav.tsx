import { Link, useRouterState } from "@tanstack/react-router";
import { Home, Trophy, Timer as TimerIcon, Salad } from "lucide-react";
import type { Lang } from "@/lib/i18n";

export function BottomNav({ lang, onSameTabPress }: { lang: Lang; onSameTabPress?: (key: string) => void }) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const hash = useRouterState({ select: (s) => s.location.hash });
  const current: string =
    path === "/timer" ? "timer" :
    path === "/diet" ? "diet" :
    hash === "rank" ? "rank" : "home";

  const items = [
    { key: "home", to: "/", hash: "", Icon: Home, label: lang === "ko" ? "홈" : "Home" },
    { key: "rank", to: "/", hash: "rank", Icon: Trophy, label: lang === "ko" ? "랭킹" : "Ranking" },
    { key: "diet", to: "/diet", hash: "", Icon: Salad, label: lang === "ko" ? "식단" : "Diet" },
    { key: "timer", to: "/timer", hash: "", Icon: TimerIcon, label: lang === "ko" ? "타이머" : "Timer" },
  ] as const;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 bg-pedo-card/95 backdrop-blur border-t border-pedo-border">
      <div className="max-w-md mx-auto grid grid-cols-4">
        {items.map((it) => {
          const active = current === it.key;
          return (
            <Link
              key={it.key}
              to={it.to}
              hash={it.hash || undefined}
              onClick={() => { if (active) onSameTabPress?.(it.key); }}
              className={`flex flex-col items-center gap-1 py-3 ${active ? "text-pedo-accent" : "text-pedo-muted"}`}
            >
              <it.Icon className="size-5" />
              <span className="text-[11px] font-semibold">{it.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
