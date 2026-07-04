import type { Lang } from "@/lib/i18n";

/** 3x2 zone diagram for the hidden digit-input black screen */
function DigitGrid({ lang }: { lang: Lang }) {
  const ko = lang === "ko";
  const cells = ko
    ? [
        ["만 자리", "↑"], ["천 자리", "↑"],
        ["백 자리", "↑"], ["십 자리", "↑"],
        ["일 자리", "↑"], ["확정 / 저장", "✓"],
      ]
    : [
        ["10,000s", "↑"], ["1,000s", "↑"],
        ["100s", "↑"], ["10s", "↑"],
        ["1s", "↑"], ["Confirm", "✓"],
      ];
  return (
    <div className="bg-black rounded-xl p-2 mb-2">
      <div className="grid grid-cols-2 gap-1.5">
        {cells.map(([label, icon], i) => (
          <div key={i} className="aspect-[2/1] rounded-md border border-white/15 flex flex-col items-center justify-center text-white/90">
            <div className="text-[10px] font-bold">{label}</div>
            <div className="text-[10px] opacity-60">{icon} {ko ? "탭 횟수" : "tap count"}</div>
          </div>
        ))}
      </div>
      <div className="text-[10px] text-white/50 text-center mt-1.5">
        {ko ? "각 칸을 탭한 횟수 = 그 자리수 · 10번 = 0" : "Taps in each zone = that digit · 10 wraps to 0"}
      </div>
    </div>
  );
}

/** Refresh-tap diagram (single vs double tap) */
function TapDiagram({ lang }: { lang: Lang }) {
  const ko = lang === "ko";
  return (
    <div className="flex gap-2 mb-2">
      <div className="flex-1 bg-pedo-bg border border-pedo-border rounded-xl p-2 text-center">
        <div className="text-2xl">👆</div>
        <div className="text-[10px] font-bold mt-1">{ko ? "한 번 탭" : "Single tap"}</div>
        <div className="text-[10px] text-pedo-muted">+1~35</div>
      </div>
      <div className="flex-1 bg-pedo-bg border border-pedo-border rounded-xl p-2 text-center">
        <div className="text-2xl">👆👆</div>
        <div className="text-[10px] font-bold mt-1">{ko ? "빠르게 두 번" : "Double tap"}</div>
        <div className="text-[10px] text-pedo-muted">{ko ? "비밀값 불러오기" : "Load hidden value"}</div>
      </div>
    </div>
  );
}

export function UsageGuide({ lang }: { lang: Lang }) {
  const ko = lang === "ko";
  const sections: { title: string; rows: [string, string][]; diagram?: "digit" | "tap" }[] = ko
    ? [
        {
          title: "걸음수 새로고침 (숫자 옆 ↻)",
          diagram: "tap",
          rows: [
            ["한 번 탭", "기존 걸음수에 1~35 랜덤 추가"],
            ["빠르게 두 번 탭", "검은 화면에서 미리 설정한 값 또는 타이머/스톱워치 저장값으로 변경"],
          ],
        },
        {
          title: "포인트(P) 버튼",
          rows: [
            ["한 번 탭", "걸음수 → 0, 포인트는 유지"],
            ["빠르게 두 번 탭", "걸음수와 포인트 모두 0으로 리셋"],
          ],
        },
        {
          title: "만보기 초기화 버튼",
          rows: [
            ["한 번 탭", "걸음수와 저장된 비밀값을 모두 0으로"],
            ["", "포인트는 유지됩니다"],
          ],
        },
        {
          title: "STEP WALK 로고 (꾹 누르기)",
          diagram: "digit",
          rows: [
            ["검은 화면 진입", "6분할 자리수 입력 모드"],
            ["좌상 / 우상", "만 자리 / 천 자리"],
            ["좌중 / 우중", "백 자리 / 십 자리"],
            ["좌하 / 우하", "일 자리 / 확정 (저장)"],
            ["", "로고/만보기와 타이머는 서로 독립적으로 동작합니다"],
          ],
        },
        {
          title: "설정 버튼 (톱니바퀴)",
          rows: [
            ["짧게 탭", "일반 설정 (테마 / 언어 / 프로필)"],
            ["꾹 누르기", "비밀 사용법 + 걸음수 직접 입력"],
          ],
        },
        {
          title: "랭킹 탭",
          rows: [
            ["한 번 진입", "1위 99,999부터 무한 스크롤 랭킹"],
            ["랭킹 버튼 다시 탭", "비밀 모드 ON — 스크롤이 멈추면 화면 상단 닉네임이 지정한 닉네임으로 변경 (8위 아래만)"],
            ["설정 꾹 누르기", "맨 위에 보일 닉네임 변경"],
            ["스냅 보정", "스크롤 멈춤 후 1.2초 → 잘리지 않게 자동 정렬"],
          ],
        },
        {
          title: "식단 탭 (샐러드 아이콘)",
          rows: [
            ["기본", "오늘의 식단 6개 + 이번 달 달력"],
            ["날짜 탭", "그 날의 식단 팝업 (아래로 드래그하면 살짝 내려가서 오늘 메뉴와 동시에 확인 가능)"],
            ["팝업 닫고 식단 탭 다시 탭", "오늘 메뉴 중 그 날과 겹치는 음식의 칼로리에서 쉼표(,) 사라짐 → 공통 단어를 몰래 확인"],
            ["설정 꾹 누르기", "이 사용법 표시"],
          ],
        },
        {
          title: "QR 도우미 (오늘 뭐함?)",
          rows: [
            ["장르 선택", "10개의 QR 카드 (한 장씩 스와이프)"],
            ["설정 꾹 누르기", "검색 사이트(위키/나무위키/구글) 및 장르별 기본 단어 변경"],
            ["QR 스캔", "설정된 기본 단어 검색 페이지로 이동"],
            ["see more", "각 단어의 검색 페이지로 바로 이동"],
          ],
        },
        {
          title: "여가 추천 (새로운 여가, 새로운 하루!)",
          rows: [
            ["진행 순서", "취향 → 날씨 → 오전/오후 → 시간 → 미리 설정한 질문"],
            ["설정 꾹 누르기", "5번째 질문 유형(날짜/단어)과 미리 설정값 변경"],
            ["글리치/에러 화면", "흑백 아날로그 노이즈 + 코드가 한 줄씩 흐름, 미리 설정한 단어는 노랑색으로 강조"],
            ["마지막 화면", "어떤 설정값이든 '짜잔! \"마술\"입니다!'로 고정 + 꽃가루 효과"],
          ],
        },
        {
          title: "타이머 / 스톱워치",
          rows: [
            ["실행 중", "다른 탭으로 자유롭게 이동 가능"],
            ["상단 알림", "실행 중에는 만보기 대신 타이머/스톱워치가 표시"],
            ["스톱워치 정지", "화면에 보이는 숫자 그대로 만보기 비밀값으로 저장"],
            ["설정 꾹 누르기", "이 사용법 표시"],
          ],
        },
      ]
    : [
        {
          title: "Steps refresh (↻ next to count)",
          diagram: "tap",
          rows: [
            ["Single tap", "Adds 1–35 random steps"],
            ["Double tap (fast)", "Loads preset value or saved timer/stopwatch value"],
          ],
        },
        {
          title: "Points (P) pill",
          rows: [
            ["Single tap", "Resets steps to 0, keeps points"],
            ["Double tap (fast)", "Resets both steps and points"],
          ],
        },
        {
          title: "Pedometer Reset button",
          rows: [
            ["Single tap", "Resets steps and the hidden saved value to 0"],
            ["", "Points are kept"],
          ],
        },
        {
          title: "STEP WALK logo (long-press)",
          diagram: "digit",
          rows: [
            ["Enter black screen", "Hidden 6-zone digit input"],
            ["TL / TR", "10,000s / 1,000s"],
            ["ML / MR", "100s / 10s"],
            ["BL / BR", "1s / Confirm (save)"],
            ["", "Logo/pedometer and the timer run independently"],
          ],
        },
        {
          title: "Settings (gear)",
          rows: [
            ["Short tap", "Normal settings (theme/language/profile)"],
            ["Long press", "Hidden usage + manual step preset"],
          ],
        },
        {
          title: "Ranking tab",
          rows: [
            ["First open", "Infinite list, #1 is 99,999"],
            ["Tap Ranking again", "Secret mode — top visible row (rank 8+) becomes your chosen nickname"],
            ["Long-press settings", "Choose that nickname"],
            ["Snap correction", "After 1.2s of no scroll → auto-aligns so no row is clipped"],
          ],
        },
        {
          title: "Diet tab (salad icon)",
          rows: [
            ["Default", "6 foods for today + monthly calendar"],
            ["Tap a date", "Popup with that day's meal (drag down to peek at today's menu behind)"],
            ["Close popup, tap Diet again", "Today's foods that overlap lose the comma in their kcal — reveals shared word"],
            ["Long-press settings", "Shows this guide"],
          ],
        },
        {
          title: "QR helper (What now?)",
          rows: [
            ["Pick a genre", "10 unique-looking QR cards, swipe one at a time"],
            ["Long-press settings", "Switch search source and default word per genre"],
            ["Scan QR", "Opens the default word on the chosen search site"],
            ["see more", "Direct link to that word's search page"],
          ],
        },
        {
          title: "Leisure quiz (New leisure, new day!)",
          rows: [
            ["Flow", "Taste → Weather → AM/PM → Hour → preset question"],
            ["Long-press settings", "Change step-5 type (date/word) and preset value"],
            ["Glitch / error screen", "B&W analog noise + code streaming line by line, preset word highlighted in yellow"],
            ["Final screen", "Always 'Ta-da! \"Magic\"!' regardless of preset + confetti"],
          ],
        },
        {
          title: "Timer / Stopwatch",
          rows: [
            ["While running", "Switch tabs freely"],
            ["Top banner", "Shows timer/stopwatch instead of steps while running"],
            ["Stop stopwatch", "Saves the number exactly as displayed as the hidden pedometer value"],
            ["Long-press settings", "Shows this guide"],
          ],
        },
      ];

  return (
    <div className="space-y-5">
      {sections.map((sec) => (
        <div key={sec.title}>
          <div className="text-sm font-bold text-pedo-accent mb-2">{sec.title}</div>
          {sec.diagram === "digit" && <DigitGrid lang={lang} />}
          {sec.diagram === "tap" && <TapDiagram lang={lang} />}
          <div className="bg-pedo-bg border border-pedo-border rounded-xl overflow-hidden">
            {sec.rows.map(([k, v], i) => (
              <div key={i} className={`flex gap-3 px-3 py-2 text-xs ${i > 0 ? "border-t border-pedo-border" : ""}`}>
                <div className="w-32 shrink-0 font-semibold text-pedo-fg">{k}</div>
                <div className="flex-1 text-pedo-muted leading-relaxed">{v}</div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
