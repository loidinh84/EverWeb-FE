import { useEffect, useState } from "react";
import { Loader2, Plus, Save, Trash2 } from "lucide-react";
import { useToast } from "../../../components/common";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const MILESTONE_LABELS = {
  "12m": "Trước 12 tháng",
  "6m": "Trước 6 tháng",
  "3m": "Trước 3 tháng",
  "1m": "Trước 1 tháng",
  "1w": "Tuần lễ cưới (1 tuần)",
};

export default function PlanningTemplatesPanel({ mode = "planning" }) {
  const toast = useToast();

  // Budget templates
  const [budgetLoading, setBudgetLoading] = useState(true);
  const [budgetData, setBudgetData] = useState({ items: [], totalPercent: 0 });
  const [newBudget, setNewBudget] = useState({ name: "", suggested_percent: "10" });
  const [budgetEdits, setBudgetEdits] = useState({});

  // Task templates
  const [tasksLoading, setTasksLoading] = useState(true);
  const [taskTemplates, setTaskTemplates] = useState([]);
  const [newTaskTpl, setNewTaskTpl] = useState({ name: "", milestone: "6m" });
  const [newItemDrafts, setNewItemDrafts] = useState({});

  // Service categories
  const [catLoading, setCatLoading] = useState(true);
  const [categories, setCategories] = useState([]);
  const [newCat, setNewCat] = useState({ name: "", icon: "sparkles" });
  const [catEdits, setCatEdits] = useState({});

  const reloadPlanning = async () => {
    const [bRes, tRes] = await Promise.all([
      adminApi.listBudgetTemplates(),
      adminApi.listTaskTemplates(),
    ]);
    setBudgetData(bRes);
    setTaskTemplates(tRes);
  };

  const reloadCategories = async () => {
    const rows = await adminApi.listServiceCategories();
    setCategories(rows);
  };

  useEffect(() => {
    let active = true;
    if (mode === "planning") {
      Promise.all([adminApi.listBudgetTemplates(), adminApi.listTaskTemplates()])
        .then(([bRes, tRes]) => {
          if (!active) return;
          setBudgetData(bRes);
          setTaskTemplates(tRes);
        })
        .catch((err) => {
          if (active) {
            toast.error(
              extractApiError(err, "Không thể tải dữ liệu mẫu ngân sách & checklist.").message
            );
          }
        })
        .finally(() => {
          if (active) {
            setBudgetLoading(false);
            setTasksLoading(false);
          }
        });
    } else {
      adminApi
        .listServiceCategories()
        .then((rows) => {
          if (active) setCategories(rows);
        })
        .catch((err) => {
          if (active) {
            toast.error(
              extractApiError(err, "Không thể tải danh mục dịch vụ cưới.").message
            );
          }
        })
        .finally(() => {
          if (active) setCatLoading(false);
        });
    }
    return () => {
      active = false;
    };
  }, [mode, toast]);

  // Budget CRUD handlers
  const handleAddBudget = async (e) => {
    e.preventDefault();
    if (!newBudget.name.trim()) return;
    try {
      const res = await adminApi.createBudgetTemplate({
        name: newBudget.name.trim(),
        suggested_percent: Number(newBudget.suggested_percent),
      });
      toast.success(res.message);
      setNewBudget({ name: "", suggested_percent: "10" });
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleSaveBudget = async (item) => {
    const draft = budgetEdits[item.id];
    if (!draft) return;
    try {
      const res = await adminApi.updateBudgetTemplate(item.id, {
        name: draft.name ?? item.name,
        suggested_percent: Number(draft.suggested_percent ?? item.suggested_percent),
      });
      toast.success(res.message);
      setBudgetEdits((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteBudget = async (id) => {
    try {
      const res = await adminApi.deleteBudgetTemplate(id);
      toast.success(res.message);
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  // Task Templates CRUD handlers
  const handleCreateTaskTpl = async (e) => {
    e.preventDefault();
    if (!newTaskTpl.name.trim()) return;
    try {
      const res = await adminApi.createTaskTemplate(newTaskTpl);
      toast.success(res.message);
      setNewTaskTpl({ name: "", milestone: "6m" });
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteTaskTpl = async (id) => {
    try {
      const res = await adminApi.deleteTaskTemplate(id);
      toast.success(res.message);
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleAddTaskItem = async (e, templateId) => {
    e.preventDefault();
    const draft = newItemDrafts[templateId] || {};
    if (!draft.title?.trim()) return;
    try {
      const res = await adminApi.addTaskTemplateItem(templateId, {
        title: draft.title.trim(),
        offset_days: Number(draft.offset_days || 0),
        category: draft.category || "",
      });
      toast.success(res.message);
      setNewItemDrafts((prev) => ({
        ...prev,
        [templateId]: { title: "", offset_days: "30", category: "" },
      }));
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteTaskItem = async (itemId) => {
    try {
      const res = await adminApi.deleteTaskTemplateItem(itemId);
      toast.success(res.message);
      await reloadPlanning();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  // Service Categories CRUD handlers
  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCat.name.trim()) return;
    try {
      const res = await adminApi.createServiceCategory(newCat);
      toast.success(res.message);
      setNewCat({ name: "", icon: "sparkles" });
      await reloadCategories();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleSaveCategory = async (cat) => {
    const draft = catEdits[cat.id];
    if (!draft) return;
    try {
      const res = await adminApi.updateServiceCategory(cat.id, {
        name: draft.name ?? cat.name,
        icon: draft.icon ?? cat.icon,
      });
      toast.success(res.message);
      setCatEdits((prev) => {
        const next = { ...prev };
        delete next[cat.id];
        return next;
      });
      await reloadCategories();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteCategory = async (id) => {
    try {
      const res = await adminApi.deleteServiceCategory(id);
      toast.success(res.message);
      await reloadCategories();
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  if (mode === "categories") {
    return (
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="p-6 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="text-[19px] font-semibold text-[#1F1A17]">
              Danh mục dịch vụ nhà cung cấp ({categories.length})
            </h2>
            <p className="text-[14px] text-[#6E645C] mt-0.5">
              Phân loại nhóm nhà cung cấp cưới (Địa điểm, Quay chụp, Trang điểm,
              Xe hoa...) hiển thị cho mọi cặp đôi.
            </p>
          </div>

          <form onSubmit={handleAddCategory} className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              required
              value={newCat.name}
              onChange={(e) => setNewCat((p) => ({ ...p, name: e.target.value }))}
              placeholder="Tên danh mục mới..."
              className="h-10 px-3.5 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <input
              type="text"
              value={newCat.icon}
              onChange={(e) => setNewCat((p) => ({ ...p, icon: e.target.value }))}
              placeholder="Icon (vd: camera)"
              className="w-32 h-10 px-3 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Thêm
            </button>
          </form>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                <th className="py-3.5 px-6">Tên danh mục dịch vụ</th>
                <th className="py-3.5 px-4">Mã biểu tượng (icon)</th>
                <th className="py-3.5 px-4 text-center">Nhà cung cấp đang gắn</th>
                <th className="py-3.5 px-6 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
              {catLoading ? (
                <tr>
                  <td colSpan={4} className="py-14 text-center text-[#6E645C]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    Đang tải danh mục dịch vụ...
                  </td>
                </tr>
              ) : (
                categories.map((cat) => {
                  const draft = catEdits[cat.id];
                  const hasEdit = Boolean(draft);
                  return (
                    <tr key={cat.id} className="hover:bg-[#FCFBF9]">
                      <td className="py-3.5 px-6">
                        <input
                          type="text"
                          value={draft?.name ?? cat.name}
                          onChange={(e) =>
                            setCatEdits((p) => ({
                              ...p,
                              [cat.id]: { ...(p[cat.id] || {}), name: e.target.value },
                            }))
                          }
                          className="w-full max-w-sm h-9 px-3 text-[14px] bg-transparent border border-transparent hover:border-[#E4DDD4] focus:bg-white focus:border-[#1F1A17] rounded-lg focus:outline-none"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <input
                          type="text"
                          value={draft?.icon ?? cat.icon}
                          onChange={(e) =>
                            setCatEdits((p) => ({
                              ...p,
                              [cat.id]: { ...(p[cat.id] || {}), icon: e.target.value },
                            }))
                          }
                          className="w-36 h-9 px-3 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                        />
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono-num text-[14px] text-[#5C534C]">
                        {cat.vendorCount}
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <div className="inline-flex items-center gap-2">
                          {hasEdit && (
                            <button
                              type="button"
                              onClick={() => handleSaveCategory(cat)}
                              className="inline-flex items-center gap-1 h-8 px-3 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer"
                            >
                              <Save className="w-3.5 h-3.5" /> Lưu
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={cat.vendorCount > 0}
                            onClick={() => handleDeleteCategory(cat.id)}
                            title={
                              cat.vendorCount > 0
                                ? "Đang có nhà cung cấp sử dụng danh mục này"
                                : "Xóa danh mục"
                            }
                            className="inline-flex items-center justify-center h-8 w-8 rounded-lg text-rose-700 hover:bg-rose-50 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  // PLANNING MODE: Budget Category Templates + Task Checklist Templates
  const totalPct = budgetData.totalPercent || 0;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      {/* LEFT 5 COLS: Budget Category Templates */}
      <section className="xl:col-span-5 bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="p-6 border-b border-[#EFEAE2]">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[18px] font-semibold text-[#1F1A17]">
              Khung ngân sách gợi ý
            </h2>
            <span
              className={`font-mono-num text-[14px] font-semibold ${
                Math.abs(totalPct - 100) < 0.01
                  ? "text-[#2F6F52]"
                  : "text-amber-700"
              }`}
            >
              Tổng {totalPct}%
            </span>
          </div>
          <p className="text-[13px] text-[#6E645C] mt-1">
            Tỉ lệ phần trăm mặc định khởi tạo khi cặp đôi lập dự toán cưới.
          </p>

          <div className="mt-3 w-full h-2 rounded-full bg-[#F1ECE5] overflow-hidden">
            <div
              style={{ width: `${Math.min(100, totalPct)}%` }}
              className={`h-full rounded-full transition-all ${
                totalPct > 100
                  ? "bg-rose-600"
                  : Math.abs(totalPct - 100) < 0.01
                  ? "bg-[#2F6F52]"
                  : "bg-amber-500"
              }`}
            />
          </div>

          <form onSubmit={handleAddBudget} className="mt-4 flex items-center gap-2">
            <input
              type="text"
              required
              value={newBudget.name}
              onChange={(e) =>
                setNewBudget((p) => ({ ...p, name: e.target.value }))
              }
              placeholder="Tên hạng mục mới..."
              className="flex-1 min-w-0 h-9 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <input
              type="number"
              min="0"
              max="100"
              step="0.5"
              required
              value={newBudget.suggested_percent}
              onChange={(e) =>
                setNewBudget((p) => ({
                  ...p,
                  suggested_percent: e.target.value,
                }))
              }
              className="w-20 h-9 px-2.5 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <button
              type="submit"
              className="h-9 px-3.5 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer shrink-0"
            >
              Thêm
            </button>
          </form>
        </div>

        <div className="divide-y divide-[#F1ECE5]">
          {budgetLoading ? (
            <div className="py-12 text-center text-[14px] text-[#6E645C]">
              <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
              Đang tải mẫu ngân sách...
            </div>
          ) : (
            budgetData.items.map((item) => {
              const draft = budgetEdits[item.id];
              const hasEdit = Boolean(draft);
              return (
                <div
                  key={item.id}
                  className="px-5 py-3 flex items-center justify-between gap-2 hover:bg-[#FCFBF9]"
                >
                  <input
                    type="text"
                    value={draft?.name ?? item.name}
                    onChange={(e) =>
                      setBudgetEdits((p) => ({
                        ...p,
                        [item.id]: { ...(p[item.id] || {}), name: e.target.value },
                      }))
                    }
                    className="flex-1 min-w-0 h-8 px-2 text-[14px] text-[#1F1A17] bg-transparent border border-transparent hover:border-[#E4DDD4] focus:bg-white focus:border-[#1F1A17] rounded-lg focus:outline-none"
                  />

                  <div className="flex items-center gap-1.5 shrink-0">
                    <input
                      type="number"
                      min="0"
                      max="100"
                      step="0.5"
                      value={draft?.suggested_percent ?? item.suggested_percent}
                      onChange={(e) =>
                        setBudgetEdits((p) => ({
                          ...p,
                          [item.id]: {
                            ...(p[item.id] || {}),
                            suggested_percent: e.target.value,
                          },
                        }))
                      }
                      className="w-16 h-8 px-2 text-right font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                    />
                    <span className="text-[13px] text-[#6E645C]">%</span>

                    {hasEdit && (
                      <button
                        type="button"
                        onClick={() => handleSaveBudget(item)}
                        className="h-8 px-2.5 rounded-lg text-[12px] font-medium bg-[#1F1A17] text-white cursor-pointer"
                      >
                        Lưu
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleDeleteBudget(item.id)}
                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                      title="Xóa hạng mục"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* RIGHT 7 COLS: Task Checklist Templates */}
      <section className="xl:col-span-7 bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="p-6 border-b border-[#EFEAE2]">
          <h2 className="text-[18px] font-semibold text-[#1F1A17]">
            Bộ mẫu Checklist chuẩn bị cưới ({taskTemplates.length} bộ mẫu)
          </h2>
          <p className="text-[13px] text-[#6E645C] mt-1">
            Quản lý lộ trình đầu việc theo mốc thời gian (12m, 6m, 3m, 1m, 1w).
          </p>

          <form
            onSubmit={handleCreateTaskTpl}
            className="mt-4 flex flex-col sm:flex-row gap-2"
          >
            <input
              type="text"
              required
              value={newTaskTpl.name}
              onChange={(e) =>
                setNewTaskTpl((p) => ({ ...p, name: e.target.value }))
              }
              placeholder="Tên bộ mẫu checklist mới..."
              className="flex-1 h-9 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            />
            <select
              value={newTaskTpl.milestone}
              onChange={(e) =>
                setNewTaskTpl((p) => ({ ...p, milestone: e.target.value }))
              }
              className="h-9 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            >
              {Object.entries(MILESTONE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label} ({k})
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg text-[13px] font-medium bg-[#1F1A17] text-white hover:bg-[#352E2A] cursor-pointer shrink-0"
            >
              Tạo bộ mẫu
            </button>
          </form>
        </div>

        <div className="divide-y divide-[#EFEAE2]">
          {tasksLoading ? (
            <div className="py-12 text-center text-[14px] text-[#6E645C]">
              <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
              Đang tải bộ mẫu checklist...
            </div>
          ) : (
            taskTemplates.map((tpl) => {
              const draft = newItemDrafts[tpl.id] || {
                title: "",
                offset_days: "30",
                category: "",
              };
              return (
                <div key={tpl.id} className="p-5 space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <span className="font-mono-num text-[12px] font-semibold px-2 py-0.5 rounded bg-[#F5F1EC] text-[#9F584A]">
                        {tpl.milestone}
                      </span>
                      <h3 className="text-[15px] font-semibold text-[#1F1A17]">
                        {tpl.name}
                      </h3>
                      <span className="text-[13px] text-[#8C8178]">
                        ({tpl.items.length} đầu việc)
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTaskTpl(tpl.id)}
                      className="text-[13px] text-rose-700 hover:underline cursor-pointer shrink-0"
                    >
                      Xóa bộ mẫu
                    </button>
                  </div>

                  {tpl.items.length > 0 && (
                    <ul className="divide-y divide-[#F5F1EC] bg-[#FAF8F5] rounded-xl px-4 border border-[#EFEAE2]">
                      {tpl.items.map((it) => (
                        <li
                          key={it.id}
                          className="py-2.5 flex items-center justify-between gap-3 text-[13px]"
                        >
                          <div className="min-w-0">
                            <span className="text-[#1F1A17] font-medium">
                              {it.title}
                            </span>
                            <span className="ml-2 font-mono-num text-[12px] text-[#7A6F66]">
                              -{it.offset_days} ngày
                              {it.category ? ` · ${it.category}` : ""}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleDeleteTaskItem(it.id)}
                            className="p-1 text-[#8C8178] hover:text-rose-700 cursor-pointer shrink-0"
                            title="Xóa đầu việc"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}

                  <form
                    onSubmit={(e) => handleAddTaskItem(e, tpl.id)}
                    className="flex flex-wrap items-center gap-2 pt-1"
                  >
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) =>
                        setNewItemDrafts((p) => ({
                          ...p,
                          [tpl.id]: { ...draft, title: e.target.value },
                        }))
                      }
                      placeholder="Thêm đầu việc mẫu..."
                      className="flex-1 min-w-[180px] h-8 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                    />
                    <input
                      type="number"
                      min="0"
                      value={draft.offset_days}
                      onChange={(e) =>
                        setNewItemDrafts((p) => ({
                          ...p,
                          [tpl.id]: { ...draft, offset_days: e.target.value },
                        }))
                      }
                      title="Số ngày trước ngày cưới"
                      className="w-20 h-8 px-2.5 font-mono-num text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                    />
                    <button
                      type="submit"
                      className="h-8 px-3 rounded-lg text-[13px] font-medium border border-[#DED7CD] bg-white text-[#1F1A17] hover:bg-[#FAF8F5] cursor-pointer"
                    >
                      + Việc
                    </button>
                  </form>
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}

