import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Power,
  XCircle,
} from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";
import AiTrainingPanel from "../AiTrainingPanel";

const formatVnd = (amount) =>
  new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0)) + " đ";

const formatDateTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export default function AiOpsTab({ onAiSettingsChanged }) {
  const toast = useToast();
  const [subTab, setSubTab] = useState("monitor"); // monitor | training
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [budgetInput, setBudgetInput] = useState("600000");
  const [savingBudget, setSavingBudget] = useState(false);

  const fetchAiOps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAiOps();
      setData(res);
      if (res?.budget?.monthlyBudgetVnd !== undefined) {
        setBudgetInput(String(res.budget.monthlyBudgetVnd));
      }
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải dữ liệu vận hành AI.").message
      );
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    adminApi
      .getAiOps()
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res?.budget?.monthlyBudgetVnd !== undefined) {
          setBudgetInput(String(res.budget.monthlyBudgetVnd));
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(
            extractApiError(err, "Không thể tải dữ liệu vận hành AI.").message
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast]);

  const handleToggleKillSwitch = async () => {
    if (!data) return;
    const nextEnabled = !data.killSwitch.enabled;
    setToggling(true);
    try {
      const res = await adminApi.updateAiSettings({ enabled: nextEnabled });
      toast.success(res.message);
      await fetchAiOps();
      onAiSettingsChanged?.();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể thay đổi trạng thái AI.").message
      );
    } finally {
      setToggling(false);
    }
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    setSavingBudget(true);
    try {
      const res = await adminApi.updateAiSettings({
        monthlyBudgetVnd: Number(budgetInput),
      });
      toast.success(res.message || "Đã cập nhật trần ngân sách AI.");
      await fetchAiOps();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật ngân sách.").message
      );
    } finally {
      setSavingBudget(false);
    }
  };

  const enabled = data?.killSwitch?.enabled ?? true;
  const budget = data?.budget || {
    monthlyBudgetVnd: 600000,
    estimatedCostVnd: 0,
    totalCostUsd: 0,
    budgetPercent: 0,
  };
  const totals = data?.totals || {};

  return (
    <div className="space-y-6">
      {/* Clean Underline Sub-Navigation */}
      <div className="border-b border-[#E7E1D8] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab("monitor")}
          className={`relative pb-3.5 text-[14px] font-medium transition-colors cursor-pointer ${
            subTab === "monitor"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          Giám sát token, ngân sách & Kill-Switch
          {subTab === "monitor" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab("training")}
          className={`relative pb-3.5 text-[14px] font-medium transition-colors cursor-pointer ${
            subTab === "training"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          Huấn luyện Prompt & kho tri thức RAG
          {subTab === "training" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>
      </div>

      {subTab === "training" ? (
        <AiTrainingPanel />
      ) : loading && !data ? (
        <div className="py-16 text-center text-[14px] text-[#6E645C] bg-white rounded-2xl border border-[#E7E1D8]">
          <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
          Đang tải thống kê vận hành AI...
        </div>
      ) : (
        <div className="space-y-6">
          {/* High-Contrast Dark Control Deck — Kill-Switch & LLM Budget */}
          <section className="rounded-2xl bg-[#1A1715] text-[#FAF8F5] overflow-hidden border border-[#2C2723]">
            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
              {/* Left 7 cols: AI Kill-Switch */}
              <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="inline-flex items-center gap-2 text-[13px] text-[#BFB6AC]">
                    <span
                      className={`w-2.5 h-2.5 rounded-full ${
                        enabled ? "bg-emerald-400" : "bg-rose-500"
                      }`}
                    />
                    <span>Công tắc khẩn cấp toàn hệ thống</span>
                  </div>

                  <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                    {enabled
                      ? "Trợ lý AI đang hoạt động bình thường"
                      : "Trợ lý AI đang bị tạm khóa (Kill-Switch)"}
                  </h2>

                  <p className="mt-2 text-[14px] text-[#B5ABA0] leading-relaxed max-w-xl">
                    Ngắt ngay lập tức hai tuyến{" "}
                    <code className="font-mono-num text-[13px] text-[#E6DDD3]">
                      /api/ai/chat
                    </code>{" "}
                    và{" "}
                    <code className="font-mono-num text-[13px] text-[#E6DDD3]">
                      /api/ai/session-chat
                    </code>{" "}
                    khi chạm giới hạn tốc độ Groq TPM hoặc cần bảo vệ ngân sách API.
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
                  <span className="text-[13px] text-[#9E948A]">
                    {data?.killSwitch?.updatedAt
                      ? `Cập nhật gần nhất: ${formatDateTime(data.killSwitch.updatedAt)}`
                      : "Trạng thái mặc định đang bật"}
                  </span>

                  <button
                    type="button"
                    disabled={toggling}
                    onClick={handleToggleKillSwitch}
                    className={`inline-flex items-center gap-2 h-10 px-5 rounded-xl text-[14px] font-medium transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                      enabled
                        ? "bg-rose-600 text-white hover:bg-rose-500"
                        : "bg-emerald-600 text-white hover:bg-emerald-500"
                    }`}
                  >
                    <Power className="w-4 h-4" />
                    <span>
                      {toggling
                        ? "Đang áp dụng..."
                        : enabled
                        ? "Tắt AI khẩn cấp"
                        : "Mở lại trợ lý AI"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Right 5 cols: LLM Monthly Budget Gauge */}
              <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
                <div>
                  <div className="flex items-center justify-between text-[13px] text-[#BFB6AC]">
                    <span>Định mức chi phí LLM hàng tháng</span>
                    <span className="font-mono-num text-white font-semibold">
                      {budget.budgetPercent}%
                    </span>
                  </div>

                  <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                    <span className="font-mono-num text-3xl font-semibold text-white">
                      {formatVnd(budget.estimatedCostVnd)}
                    </span>
                    <span className="text-[13px] text-[#9E948A]">
                      / {formatVnd(budget.monthlyBudgetVnd)}
                    </span>
                  </div>

                  <div className="mt-1 font-mono-num text-[13px] text-[#9E948A]">
                    Tương đương ${budget.totalCostUsd.toFixed(4)} USD
                  </div>

                  <div className="mt-4 w-full h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      style={{ width: `${Math.max(3, budget.budgetPercent)}%` }}
                      className={`h-full rounded-full transition-all duration-500 ${
                        budget.budgetPercent >= 85
                          ? "bg-rose-500"
                          : budget.budgetPercent >= 60
                          ? "bg-amber-400"
                          : "bg-emerald-400"
                      }`}
                    />
                  </div>
                </div>

                <form
                  onSubmit={handleSaveBudget}
                  className="pt-4 border-t border-white/10 flex items-center gap-2.5"
                >
                  <label
                    htmlFor="ai-budget-input"
                    className="text-[13px] text-[#BFB6AC] shrink-0"
                  >
                    Trần tháng:
                  </label>
                  <input
                    id="ai-budget-input"
                    type="number"
                    min="0"
                    step="50000"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    className="flex-1 min-w-0 h-9 px-3 text-[13px] font-mono-num bg-white/10 border border-white/15 rounded-lg text-white focus:outline-none focus:border-white/40"
                  />
                  <button
                    type="submit"
                    disabled={savingBudget}
                    className="h-9 px-4 rounded-lg text-[13px] font-medium bg-white text-[#1A1715] hover:bg-[#EFEAE2] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                  >
                    Lưu
                  </button>
                </form>
              </div>
            </div>
          </section>

          {budget.budgetPercent >= 85 && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 flex items-center gap-3 text-[14px] text-amber-950">
              <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
              <span>
                Chi phí LLM đã đạt {budget.budgetPercent}% ngân sách tháng. Nên bật
                công tắc Kill-Switch nếu lượng truy cập tiếp tục tăng đột biến.
              </span>
            </div>
          )}

          {/* Unified 4-Column AI Telemetry Band */}
          <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFEAE2]">
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Phiên trò chuyện
                </div>
                <div className="mt-2 font-mono-num text-[26px] font-semibold text-[#1F1A17]">
                  {(totals.sessions ?? 0).toLocaleString("vi-VN")}
                </div>
                <div className="mt-1 text-[13px] text-[#8C8178]">
                  {totals.prompts ?? 0} phiên bản prompt
                </div>
              </div>

              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Lượt gọi mô hình
                </div>
                <div className="mt-2 font-mono-num text-[26px] font-semibold text-[#1F1A17]">
                  {(totals.calls ?? 0).toLocaleString("vi-VN")}
                </div>
                <div className="mt-1 text-[13px] text-[#8C8178]">
                  {(data?.byModel || []).length} model ghi nhận
                </div>
              </div>

              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Tổng số tokens
                </div>
                <div className="mt-2 font-mono-num text-[26px] font-semibold text-[#1F1A17]">
                  {(totals.totalTokens ?? 0).toLocaleString("vi-VN")}
                </div>
                <div className="mt-1 text-[13px] text-[#8C8178]">
                  In {(totals.inputTokens ?? 0).toLocaleString("vi-VN")} · Out{" "}
                  {(totals.outputTokens ?? 0).toLocaleString("vi-VN")}
                </div>
              </div>

              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Thực thi Tool Calling
                </div>
                <div className="mt-2 font-mono-num text-[26px] font-semibold text-[#1F1A17]">
                  {totals.toolSuccess ?? 0}
                  <span className="text-[15px] font-normal text-rose-700 ml-2">
                    / {totals.toolErrors ?? 0} lỗi
                  </span>
                </div>
                <div className="mt-1 text-[13px] text-[#8C8178]">
                  Gọi hàm tự động trên DB
                </div>
              </div>
            </div>
          </section>

          {/* Bottom 2 Tables: Model Breakdown + Tool Calling Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-7">
              <h3 className="text-[18px] font-semibold text-[#1F1A17] pb-4 border-b border-[#EFEAE2]">
                Phân bổ theo model LLM
              </h3>

              {(data?.byModel || []).length === 0 ? (
                <p className="py-10 text-center text-[14px] text-[#7A6F66]">
                  Chưa có dữ liệu ghi nhận trong bảng llm_usage_logs.
                </p>
              ) : (
                <div className="overflow-x-auto mt-2">
                  <table className="w-full text-left text-[14px]">
                    <thead>
                      <tr className="border-b border-[#EFEAE2] text-[13px] text-[#6E645C]">
                        <th className="py-3 font-medium">Model</th>
                        <th className="py-3 font-medium text-right">Calls</th>
                        <th className="py-3 font-medium text-right">Tokens</th>
                        <th className="py-3 font-medium text-right">Chi phí</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4EFE9]">
                      {data.byModel.map((m) => (
                        <tr key={m.model}>
                          <td className="py-3.5 font-mono-num text-[13px] font-medium text-[#1F1A17]">
                            {m.model}
                          </td>
                          <td className="py-3.5 font-mono-num text-right">
                            {m.calls}
                          </td>
                          <td className="py-3.5 font-mono-num text-right text-[#6E645C]">
                            {(m.inputTokens + m.outputTokens).toLocaleString("vi-VN")}
                          </td>
                          <td className="py-3.5 font-mono-num text-right font-semibold text-[#1F1A17]">
                            ${m.costUsd.toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-7">
              <h3 className="text-[18px] font-semibold text-[#1F1A17] pb-4 border-b border-[#EFEAE2]">
                Nhật ký gọi Tool gần nhất
              </h3>

              {(data?.recentTools || []).length === 0 ? (
                <p className="py-10 text-center text-[14px] text-[#7A6F66]">
                  Chưa có lệnh Tool Calling nào được thực thi.
                </p>
              ) : (
                <div className="divide-y divide-[#F1ECE5] max-h-80 overflow-y-auto pr-1">
                  {data.recentTools.map((t) => (
                    <div
                      key={t.id}
                      className="py-3.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-[13px] font-semibold text-[#1F1A17]">
                            {t.tool_name}
                          </span>
                          <span className="text-[12px] px-2 py-0.5 rounded bg-[#F5F1EC] text-[#5C534C]">
                            {t.mode}
                          </span>
                          {t.confirmed_by_user && (
                            <span className="text-[12px] text-[#2F6F52] font-medium">
                              Đã xác nhận
                            </span>
                          )}
                        </div>
                        <p className="text-[13px] text-[#7A6F66] truncate mt-0.5">
                          {t.weddingTitle}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center gap-2">
                        {t.status === "success" ? (
                          <CheckCircle2 className="w-4 h-4 text-[#2F6F52]" />
                        ) : (
                          <XCircle className="w-4 h-4 text-rose-600" />
                        )}
                        <span className="font-mono-num text-[13px] text-[#8C8178]">
                          {formatDateTime(t.created_at)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
