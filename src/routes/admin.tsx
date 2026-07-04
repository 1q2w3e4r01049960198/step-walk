import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Copy, Trash2, Power, Loader2, RefreshCw } from "lucide-react";
import { adminListCodes, adminCreateCode, adminToggleCode, adminDeleteCode } from "@/lib/gate.functions";
import { getAdminPhone, setAdminPhone } from "@/lib/gate-client";

export const Route = createFileRoute("/admin")({
  head: () => ({ meta: [{ title: "관리자 - StepWalk" }] }),
  component: AdminPage,
});

type CodeRow = {
  id: string;
  code: string;
  active: boolean;
  used_by_device_id: string | null;
  created_at: string;
};

function AdminPage() {
  const navigate = useNavigate();
  const list = useServerFn(adminListCodes);
  const create = useServerFn(adminCreateCode);
  const toggle = useServerFn(adminToggleCode);
  const del = useServerFn(adminDeleteCode);

  const [rows, setRows] = useState<CodeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  
  const phone = getAdminPhone();

  useEffect(() => {
    if (!phone) {
      navigate({ to: "/gate", replace: true });
      return;
    }
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      console.log("[AdminPage] Refreshing codes");
      const r = await list({ data: { phone } });
      console.log("[AdminPage] Codes loaded:", r);
      setRows(r as CodeRow[]);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "코드를 불러올 수 없습니다.";
      console.error("[AdminPage] Error:", err);
      setError(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const onCreate = async () => {
    setCreating(true);
    setError(null);
    try {
      console.log("[AdminPage] Creating new code");
      await create({ data: { phone } });
      await refresh();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "코드 생성에 실패했습니다.";
      console.error("[AdminPage] Create error:", err);
      setError(errorMsg);
    } finally {
      setCreating(false);
    }
  };

  const onToggle = async (r: CodeRow) => {
    setError(null);
    try {
      await toggle({ data: { phone, id: r.id, active: !r.active } });
      await refresh();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "상태 변경에 실패했습니다.";
      setError(errorMsg);
    }
  };

  const onDelete = async (r: CodeRow) => {
    if (!confirm(`"${r.code}" 코드를 삭제하시겠습니까?`)) return;
    setError(null);
    try {
      await del({ data: { phone, id: r.id } });
      await refresh();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : "삭제에 실패했습니다.";
      setError(errorMsg);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const logout = () => {
    setAdminPhone("");
    navigate({ to: "/gate", replace: true });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* 헤더 */}
      <div className="bg-slate-950 border-b border-slate-700 sticky top-0 z-50 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-600 rounded-lg flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">S</span>
              </div>
              <div>
                <h1 className="text-white text-2xl font-bold">StepWalk</h1>
                <p className="text-slate-400 text-sm">관리자 페이지</p>
              </div>
            </div>
            <button
              onClick={logout}
              className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-lg transition-all duration-200 font-semibold shadow-lg hover:shadow-red-600/50"
            >
              로그아웃
            </button>
          </div>
        </div>
      </div>

      {/* 메인 컨텐츠 */}
      <div className="max-w-7xl mx-auto px-6 py-8">
        {/* 에러 메시지 */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/20 border border-red-500/50 text-red-300 rounded-lg flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)} className="text-red-300 hover:text-red-200">✕</button>
          </div>
        )}

        {/* 코드 생성 섹션 */}
        <div className="bg-gradient-to-br from-slate-800 to-slate-700 border border-slate-600 rounded-xl p-8 mb-8 shadow-xl">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-2xl font-bold text-white mb-1">새 코드 생성</h2>
              <p className="text-slate-400">버튼을 클릭하여 랜덤 코드를 생성하세요</p>
            </div>
            <button
              onClick={refresh}
              disabled={loading}
              className="p-3 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-lg transition-colors disabled:opacity-50"
              title="새로고침"
            >
              <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          
          <button
            onClick={onCreate}
            disabled={creating || loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold py-3 px-6 rounded-lg flex items-center justify-center gap-2 transition-all duration-200 shadow-lg hover:shadow-purple-600/50"
          >
            {creating ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                생성 중...
              </>
            ) : (
              <>
                <Plus className="w-5 h-5" />
                코드 생성하기
              </>
            )}
          </button>
        </div>

        {/* 통계 */}
        {!loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            <div className="bg-gradient-to-br from-blue-900/40 to-blue-800/20 border border-blue-500/30 rounded-lg p-4">
              <p className="text-slate-400 text-sm font-medium mb-1">전체 코드</p>
              <p className="text-3xl font-bold text-blue-400">{rows.length}</p>
            </div>
            <div className="bg-gradient-to-br from-green-900/40 to-green-800/20 border border-green-500/30 rounded-lg p-4">
              <p className="text-slate-400 text-sm font-medium mb-1">사용된 코드</p>
              <p className="text-3xl font-bold text-green-400">{rows.filter(r => r.used_by_device_id).length}</p>
            </div>
            <div className="bg-gradient-to-br from-yellow-900/40 to-yellow-800/20 border border-yellow-500/30 rounded-lg p-4">
              <p className="text-slate-400 text-sm font-medium mb-1">미사용 코드</p>
              <p className="text-3xl font-bold text-yellow-400">{rows.filter(r => !r.used_by_device_id).length}</p>
            </div>
          </div>
        )}

        {/* 코드 목록 */}
        <div className="bg-slate-800 border border-slate-600 rounded-xl overflow-hidden shadow-xl">
          <div className="bg-slate-850 border-b border-slate-600 px-6 py-4">
            <h3 className="text-xl font-bold text-white">발급된 코드</h3>
          </div>

          {loading ? (
            <div className="p-12 text-center">
              <Loader2 className="w-8 h-8 animate-spin text-slate-400 mx-auto mb-3" />
              <p className="text-slate-400">코드를 불러오는 중...</p>
            </div>
          ) : rows.length === 0 ? (
            <div className="p-12 text-center">
              <p className="text-slate-400 mb-3">아직 생성된 코드가 없습니다</p>
              <p className="text-slate-500 text-sm">위의 "코드 생성하기" 버튼을 클릭하세요</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-700">
              {rows.map((row) => (
                <div
                  key={row.id}
                  className="px-6 py-4 hover:bg-slate-700/50 transition-colors"
                >
                  <div className="flex items-center justify-between gap-4">
                    {/* 코드 정보 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-2">
                        <code className="text-2xl font-bold text-white tracking-widest bg-slate-900 px-4 py-2 rounded">
                          {row.code}
                        </code>
                        <button
                          onClick={() => copyCode(row.code)}
                          className="p-2 hover:bg-slate-600 rounded-lg transition-colors group"
                          title="복사하기"
                        >
                          <Copy className={`w-4 h-4 ${copied === row.code ? 'text-green-400' : 'text-slate-400 group-hover:text-slate-200'}`} />
                        </button>
                      </div>
                      
                      {/* 상태 표시 */}
                      <div className="flex items-center gap-3 text-sm flex-wrap">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${row.used_by_device_id ? 'bg-green-900/40 text-green-300 border border-green-500/30' : 'bg-slate-700 text-slate-300 border border-slate-600'}`}>
                          <span className={`w-2 h-2 rounded-full ${row.used_by_device_id ? 'bg-green-400' : 'bg-slate-500'}`}></span>
                          {row.used_by_device_id ? '사용됨' : '미사용'}
                        </span>
                        
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full ${row.active ? 'bg-blue-900/40 text-blue-300 border border-blue-500/30' : 'bg-red-900/40 text-red-300 border border-red-500/30'}`}>
                          <span className={`w-2 h-2 rounded-full ${row.active ? 'bg-blue-400' : 'bg-red-400'}`}></span>
                          {row.active ? '활성' : '비활성'}
                        </span>
                        
                        <span className="text-slate-400">
                          {new Date(row.created_at).toLocaleDateString('ko-KR', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>

                    {/* 버튼 */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => onToggle(row)}
                        className={`p-2.5 rounded-lg transition-all duration-200 ${
                          row.active
                            ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-lg hover:shadow-blue-600/50'
                            : 'bg-slate-700 hover:bg-slate-600 text-slate-300'
                        }`}
                        title={row.active ? '비활성화' : '활성화'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => onDelete(row)}
                        className="p-2.5 bg-red-900/30 hover:bg-red-900/60 text-red-400 hover:text-red-300 rounded-lg transition-all duration-200"
                        title="삭제"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
