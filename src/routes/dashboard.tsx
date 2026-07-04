import { createFileRoute, useNavigate, Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { getAdminPhone, setAdminPhone } from "@/lib/gate-client";

export const Route = createFileRoute("/dashboard")({
  head: () => ({ meta: [{ title: "관리자 대시보드 - StepWalk" }] }),
  component: DashboardLayout,
});

function DashboardLayout() {
  const navigate = useNavigate();
  const phone = getAdminPhone();

  useEffect(() => {
    if (!phone) {
      navigate({ to: "/dashboard/login", replace: true });
    }
  }, [phone, navigate]);

  if (!phone) return null;

  const handleLogout = () => {
    setAdminPhone("");
    navigate({ to: "/dashboard/login", replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
      {/* 네비게이션 바 */}
      <nav className="bg-slate-950 border-b border-slate-700 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">S</span>
              </div>
              <h1 className="text-white text-2xl font-bold">StepWalk Admin</h1>
            </div>
            <button
              onClick={handleLogout}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors font-medium"
            >
              로그아웃
            </button>
          </div>
        </div>
      </nav>

      {/* 메인 컨텐츠 */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        <Outlet />
      </div>
    </div>
  );
}
