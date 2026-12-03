import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Loader2, Search } from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const formatVnd = (amount) =>
  new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0)) + " đ";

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

const STATUS_TABS = [
  { id: "all", label: "Tất cả" },
  { id: "pending", label: "Chờ duyệt" },
  { id: "paid", label: "Đã duyệt" },
  { id: "rejected", label: "Từ chối" },
];

const STATUS_DISPLAY = {
  pending: { label: "Chờ duyệt", dot: "bg-amber-500", text: "text-amber-800" },
  paid: { label: "Đã duyệt", dot: "bg-[#2F6F52]", text: "text-[#2F6F52]" },
  rejected: { label: "Từ chối", dot: "bg-rose-500", text: "text-rose-700" },
};

export default function OrdersTab({ onOrderChanged }) {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({
    summary: { all: 0, pending: 0, paid: 0, rejected: 0, totalRevenue: 0 },
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });
  const [processingId, setProcessingId] = useState(null);
  const [copiedCode, setCopiedCode] = useState("");

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listOrders({
        status: statusFilter,
        search: search.trim(),
        page,
        limit: 10,
      });
      setData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách đơn VietQR.").message
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page, toast]);

  useEffect(() => {
    const timer = setTimeout(fetchOrders, 200);
    return () => clearTimeout(timer);
  }, [fetchOrders]);

  const handleApprove = async (order) => {
    setProcessingId(order.id);
    try {
      const res = await adminApi.approveOrder(order.id);
      toast.success(res.message || "Đã duyệt đơn và kích hoạt gói cước.");
      await fetchOrders();
      onOrderChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể duyệt đơn hàng.").message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (order) => {
    setProcessingId(order.id);
    try {
      const res = await adminApi.rejectOrder(
        order.id,
        "Không khớp giao dịch VietQR"
      );
      toast.success(res.message || "Đã từ chối đơn hàng.");
      await fetchOrders();
      onOrderChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể từ chối đơn hàng.").message);
    } finally {
      setProcessingId(null);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard?.writeText(text);
    setCopiedCode(text);
    setTimeout(() => setCopiedCode(""), 1800);
  };

  const { summary, items, pagination } = data;

  return (
    <div className="space-y-6">
      {/* Unified 4-Column Financial Summary Band */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFEAE2]">
          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              Đơn chờ đối soát
            </div>
            <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#9F584A]">
              {summary.pending || 0}
            </div>
          </div>
          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              Đã duyệt thanh toán
            </div>
            <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#2F6F52]">
              {summary.paid || 0}
            </div>
          </div>
          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              Đã từ chối
            </div>
            <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#6E645C]">
              {summary.rejected || 0}
            </div>
          </div>
          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              Tổng doanh thu thực thu
            </div>
            <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#1F1A17]">
              {formatVnd(summary.totalRevenue || 0)}
            </div>
          </div>
        </div>
      </section>

      {/* Main Orders Table Frame */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        {/* Underline Tabs + Search Toolbar */}
        <div className="px-6 pt-4 border-b border-[#EFEAE2] flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-6 overflow-x-auto">
            {STATUS_TABS.map((t) => {
              const active = statusFilter === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(t.id);
                    setPage(1);
                  }}
                  className={`relative pb-4 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? "text-[#1F1A17]"
                      : "text-[#6E645C] hover:text-[#1F1A17]"
                  }`}
                >
                  <span>{t.label}</span>
                  <span className="ml-1.5 font-mono-num text-[13px] text-[#8C8178]">
                    {summary[t.id] ?? 0}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-80 pb-3 md:pb-3.5">
            <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã đơn, nội dung CK, email..."
              className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                <th className="py-3.5 px-6">Mã đơn & nội dung chuyển khoản</th>
                <th className="py-3.5 px-4">Khách hàng</th>
                <th className="py-3.5 px-4">Gói nâng cấp</th>
                <th className="py-3.5 px-4 text-right">Số tiền</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-6 text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Đang tải danh sách đơn VietQR...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    Không tìm thấy đơn hàng nào khớp bộ lọc hiện tại.
                  </td>
                </tr>
              ) : (
                items.map((order) => {
                  const isPending = order.status === "pending";
                  const isBusy = processingId === order.id;
                  const st =
                    STATUS_DISPLAY[order.status] || STATUS_DISPLAY.pending;

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-[#FCFBF9] transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="font-mono-num text-[14px] font-semibold text-[#1F1A17]">
                          {order.order_code}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopy(order.transfer_note)}
                          className="mt-1 inline-flex items-center gap-1.5 font-mono-num text-[13px] text-[#6E645C] hover:text-[#1F1A17] cursor-pointer"
                          title="Sao chép nội dung chuyển khoản"
                        >
                          <span>{order.transfer_note}</span>
                          {copiedCode === order.transfer_note ? (
                            <Check className="w-3.5 h-3.5 text-[#2F6F52]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-50" />
                          )}
                        </button>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-medium text-[#1F1A17]">
                          {order.user?.full_name || "—"}
                        </div>
                        <div className="text-[13px] text-[#6E645C]">
                          {order.user?.email}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="font-medium text-[#1F1A17]">
                          {order.plan_name}
                        </div>
                        <div className="text-[13px] text-[#6E645C]">
                          {order.cycle_label}
                          {order.promo_code ? ` · ${order.promo_code}` : ""}
                        </div>
                      </td>

                      <td className="py-4 px-4 text-right">
                        <div className="font-mono-num font-semibold text-[#1F1A17]">
                          {formatVnd(order.final_amount)}
                        </div>
                        <div className="text-[13px] text-[#8C8178]">
                          {formatDateTime(order.created_at)}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <span
                          className={`inline-flex items-center gap-2 text-[13px] font-medium ${st.text}`}
                        >
                          <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </td>

                      <td className="py-4 px-6 text-right">
                        {isPending ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleApprove(order)}
                              className="h-9 px-3.5 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                            >
                              {isBusy ? "Đang xử lý..." : "Duyệt & kích hoạt"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleReject(order)}
                              className="h-9 px-3 rounded-lg text-[13px] font-medium text-rose-700 border border-[#E7E1D8] hover:bg-rose-50 hover:border-rose-200 active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                            >
                              Từ chối
                            </button>
                          </div>
                        ) : (
                          <span className="text-[13px] text-[#8C8178]">
                            {order.paid_at
                              ? formatDateTime(order.paid_at)
                              : "Đã đóng"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-6 py-4 border-t border-[#EFEAE2] flex items-center justify-between text-[13px] text-[#6E645C]">
            <span>
              Trang {pagination.page} / {pagination.totalPages} ({pagination.total} đơn)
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
