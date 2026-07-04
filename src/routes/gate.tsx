import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Footprints, Loader2 } from "lucide-react";
import { useServerFn } from "@tanstack/react-start";
import { verifyActivationCode, adminLogin } from "@/lib/gate.functions";
import { isActivated, setActivated, setAdminPhone, getDeviceId } from "@/lib/gate-client";

export const Route = createFileRoute("/gate")({
  head: () => ({ meta: [{ title: "StepWalk 활성화" }, { name: "description", content: "활성화 코드를 입력하세요." }] }),
  component: GatePage,
});

function GatePage() {
  const navigate = useNavigate();
  const verify = useServerFn(verifyActivationCode);
  const login = useServerFn(adminLogin);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdmin, setShowAdmin] = useState(false);
  const [adminInput, setAdminInput] = useState("");

  useEffect(() => {
    if (isActivated()) navigate({ to: "/", replace: true });
  }, [navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const raw = code.trim();
    if (!raw) return;
    setBusy(true);
    try {
      // Admin phone shortcut in same field
      const digits = raw.replace(/[^0-9]/g, "");
      if (digits.length >= 10) {
        const r = await login({ data: { phone: digits } });
        if (r.ok) {
          setAdminPhone(digits);
          navigate({ to: "/admin" });
          return;
        }
      }
      const r = await verify({ data: { code: raw, deviceId: getDeviceId() } });
      if (r.ok) {
        setActivated(true);
        window.location.href = "https://step-walks-cret.lovable.app/";
        return;
      } else {
        setError(

          r.reason === "not_found" ? "코드를 찾을 수 없어요." :
          r.reason === "inactive" ? "비활성화된 코드입니다." :
          r.reason === "already_used" ? "이미 다른 기기에서 사용된 코드입니다." :
          r.reason === "no_device_id" ? "기기 정보를 읽을 수 없어요." :
          "코드를 입력해주세요."
        );
      }
    } catch {
      setError("네트워크 오류가 발생했어요.");
    } finally {
      setBusy(false);
    }
  };

  const adminEnter = async () => {
    setBusy(true); setError(null);
    try {
      const r = await login({ data: { phone: adminInput.trim() } });
      if (r.ok) {
        setAdminPhone(adminInput.replace(/[^0-9]/g, ""));
        navigate({ to: "/admin" });
      } else setError("관리자 번호가 아닙니다.");
    } catch {
      setError("네트워크 오류가 발생했어요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-pedo-bg text-pedo-fg flex items-center justify-center px-6" style={{ WebkitTapHighlightColor: "transparent" }}>
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center mb-8">
          <div className="size-14 rounded-2xl bg-pedo-accent flex items-center justify-center mb-3">
            <Footprints className="size-7 text-white" />
          </div>
          <div className="text-xl font-extrabold text-pedo-accent">StepWalk</div>
          <div className="text-xs text-pedo-muted mt-1">활성화 코드를 입력해주세요</div>
        </div>

        <form onSubmit={submit} className="bg-pedo-card border border-pedo-border rounded-2xl p-5 space-y-3">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="예: ABCD1234"
            autoComplete="off"
            autoCapitalize="characters"
            className="w-full bg-pedo-bg border border-pedo-border rounded-xl px-4 py-3 text-center text-lg font-bold tracking-widest tabular-nums"
            style={{ touchAction: "manipulation" }}
          />
          {error && <div className="text-xs text-red-500 text-center">{error}</div>}
          <button type="submit" disabled={busy}
            className="w-full bg-pedo-accent text-white font-bold py-3 rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] disabled:opacity-60"
            style={{ touchAction: "manipulation" }}>
            {busy && <Loader2 className="size-4 animate-spin" />}
            활성화
          </button>
        </form>

        <div className="mt-6 text-center">
          <button onClick={() => setShowAdmin((v) => !v)} className="text-xs text-pedo-muted underline underline-offset-2">
            관리자
          </button>
        </div>

        {showAdmin && (
          <div className="mt-3 bg-pedo-card border border-pedo-border rounded-2xl p-4 space-y-2">
            <div className="text-xs text-pedo-muted">관리자 번호</div>
            <input
              type="tel"
              inputMode="numeric"
              value={adminInput}
              onChange={(e) => setAdminInput(e.target.value)}
              placeholder="010-XXXX-XXXX"
              className="w-full bg-pedo-bg border border-pedo-border rounded-lg px-3 py-2 text-sm"
              style={{ touchAction: "manipulation" }}
            />
            <button onClick={adminEnter} disabled={busy}
              className="w-full bg-pedo-fg text-pedo-bg font-bold py-2 rounded-lg text-sm active:scale-[0.98] disabled:opacity-60">
              입장
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
