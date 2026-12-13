import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Edit3,
  FolderPlus,
  Gift,
  Loader2,
  Pencil,
  Plus,
  Sparkles,
  StickyNote,
  Trash2,
  Wallet,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Modal, useToast } from "../../components/common";
import { extractApiError } from "../../services/api";
import budgetApi from "../../services/budgetApi";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";

function formatVnd(amount) {
  const num = Number(amount) || 0;
  return `${Math.round(num).toLocaleString("vi-VN")} đ`;
}

const STATUS_META = {
  unpaid: {
    label: "Chưa trả",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
  },
  partial: {
    label: "Đã cọc",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  },
  paid: {
    label: "Đã tất toán",
    badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
};

export default function BudgetPage() {
  const toast = useToast();
  const { wedding } = useCurrentWedding();
  const weddingId = wedding?.id;

  const [overview, setOverview] = useState(null);
  const [loadedId, setLoadedId] = useState("");
  const [filterMode, setFilterMode] = useState("all"); // all | warning | unpaid | partial | paid

  // Edit total budget modal
  const [isTotalModalOpen, setIsTotalModalOpen] = useState(false);
  const [totalDraft, setTotalDraft] = useState("");
  const [savingTotal, setSavingTotal] = useState(false);

  // Add/Edit category modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState("");
  const [catPlanned, setCatPlanned] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  // Add/Edit expense note modal
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [expForm, setExpForm] = useState({
    category_id: "",
    title: "",
    actual_amount: "",
    estimated_amount: "",
    paid_amount: "",
    payment_status: "unpaid",
    due_date: "",
    note: "",
  });
  const [savingExp, setSavingExp] = useState(false);
  const [seeding, setSeeding] = useState(false);

  const canFetch = Boolean(weddingId && !String(weddingId).startsWith("local-"));
  const loading = canFetch && loadedId !== String(weddingId);

  useEffect(() => {
    if (!canFetch) return undefined;
    let cancelled = false;
    budgetApi
      .getOverview(weddingId)
      .then((data) => {
        if (!cancelled) setOverview(data);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadedId(String(weddingId));
      });
    return () => {
      cancelled = true;
    };
  }, [canFetch, weddingId]);

  const summary = overview?.summary || {
    total_budget: 0,
    total_planned: 0,
    total_estimated: 0,
    total_actual: 0,
    total_paid: 0,
    total_unpaid: 0,
    remaining_budget: 0,
    usage_percent: 0,
    warning_level: "safe",
    total_gifts_received: 0,
    gifts_count: 0,
    warning_categories_count: 0,
    exceeded_categories_count: 0,
  };
  const categories = useMemo(
    () => (Array.isArray(overview?.categories) ? overview.categories : []),
    [overview]
  );

  const filteredCategories = useMemo(() => {
    if (filterMode === "all") return categories;
    if (filterMode === "warning") {
      return categories.filter(
        (c) => c.warning_level === "warning" || c.warning_level === "exceeded"
      );
    }
    return categories
      .map((c) => ({
        ...c,
        expenses: c.expenses.filter((e) => e.payment_status === filterMode),
      }))
      .filter((c) => c.expenses.length > 0);
  }, [categories, filterMode]);

  const handleSeedDefaults = async () => {
    if (!canFetch) {
      toast.error("Vui lòng tạo hồ sơ đám cưới trên máy chủ trước.");
      return;
    }
    setSeeding(true);
    try {
      const data = await budgetApi.seedDefaults(
        weddingId,
        summary.total_budget || 250000000
      );
      setOverview(data);
      toast.success("Đã tạo 6 mục chi tiêu chuẩn đám cưới Việt Nam!");
    } catch (err) {
      toast.error(extractApiError(err, "Không thể tạo bộ mục gợi ý").message);
    } finally {
      setSeeding(false);
    }
  };

  const handleSaveTotal = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    setSavingTotal(true);
    try {
      const data = await budgetApi.updateTotalBudget(
        weddingId,
        Number(String(totalDraft).replace(/[^\d]/g, "")) || 0
      );
      setOverview(data);
      setIsTotalModalOpen(false);
      toast.success("Đã cập nhật tổng ngân sách đám cưới!");
    } catch (err) {
      toast.error(extractApiError(err, "Không thể cập nhật ngân sách").message);
    } finally {
      setSavingTotal(false);
    }
  };

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName("");
    setCatPlanned("");
    setIsCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatPlanned(String(cat.planned_amount || ""));
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (!catName.trim()) {
      toast.error("Vui lòng nhập tên mục chi tiêu");
      return;
    }
    setSavingCat(true);
    try {
      const payload = {
        name: catName.trim(),
        planned_amount: Number(String(catPlanned).replace(/[^\d]/g, "")) || 0,
      };
      const data = editingCat
        ? await budgetApi.updateCategory(weddingId, editingCat.id, payload)
        : await budgetApi.createCategory(weddingId, payload);
      setOverview(data);
      setIsCatModalOpen(false);
      toast.success(
        editingCat ? "Đã cập nhật mục chi tiêu!" : "Đã thêm mục chi tiêu mới!"
      );
    } catch (err) {
      toast.error(extractApiError(err, "Không thể lưu mục chi tiêu").message);
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    if (!canFetch) return;
    try {
      const data = await budgetApi.deleteCategory(weddingId, cat.id);
      setOverview(data);
      toast.info(`Đã xóa mục "${cat.name}"`);
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xóa mục chi tiêu").message);
    }
  };

  const openAddExpense = (defaultCatId = "") => {
    const firstCatId = defaultCatId || categories[0]?.id || "";
    if (!firstCatId) {
      toast.info("Hãy tạo ít nhất 1 mục chi tiêu trước khi ghi note.");
      openAddCategory();
      return;
    }
    setEditingExp(null);
    setExpForm({
      category_id: firstCatId,
      title: "",
      actual_amount: "",
      estimated_amount: "",
      paid_amount: "",
      payment_status: "unpaid",
      due_date: "",
      note: "",
    });
    setIsExpModalOpen(true);
  };

  const openEditExpense = (exp) => {
    setEditingExp(exp);
    setExpForm({
      category_id: exp.category_id,
      title: exp.title || "",
      actual_amount: String(exp.actual_amount || ""),
      estimated_amount: String(exp.estimated_amount || ""),
      paid_amount: String(exp.paid_amount || ""),
      payment_status: exp.payment_status || "unpaid",
      due_date: exp.due_date || "",
      note: exp.note || "",
    });
    setIsExpModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (!expForm.title.trim()) {
      toast.error("Vui lòng nhập tên khoản chi tiêu");
      return;
    }
    setSavingExp(true);
    try {
      const actualNum =
        Number(String(expForm.actual_amount).replace(/[^\d]/g, "")) || 0;
      const paidNum =
        expForm.payment_status === "paid" && !expForm.paid_amount
          ? actualNum
          : Number(String(expForm.paid_amount).replace(/[^\d]/g, "")) || 0;
      const estimatedNum = expForm.estimated_amount
        ? Number(String(expForm.estimated_amount).replace(/[^\d]/g, "")) || 0
        : actualNum;

      const payload = {
        category_id: expForm.category_id,
        title: expForm.title.trim(),
        actual_amount: actualNum,
        estimated_amount: estimatedNum,
        paid_amount: paidNum,
        payment_status: expForm.payment_status,
        due_date: expForm.due_date || null,
        note: expForm.note.trim(),
      };

      const data = editingExp
        ? await budgetApi.updateExpense(weddingId, editingExp.id, payload)
        : await budgetApi.createExpense(weddingId, payload);

      setOverview(data);
      setIsExpModalOpen(false);

      if (data?.summary?.warning_level === "exceeded") {
        toast.error(
          `Cảnh báo: Tổng chi tiêu đã vượt ngân sách ${formatVnd(
            Math.abs(data.summary.remaining_budget)
          )}!`
        );
      } else if (data?.summary?.warning_level === "warning") {
        toast.warning(
          `Lưu ý: Bạn đã sử dụng ${data.summary.usage_percent}% tổng ngân sách!`
        );
      } else {
        toast.success(
          editingExp ? "Đã cập nhật note chi tiêu!" : "Đã ghi note chi tiêu!"
        );
      }
    } catch (err) {
      toast.error(extractApiError(err, "Không thể lưu khoản chi").message);
    } finally {
      setSavingExp(false);
    }
  };

  const handleDeleteExpense = async (exp) => {
    if (!canFetch) return;
    try {
      const data = await budgetApi.deleteExpense(weddingId, exp.id);
      setOverview(data);
      toast.info("Đã xóa khoản chi tiêu");
    } catch (err) {
      toast.error(extractApiError(err, "Không thể xóa khoản chi").message);
    }
  };

  const handleExportExcel = () => {
    const rows = [];
    categories.forEach((cat) => {
      if (cat.expenses.length === 0) {
        rows.push({
          "Mục chi tiêu": cat.name,
          "Hạn mức mục (VNĐ)": cat.planned_amount,
          "Khoản chi": "(Chưa có ghi chú)",
          "Dự toán (VNĐ)": 0,
          "Thực chi (VNĐ)": 0,
          "Đã thanh toán (VNĐ)": 0,
          "Trạng thái": "—",
          "Hạn trả": "—",
          "Ghi chú (Note)": "",
        });
      } else {
        cat.expenses.forEach((exp) => {
          rows.push({
            "Mục chi tiêu": cat.name,
            "Hạn mức mục (VNĐ)": cat.planned_amount,
            "Khoản chi": exp.title,
            "Dự toán (VNĐ)": exp.estimated_amount,
            "Thực chi (VNĐ)": exp.actual_amount,
            "Đã thanh toán (VNĐ)": exp.paid_amount,
            "Trạng thái": STATUS_META[exp.payment_status]?.label || exp.payment_status,
            "Hạn trả": exp.due_date || "—",
            "Ghi chú (Note)": exp.note || "",
          });
        });
      }
    });
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "NganSachCuoi");
    XLSX.writeFile(wb, `EverWeb_NganSach_${wedding?.slug || "dam-cuoi"}.xlsx`);
    toast.success("Đã xuất bảng ngân sách ra tệp Excel!");
  };

  const progressWidth = Math.min(100, Math.max(0, summary.usage_percent || 0));

  return (
    <FeatureShell
      title="Ngân sách & Note chi tiêu"
      subtitle="Tự tạo mục chi tiêu (Makeup, Sính lễ, Nhà hàng...), ghi note các khoản chi bên ngoài và nhận cảnh báo vượt trần tự động."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            disabled={categories.length === 0}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] disabled:opacity-40 cursor-pointer"
          >
            <Download size={13} />
            Xuất Excel
          </button>
          <button
            type="button"
            onClick={openAddCategory}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] cursor-pointer"
          >
            <FolderPlus size={13} />
            Tạo mục chi
          </button>
          <button
            type="button"
            onClick={() => openAddExpense()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
          >
            <Plus size={14} />
            Ghi note chi tiêu
          </button>
        </div>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center py-20 text-xs text-stone-500">
          <Loader2 size={18} className="mr-2 animate-spin" />
          Đang tải sổ ngân sách đám cưới...
        </div>
      ) : (
        <div className="space-y-6">
          {/* AUTO WARNING BANNER */}
          {summary.warning_level === "exceeded" ? (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-rose-900">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-rose-600" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold">
                  Cảnh báo vượt trần ngân sách ({summary.usage_percent}%)!
                </p>
                <p className="mt-0.5 text-rose-800">
                  Tổng các khoản chi đã ghi ({formatVnd(summary.total_actual)}) đang vượt ngân sách{" "}
                  <b>{formatVnd(Math.abs(summary.remaining_budget))}</b>. Hiện có{" "}
                  <b>{summary.exceeded_categories_count} mục vượt trần</b> cần rà soát lại.
                </p>
              </div>
            </div>
          ) : summary.warning_level === "warning" ||
            summary.exceeded_categories_count > 0 ||
            summary.warning_categories_count > 0 ? (
            <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950">
              <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
              <div className="text-xs sm:text-sm">
                <p className="font-bold">
                  Cảnh báo sắp chạm trần ngân sách ({summary.usage_percent}%)
                </p>
                <p className="mt-0.5 text-amber-900">
                  Tổng chi tiêu đã đạt ngưỡng cảnh báo (≥ 85%) hoặc có{" "}
                  <b>
                    {summary.exceeded_categories_count +
                      summary.warning_categories_count}{" "}
                    mục chi tiêu
                  </b>{" "}
                  đang sát/vượt hạn mức. Hãy cân nhắc các khoản phát sinh ngoài hợp đồng.
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs text-emerald-900">
              <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
              <span>
                Ngân sách đang trong vùng an toàn (<b>{summary.usage_percent}%</b>{" "}
                — còn lại <b>{formatVnd(Math.max(0, summary.remaining_budget))}</b>).
              </span>
            </div>
          )}

          {/* 4 KPI SUMMARY CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  Tổng ngân sách đám cưới
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setTotalDraft(String(summary.total_budget || ""));
                    setIsTotalModalOpen(true);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  <Pencil size={11} /> Sửa
                </button>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1A17]">
                {formatVnd(summary.total_budget)}
              </p>
              <p className="mt-1 text-[11px] text-stone-400">
                Tổng phân bổ các mục: {formatVnd(summary.total_planned)}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  Tổng đã ghi chi tiêu
                </span>
                <Wallet size={15} className="text-[#3B52DE]" />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  summary.warning_level === "exceeded"
                    ? "text-rose-600"
                    : summary.warning_level === "warning"
                    ? "text-amber-600"
                    : "text-[#1F1A17]"
                }`}
              >
                {formatVnd(summary.total_actual)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className={`h-full rounded-full transition-all ${
                    summary.warning_level === "exceeded"
                      ? "bg-rose-500"
                      : summary.warning_level === "warning"
                      ? "bg-amber-500"
                      : "bg-emerald-500"
                  }`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <span className="text-xs font-medium text-stone-500">
                Đã thanh toán / Cọc
              </span>
              <p className="mt-2 text-2xl font-bold text-emerald-700">
                {formatVnd(summary.total_paid)}
              </p>
              <p className="mt-1 text-[11px] text-stone-500">
                Còn phải thanh toán:{" "}
                <b className="text-[#1F1A17]">{formatVnd(summary.total_unpaid)}</b>
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  Tiền mừng đã nhận
                </span>
                <Gift size={15} className="text-rose-500" />
              </div>
              <p className="mt-2 text-2xl font-bold text-rose-600">
                {formatVnd(summary.total_gifts_received)}
              </p>
              <p className="mt-1 text-[11px] text-stone-400">
                Từ {summary.gifts_count} lượt mừng cưới (VietQR / Sổ vàng)
              </p>
            </div>
          </div>

          {/* FILTER BAR */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {[
                { key: "all", label: "Tất cả mục" },
                { key: "warning", label: "Sắp / Đã vượt trần" },
                { key: "unpaid", label: "Chưa trả" },
                { key: "partial", label: "Đã cọc" },
                { key: "paid", label: "Đã tất toán" },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilterMode(f.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filterMode === f.key
                      ? "bg-[#1F1A17] text-white"
                      : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {categories.length === 0 && (
              <button
                type="button"
                disabled={seeding}
                onClick={handleSeedDefaults}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-4 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60 cursor-pointer"
              >
                <Sparkles size={13} />
                {seeding ? "Đang tạo..." : "Tạo nhanh 6 mục cưới gợi ý"}
              </button>
            )}
          </div>

          {/* CATEGORIES & EXPENSE NOTES LIST */}
          {categories.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white py-14 px-6 text-center space-y-4">
              <Wallet size={32} className="mx-auto text-stone-300" />
              <div>
                <h3 className="text-base font-bold text-[#1F1A17]">
                  Chưa có mục chi tiêu nào
                </h3>
                <p className="mt-1 text-xs text-stone-500 max-w-md mx-auto">
                  Bắt đầu bằng cách tạo nhanh 6 mục chi tiêu chuẩn đám cưới Việt Nam (Nhà hàng, Sính lễ, Makeup, Chụp ảnh, Nhẫn cưới, Dự phòng) hoặc tự tạo mục riêng của bạn.
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  disabled={seeding}
                  onClick={handleSeedDefaults}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2F43C2] cursor-pointer"
                >
                  <Sparkles size={14} />
                  {seeding ? "Đang khởi tạo..." : "Tạo nhanh 6 mục gợi ý"}
                </button>
                <button
                  type="button"
                  onClick={openAddCategory}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] cursor-pointer"
                >
                  <FolderPlus size={14} />
                  Tự tạo mục mới
                </button>
              </div>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white py-10 text-center text-xs text-stone-500">
              Không có mục hoặc khoản chi nào khớp bộ lọc đang chọn.
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCategories.map((cat) => {
                const catPct = Math.min(100, Math.max(0, cat.usage_percent || 0));
                const barColor =
                  cat.warning_level === "exceeded"
                    ? "bg-rose-500"
                    : cat.warning_level === "warning"
                    ? "bg-amber-500"
                    : "bg-emerald-500";

                return (
                  <div
                    key={cat.id}
                    className={`rounded-2xl border bg-white p-5 transition ${
                      cat.warning_level === "exceeded"
                        ? "border-rose-300"
                        : cat.warning_level === "warning"
                        ? "border-amber-300"
                        : "border-stone-200"
                    }`}
                  >
                    {/* Category Header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-[#1F1A17]">
                            {cat.name}
                          </h3>
                          {cat.warning_level === "exceeded" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                              <AlertTriangle size={11} />
                              Vượt trần {cat.usage_percent}%
                            </span>
                          )}
                          {cat.warning_level === "warning" && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                              <AlertTriangle size={11} />
                              Sắp chạm trần ({cat.usage_percent}%)
                            </span>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-stone-500">
                          Đã ghi:{" "}
                          <b className="text-[#1F1A17]">
                            {formatVnd(cat.actual_amount)}
                          </b>{" "}
                          / Hạn mức:{" "}
                          <b className="text-[#1F1A17]">
                            {formatVnd(cat.planned_amount)}
                          </b>
                          {cat.remaining_amount < 0 ? (
                            <span className="ml-2 font-semibold text-rose-600">
                              (Vượt {formatVnd(Math.abs(cat.remaining_amount))})
                            </span>
                          ) : (
                            <span className="ml-2 text-emerald-700">
                              (Còn {formatVnd(cat.remaining_amount)})
                            </span>
                          )}
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openAddExpense(cat.id)}
                          className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#3B52DE] hover:bg-[#E0E7FF] cursor-pointer"
                        >
                          <Plus size={13} />
                          Thêm note
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          title="Sửa mục"
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-stone-700 cursor-pointer"
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteCategory(cat)}
                          title="Xóa mục"
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Progress Bar */}
                    <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                      <div
                        className={`h-full rounded-full transition-all ${barColor}`}
                        style={{ width: `${catPct}%` }}
                      />
                    </div>

                    {/* Expense Notes List */}
                    {cat.expenses.length === 0 ? (
                      <p className="mt-4 rounded-xl bg-stone-50 px-4 py-3 text-center text-xs text-stone-400">
                        Chưa có note chi tiêu nào trong mục này. Bấm &ldquo;+ Thêm note&rdquo; để ghi lại khoản chi.
                      </p>
                    ) : (
                      <div className="mt-4 divide-y divide-stone-100 rounded-xl border border-stone-100">
                        {cat.expenses.map((exp) => {
                          const st =
                            STATUS_META[exp.payment_status] || STATUS_META.unpaid;
                          return (
                            <div
                              key={exp.id}
                              className="flex flex-col gap-2 p-3.5 sm:flex-row sm:items-start sm:justify-between"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-semibold text-[#1F1A17]">
                                    {exp.title}
                                  </span>
                                  <span
                                    className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${st.badge}`}
                                  >
                                    {st.label}
                                  </span>
                                  {exp.due_date && (
                                    <span className="text-[11px] text-stone-400">
                                      Hạn trả: {exp.due_date}
                                    </span>
                                  )}
                                </div>
                                {exp.note && (
                                  <div className="inline-flex items-start gap-1.5 rounded-lg bg-amber-50/70 border border-amber-200/60 px-2.5 py-1.5 text-xs text-amber-950">
                                    <StickyNote
                                      size={13}
                                      className="mt-0.5 shrink-0 text-amber-600"
                                    />
                                    <span>{exp.note}</span>
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center justify-between gap-3 sm:justify-end shrink-0">
                                <div className="text-right text-xs">
                                  <p className="font-bold text-[#1F1A17]">
                                    {formatVnd(exp.actual_amount)}
                                  </p>
                                  <p className="text-[11px] text-stone-400">
                                    Đã trả: {formatVnd(exp.paid_amount)}
                                  </p>
                                </div>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditExpense(exp)}
                                    className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#3B52DE] cursor-pointer"
                                    title="Chỉnh sửa note"
                                  >
                                    <Pencil size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteExpense(exp)}
                                    className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                                    title="Xóa"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Modal 1: Edit Total Budget */}
      <Modal
        isOpen={isTotalModalOpen}
        onClose={() => setIsTotalModalOpen(false)}
        title="Đặt tổng ngân sách đám cưới"
        size="sm"
      >
        <form onSubmit={handleSaveTotal} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Tổng ngân sách dự kiến (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={1000000}
              value={totalDraft}
              onChange={(e) => setTotalDraft(e.target.value)}
              placeholder="VD: 250000000"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              autoFocus
            />
            <p className="mt-1 text-[11px] text-stone-400">
              Hiển thị: {formatVnd(totalDraft)}
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsTotalModalOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={savingTotal}
              className="rounded-xl bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60"
            >
              {savingTotal ? "Đang lưu..." : "Lưu ngân sách"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Add / Edit Category */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title={editingCat ? "Chỉnh sửa mục chi tiêu" : "Tạo mục chi tiêu mới"}
        size="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Tên mục chi tiêu <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder="VD: Makeup & Làm tóc, Sính lễ, Xe hoa..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Hạn mức cho mục này (VNĐ)
            </label>
            <input
              type="number"
              min={0}
              step={500000}
              value={catPlanned}
              onChange={(e) => setCatPlanned(e.target.value)}
              placeholder="VD: 30000000"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
            <p className="mt-1 text-[11px] text-stone-400">
              Hệ thống sẽ cảnh báo vàng khi chi đạt ≥ 85% và đỏ khi vượt 100% hạn mức này.
            </p>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={savingCat}
              className="rounded-xl bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60"
            >
              {savingCat ? "Đang lưu..." : "Lưu mục"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Add / Edit Expense Note */}
      <Modal
        isOpen={isExpModalOpen}
        onClose={() => setIsExpModalOpen(false)}
        title={editingExp ? "Chỉnh sửa note chi tiêu" : "Ghi note chi tiêu mới"}
        size="md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Thuộc mục chi tiêu
              </label>
              <select
                value={expForm.category_id}
                onChange={(e) =>
                  setExpForm((p) => ({ ...p, category_id: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Trạng thái thanh toán
              </label>
              <select
                value={expForm.payment_status}
                onChange={(e) =>
                  setExpForm((p) => ({ ...p, payment_status: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                <option value="unpaid">Chưa trả</option>
                <option value="partial">Đã cọc một phần</option>
                <option value="paid">Đã tất toán</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Chi cho việc gì? <span className="text-rose-600">*</span>
            </label>
            <input
              type="text"
              required
              value={expForm.title}
              onChange={(e) =>
                setExpForm((p) => ({ ...p, title: e.target.value }))
              }
              placeholder="VD: Thuê makeup cô dâu + 2 mẹ, Tráp ăn hỏi 7 mâm, Lì xì đội bưng quả..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Số tiền chi (VNĐ) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                min={0}
                required
                value={expForm.actual_amount}
                onChange={(e) =>
                  setExpForm((p) => ({ ...p, actual_amount: e.target.value }))
                }
                placeholder="VD: 8000000"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Đã trả / Đã cọc (VNĐ)
              </label>
              <input
                type="number"
                min={0}
                value={expForm.paid_amount}
                onChange={(e) =>
                  setExpForm((p) => ({ ...p, paid_amount: e.target.value }))
                }
                placeholder="VD: 3000000"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-stone-700">
                Hạn thanh toán
              </label>
              <input
                type="date"
                value={expForm.due_date}
                onChange={(e) =>
                  setExpForm((p) => ({ ...p, due_date: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-stone-700">
              Ghi chú chi tiết (Note tài sản / thanh toán bên ngoài)
            </label>
            <textarea
              rows={3}
              value={expForm.note}
              onChange={(e) =>
                setExpForm((p) => ({ ...p, note: e.target.value }))
              }
              placeholder="VD: Đã đưa tiền mặt chị Hoa 3 triệu ngày 12/06, còn 5 triệu thanh toán sáng ngày rước dâu..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setIsExpModalOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
            >
              Huỷ
            </button>
            <button
              type="submit"
              disabled={savingExp}
              className="rounded-xl bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60"
            >
              {savingExp ? "Đang lưu..." : "Lưu note chi tiêu"}
            </button>
          </div>
        </form>
      </Modal>
    </FeatureShell>
  );
}
