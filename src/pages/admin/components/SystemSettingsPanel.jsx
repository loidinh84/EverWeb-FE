import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const SETTING_META = {
  maintenance_mode: {
    label: "Chế độ bảo trì toàn hệ thống",
    description: "Tạm hiển thị thông báo bảo trì cho người dùng truy cập.",
    isBoolean: true,
  },
  allow_guest_photo_upload: {
    label: "Cho phép khách mời tải ảnh lên Album",
    description: "Tắt nhanh tính năng tải ảnh công khai nếu cần kiểm soát dung lượng.",
    isBoolean: true,
  },
  ai_chatbot_enabled: {
    label: "Trợ lý AI toàn hệ thống (Kill-Switch)",
    description: "Bật hoặc ngắt khẩn cấp các endpoint Chatbot AI.",
    isBoolean: true,
  },
  ai_chatbot_model: {
    label: "Mô hình AI mặc định",
    description: "Tên model LLM mặc định hệ thống ưu tiên gọi.",
  },
  ai_monthly_budget_vnd: {
    label: "Trần ngân sách AI hàng tháng (VNĐ)",
    description: "Định mức cảnh báo chi phí sử dụng API LLM.",
  },
  llm_daily_token_limit: {
    label: "Giới hạn Token AI mỗi ngày",
    description: "Hạn mức token tối đa hàng ngày toàn nền tảng.",
  },
  max_guests_free_tier: {
    label: "Giới hạn khách mời gói Cơ Bản",
    description: "Số lượng khách tối đa cho tài khoản Free.",
  },
  max_photos_per_album: {
    label: "Giới hạn ảnh mỗi Album",
    description: "Số ảnh tối đa cho phép lưu trong 1 album cưới.",
  },
  default_currency: {
    label: "Đơn vị tiền tệ mặc định",
    description: "Mã tiền tệ hiển thị ở dự toán & quà mừng.",
  },
  support_hotline: {
    label: "Tổng đài hỗ trợ cặp đôi",
    description: "Số điện thoại hỗ trợ hiển thị trên nền tảng.",
  },
};

const PROTECTED_KEYS = new Set([
  "maintenance_mode",
  "ai_chatbot_enabled",
  "ai_monthly_budget_vnd",
]);

const formatDateTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export default function SystemSettingsPanel({ onSettingsChanged }) {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState([]);
  const [drafts, setDrafts] = useState({});
  const [busyKey, setBusyKey] = useState(null);
  const [newSetting, setNewSetting] = useState({ key: "", value: "" });

  const reload = async () => {
    const rows = await adminApi.listSystemSettings();
    setSettings(rows);
  };

  useEffect(() => {
    let active = true;
    adminApi
      .listSystemSettings()
      .then((rows) => {
        if (active) setSettings(rows);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            extractApiError(err, "Không thể tải bảng cấu hình hệ thống.").message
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

  const handleSave = async (key, value) => {
    setBusyKey(key);
    try {
      const res = await adminApi.upsertSystemSetting(key, value);
      toast.success(res.message);
      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      await reload();
      onSettingsChanged?.();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setBusyKey(null);
    }
  };

  const handleAddSetting = async (e) => {
    e.preventDefault();
    if (!newSetting.key.trim()) return;
    await handleSave(newSetting.key.trim(), newSetting.value);
    setNewSetting({ key: "", value: "" });
  };

  const handleDelete = async (key) => {
    setBusyKey(key);
    try {
      const res = await adminApi.deleteSystemSetting(key);
      toast.success(res.message);
      await reload();
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setBusyKey(null);
    }
  };

  const boolSettings = settings.filter(
    (s) => SETTING_META[s.key]?.isBoolean || s.value === "true" || s.value === "false"
  );
  const valueSettings = settings.filter((s) => !boolSettings.includes(s));

  if (loading) {
    return (
      <div className="py-16 text-center text-[14px] text-[#6E645C] bg-white rounded-2xl border border-[#E7E1D8]">
        <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
        Đang tải tham số cấu hình hệ thống...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Boolean Switches */}
      {boolSettings.length > 0 && (
        <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE2]">
            <h2 className="text-[18px] font-semibold text-[#1F1A17]">
              Công tắc vận hành nhanh
            </h2>
            <p className="text-[13px] text-[#6E645C] mt-0.5">
              Bật/tắt tức thời các trạng thái toàn cục trong bảng system_settings.
            </p>
          </div>
          <div className="divide-y divide-[#F1ECE5]">
            {boolSettings.map((s) => {
              const meta = SETTING_META[s.key] || {};
              const isOn = s.value === "true";
              const isBusy = busyKey === s.key;

              return (
                <div
                  key={s.key}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[#1F1A17]">
                      {meta.label || s.key}
                    </div>
                    <p className="text-[13px] text-[#6E645C] mt-0.5">
                      {meta.description || `Khóa: ${s.key}`} · Cập nhật{" "}
                      {formatDateTime(s.updated_at)}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleSave(s.key, isOn ? "false" : "true")}
                    className={`h-9 px-4 rounded-xl text-[13px] font-medium transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                      isOn
                        ? "bg-[#2F6F52] text-white hover:bg-[#255941]"
                        : "bg-[#F4F0EA] text-[#5C534C] border border-[#DED7CD] hover:text-[#1F1A17]"
                    }`}
                  >
                    {isBusy ? "Đang lưu..." : isOn ? "Đang bật (true)" : "Đang tắt (false)"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Key-Value Parameters Table + Add New Key */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1F1A17]">
              Tham số hệ thống ({valueSettings.length})
            </h2>
            <p className="text-[13px] text-[#6E645C] mt-0.5">
              Chỉnh trực tiếp giới hạn gói cước, cấu hình AI, tiền tệ hoặc thêm khóa mới.
            </p>
          </div>

          <form onSubmit={handleAddSetting} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              value={newSetting.key}
              onChange={(e) =>
                setNewSetting((p) => ({ ...p, key: e.target.value }))
              }
              placeholder="Tên khóa (vd: site_banner)"
              className="h-9 px-3 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <input
              type="text"
              required
              value={newSetting.value}
              onChange={(e) =>
                setNewSetting((p) => ({ ...p, value: e.target.value }))
              }
              placeholder="Giá trị..."
              className="h-9 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 h-9 px-3.5 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm khóa
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                <th className="py-3.5 px-6">Tham số / Khóa</th>
                <th className="py-3.5 px-4">Giá trị hiện tại</th>
                <th className="py-3.5 px-4">Cập nhật gần nhất</th>
                <th className="py-3.5 px-6 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
              {valueSettings.map((s) => {
                const meta = SETTING_META[s.key];
                const currentVal = drafts[s.key] !== undefined ? drafts[s.key] : s.value;
                const isDirty = drafts[s.key] !== undefined && drafts[s.key] !== s.value;
                const isBusy = busyKey === s.key;
                const isProtected = PROTECTED_KEYS.has(s.key);

                return (
                  <tr key={s.key} className="hover:bg-[#FCFBF9]">
                    <td className="py-4 px-6">
                      <div className="font-medium text-[#1F1A17]">
                        {meta?.label || s.key}
                      </div>
                      <div className="font-mono-num text-[12px] text-[#8C8178]">
                        {s.key}
                      </div>
                    </td>

                    <td className="py-4 px-4">
                      <input
                        type="text"
                        value={currentVal}
                        onChange={(e) =>
                          setDrafts((p) => ({ ...p, [s.key]: e.target.value }))
                        }
                        className="w-full max-w-xs h-9 px-3 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                      />
                    </td>

                    <td className="py-4 px-4 text-[13px] text-[#6E645C]">
                      <div>{formatDateTime(s.updated_at)}</div>
                      <div className="text-[12px] text-[#8C8178]">
                        {s.updatedBy?.full_name || "Admin"}
                      </div>
                    </td>

                    <td className="py-4 px-6 text-right">
                      <div className="inline-flex items-center gap-2">
                        {isDirty && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleSave(s.key, currentVal)}
                            className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer"
                          >
                            <Save className="w-3.5 h-3.5" /> Lưu
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={isBusy || isProtected}
                          onClick={() => handleDelete(s.key)}
                          title={
                            isProtected
                              ? "Khóa hệ thống cốt lõi không thể xóa"
                              : "Xóa khóa cấu hình"
                          }
                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

