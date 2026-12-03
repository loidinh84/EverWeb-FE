import { useEffect, useState } from "react";
import { Loader2, Plus, Trash2 } from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const TIER_LABELS = {
  free: "Miễn phí",
  pro: "Gói Pro",
  vip: "Gói VIP",
};

export default function InvitationTemplatesPanel() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [templates, setTemplates] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    preview_url: "",
    theme: "modern",
    font: "Cormorant Garamond",
    primaryColor: "#9F584A",
    tier: "free",
    is_active: true,
  });

  const reload = async () => {
    try {
      const rows = await adminApi.listInvitationTemplates();
      setTemplates(rows);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách mẫu thiệp cưới.").message
      );
    }
  };

  useEffect(() => {
    let active = true;
    adminApi
      .listInvitationTemplates()
      .then((rows) => {
        if (active) setTemplates(rows);
      })
      .catch((err) => {
        if (active) {
          toast.error(
            extractApiError(err, "Không thể tải danh sách mẫu thiệp cưới.").message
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

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setSaving(true);
    try {
      const res = await adminApi.createInvitationTemplate({
        name: form.name.trim(),
        preview_url: form.preview_url.trim(),
        is_active: form.is_active,
        layout_config: {
          theme: form.theme,
          font: form.font,
          primaryColor: form.primaryColor,
          tier: form.tier,
        },
      });
      toast.success(res.message || "Đã thêm mẫu thiệp mới.");
      setForm({
        name: "",
        preview_url: "",
        theme: "modern",
        font: "Cormorant Garamond",
        primaryColor: "#9F584A",
        tier: "free",
        is_active: true,
      });
      setShowForm(false);
      await reload();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tạo mẫu thiệp.").message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (tpl) => {
    setBusyId(tpl.id);
    try {
      const res = await adminApi.updateInvitationTemplate(tpl.id, {
        is_active: !tpl.is_active,
      });
      toast.success(res.message || "Đã cập nhật trạng thái mẫu thiệp.");
      await reload();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể cập nhật mẫu thiệp.").message);
    } finally {
      setBusyId(null);
    }
  };

  const handleTierChange = async (tpl, tier) => {
    setBusyId(tpl.id);
    try {
      await adminApi.updateInvitationTemplate(tpl.id, {
        layout_config: { tier },
      });
      toast.success("Đã cập nhật phân hạng gói cho mẫu thiệp.");
      await reload();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể cập nhật phân hạng.").message);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (tpl) => {
    setBusyId(tpl.id);
    try {
      const res = await adminApi.deleteInvitationTemplate(tpl.id);
      toast.success(res.message || "Đã xóa mẫu thiệp.");
      await reload();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xóa mẫu thiệp.").message);
    } finally {
      setBusyId(null);
    }
  };

  const activeCount = templates.filter((t) => t.is_active).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="text-[14px] text-[#6E645C]">
          Đang có <strong className="text-[#1F1A17]">{templates.length}</strong> mẫu
          thiệp cưới ({activeCount} đang phát hành)
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-[14px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] active:scale-[0.98] transition-all cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>{showForm ? "Đóng biểu mẫu" : "Thêm mẫu thiệp"}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-white rounded-2xl border border-[#E7E1D8] p-6 space-y-4"
        >
          <h3 className="text-[16px] font-semibold text-[#1F1A17]">
            Thêm mẫu thiệp cưới mới vào kho
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Tên mẫu thiệp
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="VD: N05 · Lụa Ngà Tối Giản"
                className="w-full h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Đường dẫn ảnh preview (tùy chọn)
              </label>
              <input
                type="text"
                value={form.preview_url}
                onChange={(e) =>
                  setForm((p) => ({ ...p, preview_url: e.target.value }))
                }
                placeholder="https://..."
                className="w-full h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Phân hạng gói
              </label>
              <select
                value={form.tier}
                onChange={(e) => setForm((p) => ({ ...p, tier: e.target.value }))}
                className="w-full h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              >
                <option value="free">Miễn phí (Free)</option>
                <option value="pro">Gói Pro</option>
                <option value="vip">Gói VIP</option>
              </select>
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Phong cách (theme)
              </label>
              <input
                type="text"
                value={form.theme}
                onChange={(e) => setForm((p) => ({ ...p, theme: e.target.value }))}
                placeholder="modern / classic / floral"
                className="w-full h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Phông chữ hiển thị
              </label>
              <input
                type="text"
                value={form.font}
                onChange={(e) => setForm((p) => ({ ...p, font: e.target.value }))}
                placeholder="Cormorant Garamond"
                className="w-full h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              />
            </div>

            <div>
              <label className="block text-[13px] font-medium text-[#5C534C] mb-1.5">
                Màu chủ đạo
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="color"
                  value={form.primaryColor}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, primaryColor: e.target.value }))
                  }
                  className="h-10 w-12 rounded-lg border border-[#E4DDD4] bg-white p-1 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.primaryColor}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, primaryColor: e.target.value }))
                  }
                  className="flex-1 h-10 px-3 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                />
              </div>
            </div>
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="h-9 px-4 rounded-lg text-[13px] font-medium border border-[#DED7CD] text-[#5C534C] hover:bg-[#FAF8F5] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Đang lưu..." : "Lưu mẫu thiệp"}
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="py-16 text-center text-[14px] text-[#6E645C] bg-white rounded-2xl border border-[#E7E1D8]">
          <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
          Đang tải kho mẫu thiệp cưới...
        </div>
      ) : templates.length === 0 ? (
        <div className="py-16 text-center text-[14px] text-[#6E645C] bg-white rounded-2xl border border-[#E7E1D8]">
          Chưa có mẫu thiệp cưới nào trong CSDL.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {templates.map((tpl) => {
            const cfg = tpl.layout_config || {};
            const accent = cfg.primaryColor || "#9F584A";
            const tier = cfg.tier || "free";
            const isBusy = busyId === tpl.id;

            return (
              <article
                key={tpl.id}
                className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden flex flex-col justify-between"
              >
                {/* Visual Swatch Header */}
                <div>
                  <div
                    className="h-36 px-6 py-5 flex flex-col justify-between relative overflow-hidden border-b border-[#EFEAE2]"
                    style={{ backgroundColor: `${accent}14` }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1F1A17]">
                        <span
                          className="w-3 h-3 rounded-full border border-black/10"
                          style={{ backgroundColor: accent }}
                        />
                        {cfg.theme || "classic"}
                      </span>

                      <span
                        className={`inline-flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-0.5 rounded-full ${
                          tpl.is_active
                            ? "bg-white text-[#2F6F52] border border-emerald-200"
                            : "bg-white text-[#7A6F66] border border-[#E4DDD4]"
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            tpl.is_active ? "bg-[#2F6F52]" : "bg-[#A69B91]"
                          }`}
                        />
                        {tpl.is_active ? "Đang phát hành" : "Đang ẩn"}
                      </span>
                    </div>

                    <div>
                      <div className="font-display text-2xl font-semibold text-[#1F1A17] truncate">
                        {tpl.name}
                      </div>
                      <div className="text-[13px] text-[#6E645C] mt-0.5 truncate">
                        Font: {cfg.font || "Mặc định"} ·{" "}
                        {TIER_LABELS[tier] || tier}
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-3 text-[13px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#6E645C]">Lượt sử dụng</span>
                      <span className="font-mono-num font-semibold text-[#1F1A17]">
                        {tpl.usageCount} thiệp cưới
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <span className="text-[#6E645C]">Phân hạng gói</span>
                      <select
                        disabled={isBusy}
                        value={tier}
                        onChange={(e) => handleTierChange(tpl, e.target.value)}
                        className="h-8 px-2.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                      >
                        <option value="free">Miễn phí</option>
                        <option value="pro">Gói Pro</option>
                        <option value="vip">Gói VIP</option>
                      </select>
                    </div>
                  </div>
                </div>

                {/* Actions Footer */}
                <div className="px-5 py-3.5 border-t border-[#EFEAE2] bg-[#FAF8F5] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleToggleActive(tpl)}
                    className={`h-8 px-3.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50 ${
                      tpl.is_active
                        ? "bg-white border border-[#DED7CD] text-[#5C534C] hover:text-[#1F1A17]"
                        : "bg-[#1F1A17] text-white hover:bg-[#352E2A]"
                    }`}
                  >
                    {tpl.is_active ? "Ẩn mẫu này" : "Phát hành lại"}
                  </button>

                  <button
                    type="button"
                    disabled={isBusy || tpl.usageCount > 0}
                    onClick={() => handleDelete(tpl)}
                    title={
                      tpl.usageCount > 0
                        ? "Không thể xóa mẫu đang có cặp đôi sử dụng"
                        : "Xóa mẫu thiệp"
                    }
                    className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[13px] text-rose-700 hover:bg-rose-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xóa</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

