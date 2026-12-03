import { Fragment, useCallback, useEffect, useState } from "react";
import { ChevronDown, ChevronRight, Loader2, Search, ShieldCheck } from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const formatDateTime = (iso) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString("vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
};

const ACTION_LABELS = {
  ADMIN_UPDATE_USER: { label: "Cập nhật tài khoản / RBAC", tone: "text-[#1F1A17]" },
  ADMIN_APPROVE_ORDER: { label: "Duyệt đơn VietQR", tone: "text-[#2F6F52]" },
  ADMIN_REJECT_ORDER: { label: "Từ chối đơn VietQR", tone: "text-rose-700" },
  ADMIN_UPDATE_AI_SETTINGS: { label: "Cấu hình AI & Kill-Switch", tone: "text-[#9F584A]" },
  ADMIN_HIDE_PHOTO: { label: "Ẩn ảnh vi phạm", tone: "text-amber-800" },
  ADMIN_DELETE_PHOTO: { label: "Xóa vĩnh viễn ảnh", tone: "text-rose-700" },
  ADMIN_DISMISS_REPORT: { label: "Bỏ qua báo cáo ảnh", tone: "text-[#6E645C]" },
  ADMIN_UPDATE_FEEDBACK: { label: "Cập nhật xử lý góp ý", tone: "text-[#2F6F52]" },
  USER_FEEDBACK: { label: "Người dùng gửi góp ý", tone: "text-[#5C534C]" },
  ADMIN_CREATE_TEMPLATE: { label: "Thêm mẫu thiệp cưới", tone: "text-[#2F6F52]" },
  ADMIN_UPDATE_TEMPLATE: { label: "Cập nhật mẫu thiệp cưới", tone: "text-[#1F1A17]" },
  ADMIN_DELETE_TEMPLATE: { label: "Xóa mẫu thiệp cưới", tone: "text-rose-700" },
  ADMIN_CREATE_BUDGET_TPL: { label: "Thêm mẫu ngân sách", tone: "text-[#2F6F52]" },
  ADMIN_UPDATE_BUDGET_TPL: { label: "Sửa mẫu ngân sách", tone: "text-[#1F1A17]" },
  ADMIN_DELETE_BUDGET_TPL: { label: "Xóa mẫu ngân sách", tone: "text-rose-700" },
  ADMIN_CREATE_TASK_TPL: { label: "Tạo bộ mẫu checklist", tone: "text-[#2F6F52]" },
  ADMIN_DELETE_TASK_TPL: { label: "Xóa bộ mẫu checklist", tone: "text-rose-700" },
  ADMIN_ADD_TASK_TPL_ITEM: { label: "Thêm việc vào checklist mẫu", tone: "text-[#2F6F52]" },
  ADMIN_DEL_TASK_TPL_ITEM: { label: "Xóa việc khỏi checklist mẫu", tone: "text-rose-700" },
  ADMIN_CREATE_SERVICE_CAT: { label: "Thêm danh mục dịch vụ", tone: "text-[#2F6F52]" },
  ADMIN_UPDATE_SERVICE_CAT: { label: "Cập nhật danh mục dịch vụ", tone: "text-[#1F1A17]" },
  ADMIN_DELETE_SERVICE_CAT: { label: "Xóa danh mục dịch vụ", tone: "text-rose-700" },
  ADMIN_UPSERT_SETTING: { label: "Cập nhật cấu hình hệ thống", tone: "text-[#9F584A]" },
  ADMIN_DELETE_SETTING: { label: "Xóa khóa cấu hình", tone: "text-rose-700" },
};

const RANGE_OPTIONS = [
  { id: "7d", label: "7 ngày" },
  { id: "30d", label: "30 ngày" },
  { id: "all", label: "Toàn thời gian" },
];

export default function AuditLogsTab() {
  const toast = useToast();
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [data, setData] = useState({
    filters: { actions: [], entityTypes: [] },
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listAuditLogs({
        search: search.trim(),
        action: actionFilter,
        entityType: entityFilter,
        range,
        page,
        limit: 15,
      });
      setData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải nhật ký hệ thống (Audit Logs).").message
      );
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter, entityFilter, range, page, toast]);

  useEffect(() => {
    const t = setTimeout(fetchLogs, 180);
    return () => clearTimeout(t);
  }, [fetchLogs]);

  const { filters, items, pagination } = data;

  return (
    <div className="space-y-6">
      {/* Security & PII Compliance Strip */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#F4F0EA] text-[#1F1A17] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[16px] font-semibold text-[#1F1A17]">
              Lưu vết thao tác nhạy cảm & tuân thủ bảo vệ dữ liệu (PII)
            </h2>
            <p className="text-[14px] text-[#6E645C] mt-0.5">
              Mọi thay đổi phân quyền RBAC, duyệt giao dịch VietQR, bật/tắt AI
              Kill-Switch và kiểm duyệt ảnh đều được ghi nhận kèm dữ liệu đối chiếu
              trước/sau.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[#F5F1EC] p-1 self-start sm:self-center shrink-0">
          {RANGE_OPTIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRange(r.id);
                setPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
                range === r.id
                  ? "bg-white text-[#1F1A17] shadow-2xs"
                  : "text-[#6E645C] hover:text-[#1F1A17]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Audit Logs Table */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm hành động, email người thực hiện..."
              className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            >
              <option value="all">Tất cả hành động</option>
              {(filters.actions || []).map((a) => (
                <option key={a.value} value={a.value}>
                  {ACTION_LABELS[a.value]?.label || a.value} ({a.count})
                </option>
              ))}
            </select>

            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            >
              <option value="all">Tất cả đối tượng</option>
              {(filters.entityTypes || []).map((e) => (
                <option key={e.value} value={e.value}>
                  {e.value} ({e.count})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                <th className="py-3.5 pl-6 pr-2 w-10" />
                <th className="py-3.5 px-4">Thời điểm</th>
                <th className="py-3.5 px-4">Người thực hiện</th>
                <th className="py-3.5 px-4">Hành động</th>
                <th className="py-3.5 px-4">Đối tượng tác động</th>
                <th className="py-3.5 px-6 text-right">Dữ liệu chi tiết</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Đang tải nhật ký hệ thống...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    Chưa có bản ghi Audit nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                items.map((log) => {
                  const isOpen = expandedId === log.id;
                  const meta = ACTION_LABELS[log.action] || {
                    label: log.action,
                    tone: "text-[#1F1A17]",
                  };
                  const hasDiff = Boolean(log.old_value || log.new_value);

                  return (
                    <Fragment key={log.id}>
                      <tr
                        onClick={() =>
                          hasDiff && setExpandedId(isOpen ? null : log.id)
                        }
                        className={`transition-colors ${
                          hasDiff
                            ? "hover:bg-[#FCFBF9] cursor-pointer"
                            : "hover:bg-[#FCFBF9]"
                        }`}
                      >
                        <td className="py-4 pl-6 pr-2 text-[#8C8178]">
                          {hasDiff &&
                            (isOpen ? (
                              <ChevronDown className="w-4 h-4 text-[#1F1A17]" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            ))}
                        </td>

                        <td className="py-4 px-4 font-mono-num text-[13px] text-[#5C534C] whitespace-nowrap">
                          {formatDateTime(log.created_at)}
                        </td>

                        <td className="py-4 px-4">
                          <div className="font-medium text-[#1F1A17]">
                            {log.actor?.full_name || "Hệ thống"}
                          </div>
                          <div className="text-[13px] text-[#6E645C]">
                            {log.actor?.email || "—"}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <div className={`font-medium ${meta.tone}`}>
                            {meta.label}
                          </div>
                          <div className="font-mono-num text-[12px] text-[#8C8178]">
                            {log.action}
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className="font-mono-num text-[13px] text-[#1F1A17]">
                            {log.entity_type}
                          </span>
                          {log.entity_id && (
                            <div className="font-mono-num text-[12px] text-[#8C8178]">
                              #{log.entity_id.slice(0, 8)}
                            </div>
                          )}
                        </td>

                        <td className="py-4 px-6 text-right">
                          {hasDiff ? (
                            <span className="text-[13px] font-medium text-[#9F584A]">
                              {isOpen ? "Ẩn chi tiết" : "Xem trước/sau"}
                            </span>
                          ) : (
                            <span className="text-[13px] text-[#8C8178]">—</span>
                          )}
                        </td>
                      </tr>

                      {isOpen && hasDiff && (
                        <tr className="bg-[#FAF8F5]">
                          <td colSpan={6} className="px-6 py-5 border-t border-[#EFEAE2]">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <div className="text-[13px] font-medium text-[#6E645C] mb-2">
                                  Giá trị trước thay đổi (old_value)
                                </div>
                                <pre className="p-4 rounded-xl bg-white border border-[#E7E1D8] font-mono-num text-[12px] text-[#4A423C] overflow-x-auto leading-relaxed">
                                  {log.old_value
                                    ? JSON.stringify(log.old_value, null, 2)
                                    : "Không có"}
                                </pre>
                              </div>
                              <div>
                                <div className="text-[13px] font-medium text-[#6E645C] mb-2">
                                  Giá trị sau thay đổi (new_value)
                                </div>
                                <pre className="p-4 rounded-xl bg-white border border-[#E7E1D8] font-mono-num text-[12px] text-[#1F1A17] overflow-x-auto leading-relaxed">
                                  {log.new_value
                                    ? JSON.stringify(log.new_value, null, 2)
                                    : "Không có"}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-[#EFEAE2] flex items-center justify-between text-[13px] text-[#6E645C]">
            <span>
              Trang {pagination.page} / {pagination.totalPages} ({pagination.total} bản ghi)
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
              >
                Trước
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
              >
                Sau
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

