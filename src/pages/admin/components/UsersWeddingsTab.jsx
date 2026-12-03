import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Loader2, Lock, Search, Unlock } from "lucide-react";
import { useToast } from "../../../components/common";
import { useAuth } from "../../../hooks/useAuth";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const formatDate = (iso) => {
  if (!iso) return "Chưa đặt ngày";
  try {
    return new Date(iso).toLocaleDateString("vi-VN");
  } catch {
    return "—";
  }
};

const formatVnd = (amount) =>
  new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0)) + " đ";

const ROLE_OPTIONS = [
  { value: "couple", label: "Cặp đôi (couple)" },
  { value: "guest", label: "Khách mời (guest)" },
  { value: "admin", label: "Quản trị (admin)" },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function UsersWeddingsTab({ onDataChanged }) {
  const { user: currentUser } = useAuth();
  const toast = useToast();
  const [subTab, setSubTab] = useState("users"); // users | weddings

  // Users state
  const [userSearch, setUserSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [userPage, setUserPage] = useState(1);
  const [usersLoading, setUsersLoading] = useState(true);
  const [usersData, setUsersData] = useState({
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });
  const [updatingUserId, setUpdatingUserId] = useState(null);

  // Weddings state
  const [weddingSearch, setWeddingSearch] = useState("");
  const [weddingPage, setWeddingPage] = useState(1);
  const [weddingsLoading, setWeddingsLoading] = useState(false);
  const [weddingsData, setWeddingsData] = useState({
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await adminApi.listUsers({
        search: userSearch.trim(),
        role: roleFilter,
        status: statusFilter,
        page: userPage,
        limit: 10,
      });
      setUsersData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách tài khoản.").message
      );
    } finally {
      setUsersLoading(false);
    }
  }, [userSearch, roleFilter, statusFilter, userPage, toast]);

  const fetchWeddings = useCallback(async () => {
    setWeddingsLoading(true);
    try {
      const res = await adminApi.listWeddings({
        search: weddingSearch.trim(),
        page: weddingPage,
        limit: 10,
      });
      setWeddingsData(res);
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể tải danh sách đám cưới.").message
      );
    } finally {
      setWeddingsLoading(false);
    }
  }, [weddingSearch, weddingPage, toast]);

  useEffect(() => {
    if (subTab === "users") {
      const t = setTimeout(fetchUsers, 200);
      return () => clearTimeout(t);
    }
  }, [subTab, fetchUsers]);

  useEffect(() => {
    if (subTab === "weddings") {
      const t = setTimeout(fetchWeddings, 200);
      return () => clearTimeout(t);
    }
  }, [subTab, fetchWeddings]);

  const handleUpdateUser = async (targetUser, payload) => {
    setUpdatingUserId(targetUser.id);
    try {
      const res = await adminApi.updateUser(targetUser.id, payload);
      toast.success(res.message || "Đã cập nhật tài khoản.");
      await fetchUsers();
      onDataChanged?.();
    } catch (err) {
      toast.error(
        extractApiError(err, "Không thể cập nhật tài khoản.").message
      );
    } finally {
      setUpdatingUserId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Clean Underline Sub-Navigation */}
      <div className="border-b border-[#E7E1D8] flex items-center gap-6">
        <button
          type="button"
          onClick={() => setSubTab("users")}
          className={`relative pb-3.5 text-[14px] font-medium transition-colors cursor-pointer ${
            subTab === "users"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          <span>Tài khoản người dùng</span>
          <span className="ml-1.5 font-mono-num text-[13px] text-[#8C8178]">
            {usersData.pagination.total}
          </span>
          {subTab === "users" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>

        <button
          type="button"
          onClick={() => setSubTab("weddings")}
          className={`relative pb-3.5 text-[14px] font-medium transition-colors cursor-pointer ${
            subTab === "weddings"
              ? "text-[#1F1A17]"
              : "text-[#6E645C] hover:text-[#1F1A17]"
          }`}
        >
          <span>Sự kiện đám cưới</span>
          {weddingsData.pagination.total > 0 && (
            <span className="ml-1.5 font-mono-num text-[13px] text-[#8C8178]">
              {weddingsData.pagination.total}
            </span>
          )}
          {subTab === "weddings" && (
            <span className="absolute bottom-0 inset-x-0 h-[2px] bg-[#1F1A17]" />
          )}
        </button>
      </div>

      {subTab === "users" ? (
        <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
          {/* Toolbar */}
          <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative w-full lg:w-80">
              <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => {
                  setUserSearch(e.target.value);
                  setUserPage(1);
                }}
                placeholder="Tìm theo họ tên hoặc email..."
                className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <select
                value={roleFilter}
                onChange={(e) => {
                  setRoleFilter(e.target.value);
                  setUserPage(1);
                }}
                className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              >
                <option value="all">Tất cả vai trò</option>
                <option value="couple">Cặp đôi (couple)</option>
                <option value="guest">Khách mời (guest)</option>
                <option value="admin">Quản trị (admin)</option>
              </select>

              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setUserPage(1);
                }}
                className="h-10 px-3.5 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              >
                <option value="all">Tất cả trạng thái</option>
                <option value="active">Đang hoạt động</option>
                <option value="locked">Đã khóa</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                  <th className="py-3.5 px-6">Thành viên</th>
                  <th className="py-3.5 px-4">Gói cước</th>
                  <th className="py-3.5 px-4 text-center">Sự kiện</th>
                  <th className="py-3.5 px-4">Phân quyền (RBAC)</th>
                  <th className="py-3.5 px-4">Trạng thái</th>
                  <th className="py-3.5 px-6 text-right">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
                {usersLoading ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Đang tải danh sách tài khoản...
                    </td>
                  </tr>
                ) : usersData.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                      Không tìm thấy tài khoản nào phù hợp.
                    </td>
                  </tr>
                ) : (
                  usersData.items.map((u) => {
                    const isSelf = currentUser?.id === u.id;
                    const isBusy = updatingUserId === u.id;

                    return (
                      <tr
                        key={u.id}
                        className="hover:bg-[#FCFBF9] transition-colors"
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3.5">
                            <span className="w-9 h-9 rounded-full bg-[#F1ECE5] text-[#4A423C] text-[12px] font-semibold flex items-center justify-center shrink-0">
                              {getInitials(u.full_name)}
                            </span>
                            <div className="min-w-0">
                              <div className="font-medium text-[#1F1A17] flex items-center gap-2">
                                <span className="truncate">{u.full_name}</span>
                                {isSelf && (
                                  <span className="text-[12px] px-2 py-0.5 rounded-full bg-[#F1ECE5] text-[#9F584A] font-medium">
                                    Bạn
                                  </span>
                                )}
                              </div>
                              <div className="text-[13px] text-[#6E645C] truncate">
                                {u.email} · {formatDate(u.created_at)}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-4 px-4">
                          <span className="text-[13px] font-medium text-[#1F1A17]">
                            {u.plan_name}
                          </span>
                        </td>

                        <td className="py-4 px-4 text-center font-mono-num text-[14px] font-medium text-[#1F1A17]">
                          {u.weddingCount}
                        </td>

                        <td className="py-4 px-4">
                          <select
                            disabled={isSelf || isBusy}
                            value={u.role}
                            onChange={(e) =>
                              handleUpdateUser(u, { role: e.target.value })
                            }
                            className="h-9 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-lg text-[#1F1A17] disabled:opacity-45 focus:bg-white focus:outline-none focus:border-[#1F1A17]"
                          >
                            {ROLE_OPTIONS.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                {opt.label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="py-4 px-4">
                          <span
                            className={`inline-flex items-center gap-2 text-[13px] font-medium ${
                              u.is_active ? "text-[#2F6F52]" : "text-rose-700"
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                u.is_active ? "bg-[#2F6F52]" : "bg-rose-500"
                              }`}
                            />
                            {u.is_active ? "Hoạt động" : "Đã khóa"}
                          </span>
                        </td>

                        <td className="py-4 px-6 text-right">
                          <button
                            type="button"
                            disabled={isSelf || isBusy}
                            onClick={() =>
                              handleUpdateUser(u, { is_active: !u.is_active })
                            }
                            className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-[13px] font-medium border transition-all active:scale-[0.98] disabled:opacity-40 cursor-pointer ${
                              u.is_active
                                ? "bg-white text-rose-700 border-[#E7E1D8] hover:bg-rose-50 hover:border-rose-200"
                                : "bg-[#1F1A17] text-white border-[#1F1A17] hover:bg-[#352E2A]"
                            }`}
                          >
                            {u.is_active ? (
                              <>
                                <Lock className="w-3.5 h-3.5" /> Khóa
                              </>
                            ) : (
                              <>
                                <Unlock className="w-3.5 h-3.5" /> Mở khóa
                              </>
                            )}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {usersData.pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-[#EFEAE2] flex items-center justify-between text-[13px] text-[#6E645C]">
              <span>
                Trang {usersData.pagination.page} /{" "}
                {usersData.pagination.totalPages} ({usersData.pagination.total} tài khoản)
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={userPage <= 1}
                  onClick={() => setUserPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={userPage >= usersData.pagination.totalPages}
                  onClick={() => setUserPage((p) => p + 1)}
                  className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      ) : (
        <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
              <input
                type="text"
                value={weddingSearch}
                onChange={(e) => {
                  setWeddingSearch(e.target.value);
                  setWeddingPage(1);
                }}
                placeholder="Tìm tên sự kiện, cô dâu, chú rể, slug..."
                className="w-full h-10 pl-10 pr-4 text-[14px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
              />
            </div>
            <span className="text-[13px] text-[#6E645C]">
              Tổng {weddingsData.pagination.total} sự kiện cưới
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[13px] font-medium text-[#6E645C]">
                  <th className="py-3.5 px-6">Sự kiện đám cưới</th>
                  <th className="py-3.5 px-4">Chủ sở hữu</th>
                  <th className="py-3.5 px-4">Ngày cưới</th>
                  <th className="py-3.5 px-4 text-right">Ngân sách</th>
                  <th className="py-3.5 px-4">Quy mô</th>
                  <th className="py-3.5 px-6 text-right">Thiệp số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1ECE5] text-[14px]">
                {weddingsLoading ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                      <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                      Đang tải danh sách sự kiện cưới...
                    </td>
                  </tr>
                ) : weddingsData.items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                      Không tìm thấy sự kiện cưới nào.
                    </td>
                  </tr>
                ) : (
                  weddingsData.items.map((w) => (
                    <tr
                      key={w.id}
                      className="hover:bg-[#FCFBF9] transition-colors"
                    >
                      <td className="py-4 px-6">
                        <div className="font-medium text-[#1F1A17]">
                          {w.title}
                        </div>
                        <div className="text-[13px] text-[#6E645C]">
                          {[w.groom_name, w.bride_name]
                            .filter(Boolean)
                            .join(" & ") || "Chưa nhập tên cặp đôi"}
                        </div>
                      </td>

                      <td className="py-4 px-4">
                        <div className="text-[14px] text-[#1F1A17]">
                          {w.owner?.full_name}
                        </div>
                        <div className="text-[13px] text-[#6E645C]">
                          {w.owner?.email}
                        </div>
                      </td>

                      <td className="py-4 px-4 font-mono-num text-[13px] text-[#1F1A17]">
                        {formatDate(w.wedding_date)}
                      </td>

                      <td className="py-4 px-4 text-right font-mono-num text-[14px] font-semibold text-[#1F1A17]">
                        {formatVnd(w.total_budget)}
                      </td>

                      <td className="py-4 px-4 font-mono-num text-[13px] text-[#6E645C]">
                        {w.counts?.guests ?? 0} khách · {w.counts?.tasks ?? 0} việc
                      </td>

                      <td className="py-4 px-6 text-right">
                        <a
                          href={`/invitation/${w.slug}`}
                          target="_blank"
                          rel="noreferrer"
                          className={`inline-flex items-center gap-1.5 text-[13px] font-medium hover:underline ${
                            w.is_published
                              ? "text-[#2F6F52]"
                              : "text-[#6E645C]"
                          }`}
                        >
                          <span>
                            {w.is_published ? "Đã xuất bản" : "Bản nháp"}
                          </span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {weddingsData.pagination.totalPages > 1 && (
            <div className="px-6 py-4 border-t border-[#EFEAE2] flex items-center justify-between text-[13px] text-[#6E645C]">
              <span>
                Trang {weddingsData.pagination.page} /{" "}
                {weddingsData.pagination.totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={weddingPage <= 1}
                  onClick={() => setWeddingPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                >
                  Trước
                </button>
                <button
                  type="button"
                  disabled={weddingPage >= weddingsData.pagination.totalPages}
                  onClick={() => setWeddingPage((p) => p + 1)}
                  className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
                >
                  Sau
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
