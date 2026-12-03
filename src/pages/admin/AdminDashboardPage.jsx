import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  Bot,
  CreditCard,
  FileClock,
  Home,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";
import { useToast } from "../../components/common";
import {
  ADMIN_ALLOWED_ROLES,
  ROUTE_PATHS,
} from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import adminApi from "../../services/adminApi";
import { extractApiError } from "../../services/api";
import authApi from "../../services/authApi";
import AiOpsTab from "./components/AiOpsTab";
import AuditLogsTab from "./components/AuditLogsTab";
import MasterDataTab from "./components/MasterDataTab";
import ModerationTab from "./components/ModerationTab";
import OrdersTab from "./components/OrdersTab";
import OverviewTab from "./components/OverviewTab";
import UsersWeddingsTab from "./components/UsersWeddingsTab";

const NAV_ITEMS = [
  {
    id: "overview",
    label: "Tổng quan",
    title: "Tổng quan nền tảng",
    description:
      "Theo dõi tăng trưởng người dùng, tiến độ xác nhận RSVP, doanh thu VietQR và trạng thái vận hành AI.",
    icon: LayoutDashboard,
  },
  {
    id: "orders",
    label: "Đơn VietQR",
    title: "Đối soát & duyệt đơn VietQR",
    description:
      "Kiểm tra mã chuyển khoản ngân hàng và kích hoạt gói Pro hoặc VIP cho các cặp đôi.",
    icon: CreditCard,
  },
  {
    id: "ai-ops",
    label: "Vận hành AI",
    title: "Trung tâm vận hành AI",
    description:
      "Điều khiển công tắc khẩn cấp Kill-Switch, định mức chi phí LLM, nhật ký Tool Calling và kho tri thức RAG.",
    icon: Bot,
  },
  {
    id: "users",
    label: "Tài khoản",
    title: "Tài khoản & sự kiện cưới",
    description:
      "Quản trị vai trò RBAC, trạng thái hoạt động tài khoản và kiểm tra các thiệp cưới đang xuất bản.",
    icon: Users,
  },
  {
    id: "moderation",
    label: "Kiểm duyệt",
    title: "Kiểm duyệt ảnh & hộp thư phản hồi",
    description:
      "Xử lý ảnh khách mời bị báo cáo vi phạm và theo dõi góp ý gửi về từ các cặp đôi.",
    icon: ShieldAlert,
  },
  {
    id: "audit",
    label: "Nhật ký",
    title: "Nhật ký hệ thống (Audit Logs)",
    description:
      "Tra cứu lịch sử thay đổi phân quyền, duyệt giao dịch, kiểm duyệt nội dung và đối chiếu dữ liệu trước/sau.",
    icon: FileClock,
  },
  {
    id: "master-data",
    label: "Cấu hình",
    title: "Dữ liệu nền & cấu hình hệ thống",
    description:
      "Quản trị kho mẫu thiệp cưới, khung ngân sách gợi ý, bộ mẫu checklist, danh mục dịch vụ và tham số toàn cục.",
    icon: Settings2,
  },
];

function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("overview");
  const [overviewData, setOverviewData] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const [verification, setVerification] = useState({
    status: "checking",
    verifiedEmail: "",
  });

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await adminApi.getOverview();
      setOverviewData(data);
    } catch (err) {
      if (err?.response?.status !== 403) {
        toast.error(
          extractApiError(err, "Không thể tải dữ liệu tổng quan hệ thống.").message
        );
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let cancelled = false;

    authApi
      .checkAdminAccess()
      .then((data) => {
        if (cancelled) return;
        setVerification({
          status: "verified",
          verifiedEmail: data?.user?.email || user?.email || "",
        });
        loadOverview();
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 403) {
          navigate(ROUTE_PATHS.UNAUTHORIZED, {
            replace: true,
            state: {
              from: location,
              requiredRoles: ADMIN_ALLOWED_ROLES,
              currentRole: user?.role || null,
            },
          });
          return;
        }
        const parsed = extractApiError(
          error,
          "Không thể kiểm tra quyền quản trị với máy chủ."
        );
        setVerification({
          status: "error",
          verifiedEmail: "",
        });
        toast.error(parsed.message);
        setOverviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, location, user?.email, user?.role, loadOverview, toast]);

  const handleLogout = () => {
    logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const currentNav =
    NAV_ITEMS.find((item) => item.id === activeTab) || NAV_ITEMS[0];
  const pendingOrdersCount = overviewData?.kpis?.pendingOrders || 0;
  const openModerationCount =
    (overviewData?.kpis?.openPhotoReports || 0) +
    (overviewData?.kpis?.openFeedbacks || 0);
  const aiDisabled = overviewData?.systemStatus?.aiChatbotEnabled === false;

  return (
    <div className="min-h-screen bg-[#F7F5F2] text-[#1F1A17] flex flex-col antialiased">
      {/* Top Navigation Bar — Fixed Height, Crisp Hairline, Equal Content Edges */}
      <header className="sticky top-0 z-30 bg-white border-b border-[#E7E1D8]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-4">
          {/* Left: Brand Identity */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <span className="font-display italic font-bold text-2xl tracking-tight text-[#1F1A17]">
                .EverWeb
              </span>
              <span className="h-4 w-px bg-[#DFD8CE]" />
              <span className="text-[13px] font-medium text-[#7A6F66] group-hover:text-[#1F1A17] transition-colors">
                Quản trị
              </span>
            </button>
          </div>

          {/* Center: Desktop Primary Top Nav (2px bottom active indicator) */}
          <nav
            aria-label="Điều hướng quản trị"
            className="hidden xl:flex items-center h-full gap-0.5"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative h-full inline-flex items-center gap-2 px-3.5 text-[14px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "text-[#1F1A17]"
                      : "text-[#6E645C] hover:text-[#1F1A17]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" strokeWidth={isActive ? 2 : 1.75} />
                  <span>{item.label}</span>

                  {item.id === "orders" && pendingOrdersCount > 0 && (
                    <span className="font-mono-num text-[12px] leading-none px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white font-medium">
                      {pendingOrdersCount}
                    </span>
                  )}

                  {item.id === "moderation" && openModerationCount > 0 && (
                    <span className="font-mono-num text-[12px] leading-none px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white font-medium">
                      {openModerationCount}
                    </span>
                  )}

                  {item.id === "ai-ops" && (
                    <span
                      title={aiDisabled ? "AI đang tạm tắt" : "AI đang hoạt động"}
                      className={`w-2 h-2 rounded-full ${
                        aiDisabled ? "bg-rose-500" : "bg-[#2F6F52]"
                      }`}
                    />
                  )}

                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#1F1A17] rounded-t-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right: Live Verification + Profile + Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <div
              className="hidden xl:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F7F5F2] border border-[#E7E1D8] text-[13px] text-[#5C534C]"
              title={verification.verifiedEmail || user?.email}
            >
              <span
                className={`w-2 h-2 rounded-full ${
                  verification.status === "verified"
                    ? "bg-[#2F6F52]"
                    : verification.status === "error"
                    ? "bg-rose-500"
                    : "bg-amber-500"
                }`}
              />
              <span className="max-w-[140px] truncate font-medium text-[#1F1A17]">
                {user?.full_name || "Admin"}
              </span>
            </div>

            <div className="xl:hidden w-8 h-8 rounded-full bg-[#1F1A17] text-[#FAF8F5] text-xs font-semibold flex items-center justify-center">
              {getInitials(user?.full_name || "Admin")}
            </div>

            <button
              type="button"
              onClick={() => navigate(ROUTE_PATHS.HOME)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-[13px] font-medium text-[#5C534C] hover:text-[#1F1A17] hover:bg-[#F4F0EA] transition-colors cursor-pointer"
              title="Về trang chủ"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Trang chủ</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center h-9 w-9 rounded-lg text-[#6E645C] hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer"
              title="Đăng xuất"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile & Tablet Horizontal Tab Strip */}
        <div className="xl:hidden border-t border-[#EFEAE2] bg-white overflow-x-auto">
          <div className="flex items-center px-4 gap-1 min-w-max">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                    isActive ? "text-[#1F1A17]" : "text-[#6E645C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.id === "orders" && pendingOrdersCount > 0 && (
                    <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white">
                      {pendingOrdersCount}
                    </span>
                  )}
                  {item.id === "moderation" && openModerationCount > 0 && (
                    <span className="font-mono-num text-[11px] px-1.5 py-0.5 rounded-full bg-[#9F584A] text-white">
                      {openModerationCount}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#1F1A17]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content Area — Strict Equal Left/Right Edges */}
      <main className="flex-1 w-full max-w-[1320px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {/* Editorial Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl sm:text-[40px] font-semibold tracking-tight leading-[1.12] text-[#1F1A17]">
              {currentNav.title}
            </h1>
            <p className="mt-2 text-[15px] text-[#5C534C] leading-relaxed">
              {currentNav.description}
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-end shrink-0">
            <button
              type="button"
              onClick={loadOverview}
              disabled={overviewLoading}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-[14px] font-medium bg-white border border-[#DED7CD] text-[#1F1A17] hover:bg-[#FAF8F5] hover:border-[#C9BFB2] active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#6E645C] ${
                  overviewLoading ? "animate-spin" : ""
                }`}
              />
              <span>Làm mới dữ liệu</span>
            </button>
          </div>
        </div>

        {/* Active View */}
        <div className="ew-fade-in">
          {activeTab === "overview" && (
            <OverviewTab
              data={overviewData}
              loading={overviewLoading}
              onNavigateTab={setActiveTab}
            />
          )}

          {activeTab === "orders" && (
            <OrdersTab onOrderChanged={loadOverview} />
          )}

          {activeTab === "ai-ops" && (
            <AiOpsTab onAiSettingsChanged={loadOverview} />
          )}

          {activeTab === "users" && (
            <UsersWeddingsTab onDataChanged={loadOverview} />
          )}

          {activeTab === "moderation" && (
            <ModerationTab onModerationChanged={loadOverview} />
          )}

          {activeTab === "audit" && <AuditLogsTab />}

          {activeTab === "master-data" && (
            <MasterDataTab onSettingsChanged={loadOverview} />
          )}
        </div>
      </main>
    </div>
  );
}
