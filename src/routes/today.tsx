import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Settings as SettingsIcon, X } from "lucide-react";
import QRCode from "qrcode";
import { useSettings, useLongPress, ALL_GENRES, type Genre, type WikiSource, wikiUrl } from "@/lib/stepwalk-store";
import { useT } from "@/lib/i18n";
import { UsageGuide } from "@/components/UsageGuide";
import { TopBanner } from "@/components/TopBanner";
import { BottomNav } from "@/components/BottomNav";


export const Route = createFileRoute("/today")({
  head: () => ({ meta: [{ title: "Random QR Generator" }] }),
  component: TodayPage,
});

function TodayPage() {
  const [settings, setSettings] = useSettings();
  const t = useT(settings.lang);
  const [genre, setGenre] = useState<Genre | null>(null);
  const [openSettings, setOpenSettings] = useState(false);
  const [openLongCfg, setOpenLongCfg] = useState(false);

  const longCfg = useLongPress(() => setOpenLongCfg(true), 600);

  const [showBanner, setShowBanner] = useState(true);

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg pb-24">
      <TopBanner lang={settings.lang} steps={0} visible={showBanner} onClose={() => setShowBanner(false)} />
      <div className="max-w-md mx-auto px-5 pt-16">
        <div className="flex items-center justify-between mb-6">
          <Link to="/" className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <ChevronLeft className="size-4" />
          </Link>
          <div className="text-sm font-semibold">{t.qrHelper}</div>
          <button onClick={() => setOpenSettings(true)} {...longCfg}
            className="size-9 rounded-full bg-pedo-card border border-pedo-border flex items-center justify-center">
            <SettingsIcon className="size-4 text-pedo-muted" />
          </button>
        </div>

        {!genre ? (
          <>
            <div className="text-sm text-pedo-muted mb-4">{t.pickGenre}</div>
            <div className="grid grid-cols-3 gap-3">
              {ALL_GENRES.map((g) => (
                <button key={g} onClick={() => setGenre(g)}
                  className="aspect-square bg-pedo-card border border-pedo-border rounded-2xl flex items-center justify-center text-sm font-bold active:scale-95 transition-transform">
                  {t.genres[g]}
                </button>
              ))}
            </div>
          </>
        ) : (
          <div className="pt-8">
            <QrCarousel genre={genre} onBack={() => setGenre(null)} settings={settings} t={t} />
          </div>
        )}
      </div>

      <BottomNav lang={settings.lang} />

      {openSettings && (
        <Modal onClose={() => setOpenSettings(false)} title={t.settings}>
          <div className="space-y-4">
            <Row label={t.theme}>
              <Seg value={settings.theme} onChange={(v) => setSettings({ theme: v as "light" | "dark" })}
                opts={[["light", t.light], ["dark", t.dark]]} />
            </Row>
            <Row label={t.language}>
              <Seg value={settings.lang} onChange={(v) => setSettings({ lang: v as "ko" | "en" })}
                opts={[["ko", "한국어"], ["en", "English"]]} />
            </Row>
          </div>
        </Modal>
      )}

      {openLongCfg && (
        <Modal onClose={() => setOpenLongCfg(false)} title={t.guideTitle}>
          <div className="space-y-5">
            <div>
              <div className="text-sm font-bold text-pedo-accent mb-2">{t.wikiSource}</div>
              <Seg value={settings.wikiSource}
                onChange={(v) => setSettings({ wikiSource: v as WikiSource })}
                opts={[["wikipedia", "Wikipedia"], ["namu", "나무위키"], ["google", "Google"]]} />
            </div>
            <div>
              <div className="text-xs text-pedo-muted mb-2">{t.defaultWordLabel}</div>
              <div className="space-y-2">
                {ALL_GENRES.map((g) => (
                  <div key={g} className="flex items-center justify-between gap-3">
                    <div className="text-sm w-16">{t.genres[g]}</div>
                    <input
                      value={settings.defaultWord[g]}
                      onChange={(e) => setSettings({ defaultWord: { ...settings.defaultWord, [g]: e.target.value } })}
                      className="flex-1 bg-pedo-bg border border-pedo-border rounded-lg px-3 py-1.5 text-sm"
                    />
                  </div>
                ))}
              </div>
            </div>
            <UsageGuide lang={settings.lang} />
          </div>
        </Modal>
      )}
    </div>
  );
}


function QrCarousel({ genre, onBack, settings, t }: { genre: Genre; onBack: () => void; settings: ReturnType<typeof useSettings>[0]; t: ReturnType<typeof useT> }) {
  const list = settings.wordLists[genre] ?? [];
  const items = useMemo(() => Array.from({ length: 10 }, (_, i) => i), [genre]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  // origin for absolute QR URL (so scanning from a phone works)
  const [origin, setOrigin] = useState("");
  useEffect(() => { setOrigin(window.location.origin); }, []);

  // infinite loop scroll
  const onScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    const w = el.clientWidth;
    const idx = Math.round(el.scrollLeft / w);
    // Loop: rendered list is [last, ...10, first]; reposition
    if (idx === 0) el.scrollTo({ left: w * 10, behavior: "auto" });
    else if (idx === 11) el.scrollTo({ left: w, behavior: "auto" });
    else setActive(idx - 1);
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth, behavior: "auto" });
  }, [genre]);

  return (
    <div>
      <div className="flex items-center gap-2 mb-3">
        <button onClick={onBack} className="text-xs text-pedo-muted">‹ {t.genres[genre]}</button>
      </div>
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="flex overflow-x-auto snap-x snap-mandatory scrollbar-hide -mx-5 px-0"
        style={{ scrollbarWidth: "none", scrollSnapStop: "always", overscrollBehaviorX: "contain" }}
      >
        {/* clone of last */}
        <CarouselCard origin={origin} genre={genre} idx={9} wordList={list} settings={settings} t={t} />
        {items.map((i) => (
          <CarouselCard key={i} origin={origin} genre={genre} idx={i} wordList={list} settings={settings} t={t} />
        ))}
        {/* clone of first */}
        <CarouselCard origin={origin} genre={genre} idx={0} wordList={list} settings={settings} t={t} />
      </div>
      <div className="mt-3 flex justify-center gap-1">
        {items.map((i) => (
          <span key={i} className={`size-1.5 rounded-full ${i === active ? "bg-pedo-accent" : "bg-pedo-border"}`} />
        ))}
      </div>
    </div>
  );
}

function CarouselCard({ origin, genre, idx, wordList, settings, t }: { origin: string; genre: Genre; idx: number; wordList: string[]; settings: ReturnType<typeof useSettings>[0]; t: ReturnType<typeof useT> }) {
  const [dataUrl, setDataUrl] = useState("");
  const word = wordList[idx] ?? settings.defaultWord[genre];
  useEffect(() => {
    if (!origin) return;
    // visually unique payload but all scan to the same redirector → default word
    const target = `${origin}/r/${genre}-q-${idx}`;
    QRCode.toDataURL(target, { margin: 1, width: 320, errorCorrectionLevel: "M" })
      .then(setDataUrl)
      .catch(() => setDataUrl(""));
  }, [origin, genre, idx]);

  const moreHref = wikiUrl(word, settings.wikiSource, settings.lang);

  return (
    <div className="snap-center shrink-0 w-full px-5" style={{ scrollSnapStop: "always" }}>
      <div className="bg-pedo-card border border-pedo-border rounded-3xl p-6 flex flex-col items-center">
        <div className="size-64 bg-white rounded-2xl flex items-center justify-center overflow-hidden">
          {dataUrl ? <img src={dataUrl} alt="" className="size-full" /> : <div className="text-pedo-muted text-xs">…</div>}
        </div>
        <a href={moreHref} target="_blank" rel="noopener noreferrer"
          className="mt-4 text-sm font-semibold text-blue-500 hover:underline">{t.seeMore}</a>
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
