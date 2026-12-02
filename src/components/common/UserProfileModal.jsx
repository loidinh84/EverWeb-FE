import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Heart,
  KeyRound,
  LogOut,
  ShieldCheck,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Modal from "./Modal";
import useToast from "./Toast/useToast";
import { ROLE_LABELS, ROUTE_PATHS } from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import { extractApiError } from "../../services/api";
import authApi from "../../services/authApi";

export default function UserProfileModal({
  isOpen,
  onClose,
  wedding = null,
}) {
  const { user, logout, refreshUser } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState("account");
  const [draftName, setDraftName] = useState(null);
  const fullName = draftName !== null ? draftName : user?.full_name || "";
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);

  const [showDeleteBox, setShowDeleteBox] = useState(false);
  const [deletePassword, setDeletePassword] = useState("");
  const [deletingAccount, setDeletingAccount] = useState(false);

  const handleClose = () => {
    setDraftName(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowDeleteBox(false);
    setDeletePassword("");
    onClose();
  };

  if (!user) return null;

  const initials = (user?.full_name || user?.email || "U")
    .slice(0, 2)
    .toUpperCase();
  const roleLabel = ROLE_LABELS[user?.role] || user?.role || "Cặp đôi";

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      toast.error("Họ và tên cần ít nhất 2 ký tự");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile({ full_name: fullName.trim() });
      await refreshUser();
      setDraftName(null);
      toast.success(res.message || "Đã cập nhật hồ sơ cá nhân!");
    } catch (error) {
      toast.error(extractApiError(error, "Không thể cập nhật họ tên").message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (!currentPassword || !newPassword) {
      toast.error("Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("Mật khẩu mới cần ít nhất 6 ký tự");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("Mật khẩu xác nhận không khớp");
      return;
    }
    setSavingPassword(true);
    try {
      const res = await authApi.changePassword({
        currentPassword,
        newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success(res?.message || "Đổi mật khẩu thành công!");
    } catch (error) {
      toast.error(extractApiError(error, "Không thể đổi mật khẩu").message);
    } finally {
      setSavingPassword(false);
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (!deletePassword) {
      toast.error("Vui lòng nhập mật khẩu để xác nhận xóa tài khoản");
      return;
    }
    setDeletingAccount(true);
    try {
      await authApi.deleteAccount({ password: deletePassword });
      toast.info("Tài khoản của bạn đã được vô hiệu hóa.");
      onClose();
      await logout({ silent: true });
      navigate(ROUTE_PATHS.LOGIN, { replace: true });
    } catch (error) {
      toast.error(extractApiError(error, "Không thể xóa tài khoản").message);
    } finally {
      setDeletingAccount(false);
    }
  };

  const handleLogout = async () => {
    onClose();
    await logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const handleGoEventHub = () => {
    onClose();
    navigate(ROUTE_PATHS.EVENT_HUB, { state: { wedding } });
  };

  const handleGoSettings = () => {
    onClose();
    navigate(ROUTE_PATHS.EVENT_SETTINGS, { state: { wedding } });
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Thông tin tài khoản" size="md">
      <div className="space-y-5">
        {/* Profile Header Card */}
        <div className="flex items-center gap-4 rounded-2xl border border-[#EAE3DB] bg-[#FAF8F5] p-4">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#3B52DE] text-base font-bold text-white shadow-sm">
            {initials}
            <span className="absolute -bottom-0.5 -right-0.5 flex h-3.5 w-3.5 items-center justify-center rounded-full bg-emerald-500 ring-2 ring-white" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-display truncate text-base font-bold text-[#2C2117]">
                {user?.full_name || "Thành viên EverWeb"}
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B52DE]">
                <ShieldCheck size={12} />
                {roleLabel}
              </span>
            </div>
            <p className="mt-0.5 truncate text-xs text-[#7D6D5E]">{user?.email}</p>
          </div>
        </div>

        {/* Tab Switcher */}
        <div className="flex border-b border-[#EAE3DB] text-xs font-semibold">
          {[
            { key: "account", label: "Thông tin cá nhân" },
            { key: "security", label: "Mật khẩu & Bảo mật" },
            { key: "wedding", label: "Hồ sơ sự kiện" },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`cursor-pointer border-b-2 px-3 pb-2.5 transition ${
                activeTab === tab.key
                  ? "border-[#3B52DE] text-[#3B52DE]"
                  : "border-transparent text-[#8C7A68] hover:text-[#2C2117]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab 1: Account Info */}
        {activeTab === "account" && (
          <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
            <div>
              <label className="mb-1 block font-semibold text-[#2C2117]">
                Họ và tên
              </label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full rounded-xl border border-[#E6DFD3] bg-white px-3.5 py-2.5 text-sm text-[#2C2117] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="rounded-xl border border-[#E6DFD3] bg-stone-50 p-3">
                <p className="text-[11px] font-medium text-[#8C7A68]">
                  Email đăng nhập
                </p>
                <p className="mt-1 truncate font-semibold text-[#2C2117]">
                  {user?.email}
                </p>
              </div>
              <div className="rounded-xl border border-[#E6DFD3] bg-stone-50 p-3">
                <p className="text-[11px] font-medium text-[#8C7A68]">Trạng thái</p>
                <p className="mt-1 flex items-center gap-1.5 font-semibold text-emerald-600">
                  <CheckCircle2 size={13} />
                  Đang hoạt động
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={savingProfile || fullName.trim() === (user?.full_name || "")}
                className="cursor-pointer rounded-full bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {savingProfile ? "Đang lưu..." : "Lưu họ tên"}
              </button>
            </div>
          </form>
        )}

        {/* Tab 2: Security & Password */}
        {activeTab === "security" && (
          <div className="space-y-4 text-xs">
            <form onSubmit={handleChangePassword} className="space-y-3">
              <p className="flex items-center gap-1.5 font-bold text-[#2C2117]">
                <KeyRound size={14} className="text-[#3B52DE]" />
                Đổi mật khẩu đăng nhập
              </p>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Mật khẩu hiện tại"
                className="w-full rounded-xl border border-[#E6DFD3] px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mật khẩu mới (≥ 6 ký tự)"
                  className="w-full rounded-xl border border-[#E6DFD3] px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
                />
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Nhập lại mật khẩu mới"
                  className="w-full rounded-xl border border-[#E6DFD3] px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingPassword}
                  className="cursor-pointer rounded-full bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50"
                >
                  {savingPassword ? "Đang cập nhật..." : "Đổi mật khẩu"}
                </button>
              </div>
            </form>

            {/* Delete Account Danger Section */}
            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-rose-700">
                  <AlertTriangle size={14} />
                  <span className="font-semibold">Vô hiệu hóa / Xóa tài khoản</span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDeleteBox((v) => !v)}
                  className="cursor-pointer text-[11px] font-semibold text-rose-700 underline"
                >
                  {showDeleteBox ? "Ẩn" : "Mở tùy chọn"}
                </button>
              </div>
              {showDeleteBox && (
                <form onSubmit={handleDeleteAccount} className="mt-3 space-y-2.5">
                  <p className="text-[11px] text-rose-700/80">
                    Nhập mật khẩu hiện tại để xác nhận vô hiệu hóa tài khoản EverWeb của bạn.
                  </p>
                  <input
                    type="password"
                    value={deletePassword}
                    onChange={(e) => setDeletePassword(e.target.value)}
                    placeholder="Nhập mật khẩu xác nhận..."
                    className="w-full rounded-lg border border-rose-200 bg-white px-3 py-2 text-xs outline-none focus:border-rose-500"
                  />
                  <button
                    type="submit"
                    disabled={deletingAccount}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    <Trash2 size={13} />
                    {deletingAccount ? "Đang xử lý..." : "Xác nhận xóa tài khoản"}
                  </button>
                </form>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Wedding / Couple Info */}
        {activeTab === "wedding" && (
          <div className="space-y-3 text-xs">
            {wedding ? (
              <div className="space-y-3 rounded-2xl border border-[#E6DFD3] bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold text-rose-600">
                    <Heart size={12} className="fill-rose-500" />
                    Sự kiện đang quản lý
                  </span>
                  <span className="text-[11px] text-[#8C7A68]">
                    {wedding.status === "published" || wedding.status === "active"
                      ? "Đã xuất bản"
                      : "Bản nháp"}
                  </span>
                </div>

                <div>
                  <h4 className="font-display text-base font-bold text-[#2C2117]">
                    {wedding.title ||
                      (wedding.groom_name && wedding.bride_name
                        ? `${wedding.groom_name} & ${wedding.bride_name}`
                        : "Hồ sơ sự kiện cưới")}
                  </h4>
                  <p className="mt-1 text-xs text-[#7D6D5E]">
                    {wedding.wedding_date
                      ? `Ngày cưới: ${new Date(wedding.wedding_date).toLocaleDateString("vi-VN")}`
                      : "Chưa chốt ngày"}
                    {wedding.venue_name ? ` • ${wedding.venue_name}` : ""}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 border-t border-[#F0EAE1] pt-2">
                  <button
                    type="button"
                    onClick={handleGoEventHub}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#3B52DE] px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-[#2F43C2]"
                  >
                    <Sparkles size={13} />
                    Mở trung tâm sự kiện
                  </button>
                  <button
                    type="button"
                    onClick={handleGoSettings}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#E2D9CB] bg-white px-3.5 py-2 text-xs font-semibold text-[#2C2117] hover:border-[#3B52DE]"
                  >
                    Cài đặt sự kiện
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#E2D9CB] bg-[#FAF8F5] p-6 text-center">
                <p className="text-xs text-[#8C7A68]">
                  Chưa có hồ sơ sự kiện cưới nào đang hoạt động.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    navigate(ROUTE_PATHS.CREATE_EVENT);
                  }}
                  className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#3B52DE] px-4 py-2 text-xs font-semibold text-white"
                >
                  Tạo sự kiện ngay
                </button>
              </div>
            )}
          </div>
        )}

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-[#F0EAE1] pt-3">
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
          >
            <LogOut size={14} />
            Đăng xuất
          </button>

          <button
            type="button"
            onClick={handleClose}
            className="cursor-pointer rounded-xl bg-[#2C2117] px-5 py-2 text-xs font-semibold text-white transition hover:bg-black"
          >
            Đóng
          </button>
        </div>
      </div>
    </Modal>
  );
}
