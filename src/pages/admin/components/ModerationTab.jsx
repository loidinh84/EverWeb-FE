import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  EyeOff,
  ImageOff,
  Loader2,
  MessageSquare,
  Search,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";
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
    });
  } catch {
    return "—";
  }
};

const REPORT_STATUS = {
  open: { label: "Chờ kiểm duyệt", dot: "bg-amber-500", text: "text-amber-800" },
  resolved: { label: "Đã xử lý", dot: "bg-[#2F6F52]", text: "text-[#2F6F52]" },
  dismissed: { label: "Đã bỏ qua", dot: "bg-[#8C8178]", text: "text-[#6E645C]" },
};

const REPORT_TABS = [
  { id: "all", label: "Tất cả" },
  { id: "open", label: "Chờ duyệt" },
  { id: "resolved", label: "Đã xử lý" },
  { id: "dismissed", label: "Đã bỏ qua" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function ModerationTab({ onModerationChanged }) {
  const toast = useToast();
  const [subTab, setSubTab] = useState("photos"); // photos | feedbacks

  // Photo reports state
  const [reportStatus, setReportStatus] = useState("all");
  const [reportSearch, setReportSearch] = useState("");
  const [reportPage, setReportPage] = useState(1);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [reportsData, setReportsData] = useState({
    summary: { all: 0, open: 0, resolved: 0, dismissed: 0 },
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });
  const [busyReportId, setBusyReportId] = useState(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  // Feedback inbox state
  const [fbStatus, setFbStatus] = useState("all");
  const [fbCategory, setFbCategory] = useState("all");
  const [fbSearch, setFbSearch] = useState("");
  const [fbPage, setFbPage] = useState(1);
  const [fbLoading, setFbLoading] = useState(false);
  const [fbData, setFbData] = useState({
    summary: { all: 0, open: 0, resolved: 0 },
    categories: [],
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });
  const [busyFbId, setBusyFbId] = useState(null);
  const [noteDrafts, setNoteDrafts] = useState({});

  const fetchReports = useCallback(async () => {
    setReportsLoading(true);
    try {
      const res = await adminApi.listPhotoReports({
        status: reportStatus,
        search: reportSearch.trim(),
        page: reportPage,
        limit: 8,
      });
      setReportsData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách ảnh bị báo cáo.").message
      );
    } finally {
      setReportsLoading(false);
    }
  }, [reportStatus, reportSearch, reportPage, toast]);

  const fetchFeedbacks = useCallback(async () => {
    setFbLoading(true);
    try {
      const res = await adminApi.listFeedbacks({
        status: fbStatus,
        category: fbCategory,
        search: fbSearch.trim(),
        page: fbPage,
        limit: 10,
      });
      setFbData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải hộp thư phản hồi.").message
      );
    } finally {
      setFbLoading(false);
    }
  }, [fbStatus, fbCategory, fbSearch, fbPage, toast]);

  useEffect(() => {
    if (subTab === "photos") {
      const t = setTimeout(fetchReports, 180);
      return () => clearTimeout(t);
    }
  }, [subTab, fetchReports]);

  useEffect(() => {
    if (subTab === "feedbacks") {
      const t = setTimeout(fetchFeedbacks, 180);
      return () => clearTimeout(t);
    }
  }, [subTab, fetchFeedbacks]);

  const handleResolveReport = async (reportId, action) => {
    setBusyReportId(reportId);
    try {
      const res = await adminApi.resolvePhotoReport(reportId, action);
      toast.success(res.message || "Đã cập nhật kiểm duyệt ảnh.");
      setConfirmDeleteId(null);
      await fetchReports();
      onModerationChanged?.();
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xử lý báo cáo ảnh.").message);
    } finally {
      setBusyReportId(null);
    }
  };

  const handleUpdateFeedback = async (fb, nextStatus) => {
    setBusyFbId(fb.id);
    try {
      const adminNote =
        noteDrafts[fb.id] !== undefined ? noteDrafts[fb.id] : fb.admin_note;
      const res = await adminApi.updateFeedback(fb.id, {
        status: nextStatus,
        admin_note: adminNote,
      });
      toast.success(res.message || "Đã cập nhật trạng thái phản hồi.");
      await fetchFeedbacks();
      onModerationChanged?.();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật phản hồi.").message
      );
    } finally {
      setBusyFbId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Sub-navigation: Photo Reports vs Feedback Inbox */}
      <div className="border-b border-[#E7E1D8] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab("photos")}
          className={`relative pb-3.5 text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "photos"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          <ShieldAlert className="w-4 h-4" />
          <span>Ảnh bị báo cáo</span>
          {reportsData.summary.open > 0 && (
            <span className="font-mono-num text-[12px] px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white leading-none">
              {reportsData.summary.open}
            </span>
          )}
          {subTab === "photos" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab("feedbacks")}
          className={`relative pb-3.5 text-[14px] font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
            subTab === "feedbacks"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>Hộp thư phản hồi</span>
          {fbData.summary.open > 0 && (
            <span className="font-mono-num text-[12px] px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white leading-none">
              {fbData.summary.open}
            </span>
          )}
          {subTab === "feedbacks" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>
      </div>

      {subTab === "photos" ? (
        <div className="space-y-6">
          {/* Unified 4-Column Summary Strip */}
          <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
            <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFEAE2]">
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Báo cáo chờ kiểm duyệt
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#9F584A]">
                  {reportsData.summary.open || 0}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Đã ẩn / xử lý vi phạm
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#2F6F52]">
                  {reportsData.summary.resolved || 0}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Đã bỏ qua (an toàn)
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#6E645C]">
                  {reportsData.summary.dismissed || 0}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Tổng lượt báo cáo
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#1F1A17]">
                  {reportsData.summary.all || 0}
                </div>
              </div>
            </div>
          </section>

          {/* Filter Bar + Photo Queue */}
          <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
            <div className="px-6 pt-4 border-b border-[#EFEAE2] flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-6 overflow-x-auto">
                {REPORT_TABS.map((t) => {
                  const active = reportStatus === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setReportStatus(t.id);
                        setReportPage(1);
                      }}
                      className={`relative pb-4 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        active
                          ? "text-[#1F1A17]"
                          : "text-[#6E645C] hover:text-[#1F1A17]"
                      }`}
                    >
                      <span>{t.label}</span>
                      <span className="ml-1.5 font-mono-num text-[13px] text-[#8C8178]">
                        {reportsData.summary[t.id] ?? 0}
                      </span>
                      {active && (
                        <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="relative w-full md:w-80 pb-3.5">
                <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={reportSearch}
                  onChange={(e) => {
                    setReportSearch(e.target.value);
                    setReportPage(1);
                  }}
                  placeholder="Tìm lý do, người báo cáo, tên sự kiện..."
                  className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
                />
              </div>
            </div>

            {reportsLoading ? (
              <div className="py-16 text-center text-[14px] text-[#6E645C]">
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Đang tải hàng đợi kiểm duyệt ảnh...
              </div>
            ) : reportsData.items.length === 0 ? (
              <div className="py-16 text-center text-[14px] text-[#6E645C]">
                Không có báo cáo ảnh nào trong mục này.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 divide-[#EFEAE2]">
                {reportsData.items.map((report, idx) => {
                  const st = REPORT_STATUS[report.status] || REPORT_STATUS.open;
                  const isBusy = busyReportId === report.id;
                  const isConfirmingDelete = confirmDeleteId === report.id;
                  const photo = report.photo;

                  return (
                    <article
                      key={report.id}
                      className={`p-6 flex flex-col sm:flex-row gap-5 border-b border-[#EFEAE2] ${
                        idx % 2 === 0 ? "lg:border-r" : ""
                      }`}
                    >
                      {/* Photo Thumbnail */}
                      <div className="w-full sm:w-44 h-44 rounded-xl bg-[#F4F0EA] overflow-hidden shrink-0 border border-[#E7E1D8] relative group">
                        {photo?.url ? (
                          <button
                            type="button"
                            onClick={() => setLightboxPhoto(photo)}
                            className="w-full h-full block cursor-pointer"
                            title="Bấm để phóng to ảnh"
                          >
                            <img
                              src={photo.url}
                              alt={photo.caption || "Ảnh bị báo cáo"}
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </button>
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center text-[#8C8178] gap-1.5 text-[13px]">
                            <ImageOff className="w-5 h-5" />
                            <span>Không có ảnh</span>
                          </div>
                        )}
                      </div>

                      {/* Report Details & Moderation Actions */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between gap-4">
                        <div>
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span
                              className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${st.text}`}
                            >
                              <span className={`w-2 h-2 rounded-full ${st.dot}`} />
                              {st.label}
                            </span>
                            <span className="font-mono-num text-[12px] text-[#8C8178]">
                              {formatDateTime(report.created_at)}
                            </span>
                          </div>

                          <h3 className="mt-2 text-[15px] font-semibold text-[#1F1A17] leading-snug">
                            Lý do: {report.reason}
                          </h3>

                          <div className="mt-2 space-y-1 text-[13px] text-[#6E645C]">
                            <p className="truncate">
                              Sự kiện:{" "}
                              <span className="text-[#1F1A17] font-medium">
                                {photo?.wedding?.title || "—"}
                              </span>{" "}
                              · {photo?.albumTitle || "Album"}
                            </p>
                            <p className="truncate">
                              Người báo cáo: {report.reporter_name} · Người tải:{" "}
                              {photo?.uploaderName || "—"}
                            </p>
                            {photo && (
                              <p>
                                Hiển thị công khai:{" "}
                                <span
                                  className={
                                    photo.is_approved
                                      ? "text-[#2F6F52] font-medium"
                                      : "text-rose-700 font-medium"
                                  }
                                >
                                  {photo.is_approved ? "Đang hiển thị" : "Đã ẩn"}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="pt-3 border-t border-[#F1ECE5] flex flex-wrap items-center gap-2">
                          {isConfirmingDelete ? (
                            <>
                              <span className="text-[13px] text-rose-700 font-medium mr-1">
                                Xóa vĩnh viễn ảnh này?
                              </span>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleResolveReport(report.id, "delete_photo")
                                }
                                className="h-8 px-3 rounded-lg text-[13px] font-medium bg-rose-700 text-white hover:bg-rose-800 cursor-pointer"
                              >
                                Xác nhận xóa
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="h-8 px-3 rounded-lg text-[13px] font-medium border border-[#DED7CD] text-[#5C534C] hover:bg-[#FAF8F5] cursor-pointer"
                              >
                                Hủy
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleResolveReport(report.id, "hide_photo")
                                }
                                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                              >
                                <EyeOff className="w-3.5 h-3.5" />
                                <span>Ẩn ảnh</span>
                              </button>

                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => setConfirmDeleteId(report.id)}
                                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-rose-700 border border-[#E7E1D8] hover:bg-rose-50 hover:border-rose-200 active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Xóa</span>
                              </button>

                              {report.status !== "dismissed" && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() =>
                                    handleResolveReport(report.id, "dismiss")
                                  }
                                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[#5C534C] border border-[#E7E1D8] hover:bg-[#F7F5F2] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
                                >
                                  Bỏ qua
                                </button>
                              )}
                            </>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {reportsData.pagination.totalPages > 1 && (
              <div className="px-6 py-4 border-t border-[#EFEAE2] flex items-center justify-between text-[13px] text-[#6E645C]">
                <span>
                  Trang {reportsData.pagination.page} /{" "}
                  {reportsData.pagination.totalPages}
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={reportPage <= 1}
                    onClick={() => setReportPage((p) => Math.max(1, p - 1))}
                    className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                  >
                    Trước
                  </button>
                  <button
                    type="button"
                    disabled={reportPage >= reportsData.pagination.totalPages}
                    onClick={() => setReportPage((p) => p + 1)}
                    className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                  >
                    Sau
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      ) : (
        /* FEEDBACK INBOX SUB-TAB */
        <div className="space-y-6">
          <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEAE2]">
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Góp ý chưa xử lý
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#9F584A]">
                  {fbData.summary.open || 0}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Đã hoàn tất xử lý
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#2F6F52]">
                  {fbData.summary.resolved || 0}
                </div>
              </div>
              <div className="p-6">
                <div className="text-[13px] font-medium text-[#6E645C]">
                  Tổng góp ý nhận được
                </div>
                <div className="mt-2 font-mono-num text-[28px] font-semibold text-[#1F1A17]">
                  {fbData.summary.all || 0}
                </div>
              </div>
            </div>
          </section>

          <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
            <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="relative w-full lg:w-80">
                <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={fbSearch}
                  onChange={(e) => {
                    setFbSearch(e.target.value);
                    setFbPage(1);
                  }}
                  placeholder="Tìm nội dung góp ý, email người gửi..."
                  className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={fbStatus}
                  onChange={(e) => {
                    setFbStatus(e.target.value);
                    setFbPage(1);
                  }}
                  className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                >
                  <option value="all">Tất cả trạng thái</option>
                  <option value="open">Chưa xử lý</option>
                  <option value="resolved">Đã xử lý</option>
                </select>

                <select
                  value={fbCategory}
                  onChange={(e) => {
                    setFbCategory(e.target.value);
                    setFbPage(1);
                  }}
                  className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                >
                  <option value="all">Tất cả phân loại</option>
                  {(fbData.categories || []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {fbLoading ? (
              <div className="py-16 text-center text-[14px] text-[#6E645C]">
                <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                Đang tải hộp thư phản hồi...
              </div>
            ) : fbData.items.length === 0 ? (
              <div className="py-16 text-center px-6">
                <p className="text-[15px] font-medium text-[#1F1A17]">
                  Chưa có phản hồi nào từ người dùng
                </p>
                <p className="mt-1 text-[14px] text-[#6E645C]">
                  Mọi góp ý gửi qua biểu mẫu phản hồi (/api/feedbacks) sẽ hiển thị
                  tại đây để quản trị viên tiếp nhận và ghi chú xử lý.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#F1ECE5]">
                {fbData.items.map((fb) => {
                  const isResolved = fb.status === "resolved";
                  const isBusy = busyFbId === fb.id;
                  const draftNote =
                    noteDrafts[fb.id] !== undefined
                      ? noteDrafts[fb.id]
                      : fb.admin_note;

                  return (
                    <div key={fb.id} className="p-6 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div className="flex items-start gap-3.5 min-w-0">
                          <span className="w-9 h-9 rounded-full bg-[#F1ECE5] text-[#4A423C] text-[12px] font-semibold flex items-center justify-center shrink-0 mt-0.5">
                            {getInitials(fb.user?.full_name || "KH")}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-medium text-[15px] text-[#1F1A17]">
                                {fb.user?.full_name || "Người dùng"}
                              </span>
                              <span className="text-[13px] px-2.5 py-0.5 rounded-md bg-[#F5F1EC] text-[#5C534C]">
                                {fb.category}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${
                                  isResolved ? "text-[#2F6F52]" : "text-amber-800"
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    isResolved ? "bg-[#2F6F52]" : "bg-amber-500"
                                  }`}
                                />
                                {isResolved ? "Đã xử lý" : "Chưa xử lý"}
                              </span>
                            </div>
                            <div className="text-[13px] text-[#6E645C] mt-0.5">
                              {fb.user?.email || "—"} · {formatDateTime(fb.created_at)}
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="text-[15px] text-[#1F1A17] leading-relaxed pl-0 sm:pl-12">
                        {fb.message}
                      </p>

                      <div className="pl-0 sm:pl-12 flex flex-col sm:flex-row sm:items-center gap-2.5">
                        <input
                          type="text"
                          value={draftNote}
                          onChange={(e) =>
                            setNoteDrafts((prev) => ({
                              ...prev,
                              [fb.id]: e.target.value,
                            }))
                          }
                          placeholder="Ghi chú hướng xử lý của quản trị viên (tùy chọn)..."
                          className="flex-1 h-9 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                        />

                        {isResolved ? (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateFeedback(fb, "open")}
                            className="h-9 px-4 rounded-lg text-[13px] font-medium border border-[#DED7CD] text-[#5C534C] hover:bg-[#FAF8F5] disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            Mở lại
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleUpdateFeedback(fb, "resolved")}
                            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] active:scale-[0.98] disabled:opacity-50 cursor-pointer shrink-0"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Đánh dấu đã xử lý</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* Simple Lightbox Preview for Reported Photo */}
      {lightboxPhoto && (
        <div
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl max-w-3xl w-full overflow-hidden border border-[#E7E1D8]"
          >
            <div className="px-5 py-3.5 border-b border-[#EFEAE2] flex items-center justify-between">
              <span className="text-[14px] font-medium text-[#1F1A17] truncate">
                {lightboxPhoto.wedding?.title || "Xem trước ảnh báo cáo"} ·{" "}
                {lightboxPhoto.albumTitle}
              </span>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                className="p-1.5 rounded-lg hover:bg-[#F5F1EC] text-[#5C534C] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#1A1715] flex items-center justify-center max-h-[75vh]">
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || "Ảnh chi tiết"}
                className="max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

