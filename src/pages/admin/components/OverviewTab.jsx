import { useState } from "react";
import { ArrowUpRight } from "lucide-react";

const formatVnd = (amount) =>
  new Intl.NumberFormat("vi-VN").format(Math.round(Number(amount) || 0)) + " đ";

const formatDate = (iso) => {
  if (!iso) return "Chưa đặt ngày";
  try {
    return new Date(iso).toLocaleDateString("vi-VN");
  } catch {
    return "—";
  }
};

const ORDER_STATUS = {
  pending: { label: "Chờ duyệt", dot: "bg-amber-500", text: "text-amber-800" },
  paid: { label: "Đã duyệt", dot: "bg-[#2F6F52]", text: "text-[#2F6F52]" },
  rejected: { label: "Từ chối", dot: "bg-rose-500", text: "text-rose-700" },
};

export default function OverviewTab({ data, loading, onNavigateTab }) {
  const [chartMetric, setChartMetric] = useState("users");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-white border border-[#E7E1D8]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-2xl bg-white border border-[#E7E1D8]" />
          <div className="lg:col-span-4 h-80 rounded-2xl bg-white border border-[#E7E1D8]" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const trend = data?.trend7d || [];
  const systemStatus = data?.systemStatus || { aiChatbotEnabled: true };

  const metricMeta = {
    users: { label: "Tài khoản mới", fill: "#1F1A17" },
    orders: { label: "Đơn VietQR", fill: "#9F584A" },
    aiCalls: { label: "Lượt gọi AI", fill: "#2F6F52" },
  };

  const maxVal = Math.max(1, ...trend.map((d) => Number(d[chartMetric] || 0)));
  const rsvpRate = Number(kpis.rsvpRate || 0);
  const ringRadius = 44;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - rsvpRate / 100);

  const metrics = [
    {
      label: "Tài khoản nền tảng",
      value: (kpis.totalUsers ?? 0).toLocaleString("vi-VN"),
      detail: `${kpis.activeUsers ?? 0} hoạt động · ${kpis.lockedUsers ?? 0} khóa`,
      tab: "users",
    },
    {
      label: "Sự kiện đám cưới",
      value: (kpis.totalWeddings ?? 0).toLocaleString("vi-VN"),
      detail: `${kpis.publishedInvitations ?? 0} thiệp đã xuất bản · ${kpis.totalGuests ?? 0} khách`,
      tab: "users",
    },
    {
      label: "Doanh thu VietQR",
      value: formatVnd(kpis.totalRevenue || 0),
      detail: `${kpis.pendingOrders ?? 0} đơn chờ duyệt · ${kpis.paidOrders ?? 0} đã thu`,
      tab: "orders",
      accent: kpis.pendingOrders > 0,
    },
    {
      label: "Hoạt động trợ lý AI",
      value: (kpis.aiCalls ?? 0).toLocaleString("vi-VN"),
      detail: `${(kpis.aiTotalTokens ?? 0).toLocaleString("vi-VN")} tokens · ${
        systemStatus.aiChatbotEnabled ? "Đang bật" : "Đã tắt"
      }`,
      tab: "ai-ops",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Unified 4-Column KPI Band — Single Clean Surface with Hairline Dividers */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEAE2]">
          {metrics.map((m) => (
            <button
              key={m.label}
              type="button"
              onClick={() => onNavigateTab(m.tab)}
              className="group text-left p-6 sm:p-7 hover:bg-[#FCFBF9] transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-medium text-[#6E645C]">
                  {m.label}
                </span>
                <ArrowUpRight className="w-4 h-4 text-[#B5AAA0] group-hover:text-[#1F1A17] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
              </div>

              <div
                className={`mt-3 font-mono-num text-[28px] sm:text-[32px] font-semibold tracking-tight leading-none ${
                  m.accent ? "text-[#9F584A]" : "text-[#1F1A17]"
                }`}
              >
                {m.value}
              </div>

              <p className="mt-3 text-[13px] text-[#6E645C] truncate">
                {m.detail}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Main Analytics Row: 8 cols Chart + 4 cols RSVP Ring & System Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Activity Chart */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-8 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#EFEAE2]">
            <div>
              <h2 className="text-[19px] font-semibold text-[#1F1A17] tracking-tight">
                Nhịp độ 7 ngày gần nhất
              </h2>
              <p className="text-[14px] text-[#6E645C] mt-0.5">
                Phân bố hoạt động theo ngày trên toàn hệ thống
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-[#F5F1EC] p-1 self-start sm:self-auto">
              {Object.entries(metricMeta).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`px-3.5 py-1.5 rounded-lg text-[13px] font-medium transition-all cursor-pointer ${
                    chartMetric === key
                      ? "bg-white text-[#1F1A17] shadow-2xs"
                      : "text-[#6E645C] hover:text-[#1F1A17]"
                  }`}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-8 relative">
            {/* Subtle horizontal reference lines */}
            <div className="absolute inset-x-0 top-0 bottom-8 flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3].map((line) => (
                <div
                  key={line}
                  className="w-full border-t border-dashed border-[#EFEAE2]"
                />
              ))}
            </div>

            <div className="relative grid grid-cols-7 gap-3 sm:gap-5 items-end h-52 pt-4">
              {trend.map((day, idx) => {
                const val = Number(day[chartMetric] || 0);
                const heightPct = val === 0 ? 4 : Math.max(10, Math.round((val / maxVal) * 100));
                const isHovered = hoveredIdx === idx;

                return (
                  <div
                    key={day.key}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="flex flex-col items-center justify-end h-full gap-2.5 cursor-default"
                  >
                    <span
                      className={`font-mono-num text-[13px] transition-colors ${
                        isHovered || val > 0
                          ? "text-[#1F1A17] font-semibold"
                          : "text-[#A69B91]"
                      }`}
                    >
                      {val}
                    </span>
                    <div className="w-full max-w-[44px] h-36 flex items-end justify-center">
                      <div
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            val === 0 ? "#EAE4DC" : metricMeta[chartMetric].fill,
                        }}
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          isHovered ? "opacity-100 scale-x-105" : "opacity-90"
                        }`}
                      />
                    </div>
                    <span className="font-mono-num text-[13px] text-[#6E645C]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* RSVP Ring + System Health */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <h2 className="text-[19px] font-semibold text-[#1F1A17] tracking-tight">
              Phản hồi khách mời
            </h2>
            <p className="text-[14px] text-[#6E645C] mt-0.5">
              Tỉ lệ xác nhận RSVP toàn nền tảng
            </p>

            {/* Clean SVG Ring Gauge */}
            <div className="my-6 flex items-center gap-6">
              <div className="relative w-28 h-28 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 104 104">
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="#F0EAE2"
                    strokeWidth="9"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="#2F6F52"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono-num text-xl font-semibold text-[#1F1A17]">
                    {rsvpRate}%
                  </span>
                  <span className="text-[12px] text-[#7A6F66]">RSVP</span>
                </div>
              </div>

              <div className="flex-1 space-y-2.5 text-[14px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#2F6F52]" />
                    Tham dự
                  </span>
                  <span className="font-mono-num font-semibold text-[#1F1A17]">
                    {kpis.rsvpAttending ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#9F584A]" />
                    Từ chối
                  </span>
                  <span className="font-mono-num font-semibold text-[#1F1A17]">
                    {kpis.rsvpDeclined ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#D8CFC5]" />
                    Chờ hồi đáp
                  </span>
                  <span className="font-mono-num font-semibold text-[#6E645C]">
                    {kpis.rsvpPending ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#EFEAE2] space-y-3 text-[14px]">
            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">Trợ lý AI toàn hệ thống</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  systemStatus.aiChatbotEnabled
                    ? "text-[#2F6F52]"
                    : "text-rose-700"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    systemStatus.aiChatbotEnabled
                      ? "bg-[#2F6F52]"
                      : "bg-rose-600"
                  }`}
                />
                {systemStatus.aiChatbotEnabled ? "Đang hoạt động" : "Tạm khóa"}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">Quản trị viên (Admin)</span>
              <span className="font-mono-num font-semibold text-[#1F1A17]">
                {kpis.adminCount ?? 0} tài khoản
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">Ảnh báo cáo chờ duyệt</span>
              <button
                type="button"
                onClick={() => onNavigateTab("moderation")}
                className={`font-mono-num font-semibold cursor-pointer hover:underline ${
                  (kpis.openPhotoReports || 0) > 0
                    ? "text-[#9F584A]"
                    : "text-[#1F1A17]"
                }`}
              >
                {kpis.openPhotoReports ?? 0} báo cáo
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Feed: Latest Orders & Active Weddings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Latest Orders */}
        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-8">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFEAE2]">
            <h3 className="text-[18px] font-semibold text-[#1F1A17]">
              Đơn nâng cấp VietQR mới nhất
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("orders")}
              className="text-[13px] font-medium text-[#9F584A] hover:underline cursor-pointer"
            >
              Mở hàng đợi duyệt
            </button>
          </div>

          {(data?.latestOrders || []).length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[#7A6F66]">
              Chưa có đơn nâng cấp gói cước nào.
            </p>
          ) : (
            <div className="divide-y divide-[#F1ECE5]">
              {data.latestOrders.map((order) => {
                const st = ORDER_STATUS[order.status] || ORDER_STATUS.pending;
                return (
                  <div
                    key={order.id}
                    className="py-4 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono-num text-[14px] font-semibold text-[#1F1A17]">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1.5 text-[13px] font-medium ${st.text}`}
                        >
                          <span className={`w-1.5 h-1.5 rounded-full ${st.dot}`} />
                          {st.label}
                        </span>
                      </div>
                      <p className="text-[13px] text-[#6E645C] truncate mt-0.5">
                        {order.user?.full_name || "Người dùng"} · {order.plan_name}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-mono-num text-[14px] font-semibold text-[#1F1A17]">
                        {formatVnd(order.final_amount)}
                      </div>
                      <div className="text-[13px] text-[#8C8178]">
                        {formatDate(order.created_at)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Weddings */}
        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-8">
          <div className="flex items-center justify-between pb-4 border-b border-[#EFEAE2]">
            <h3 className="text-[18px] font-semibold text-[#1F1A17]">
              Sự kiện đám cưới gần đây
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("users")}
              className="text-[13px] font-medium text-[#9F584A] hover:underline cursor-pointer"
            >
              Xem toàn bộ sự kiện
            </button>
          </div>

          {(data?.latestWeddings || []).length === 0 ? (
            <p className="py-10 text-center text-[14px] text-[#7A6F66]">
              Chưa có sự kiện đám cưới nào được tạo.
            </p>
          ) : (
            <div className="divide-y divide-[#F1ECE5]">
              {data.latestWeddings.map((w) => (
                <div
                  key={w.id}
                  className="py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-medium text-[#1F1A17] truncate">
                      {w.title}
                    </div>
                    <p className="text-[13px] text-[#6E645C] truncate mt-0.5">
                      {w.owner?.full_name || w.owner?.email} · /{w.slug}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-mono-num text-[13px] font-medium text-[#1F1A17]">
                      {w.guestCount} khách · {w.taskCount} việc
                    </div>
                    <div className="text-[13px] text-[#8C8178]">
                      {formatDate(w.wedding_date)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
