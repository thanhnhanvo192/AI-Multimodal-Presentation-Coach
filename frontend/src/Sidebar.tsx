import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { BrandLogo } from "./components/common";
import { presentationService } from "./services";
import { getStoredSessions } from "./mocks/mockHistory";
import {
  IconDashboard,
  IconUpload,
  IconHistory,
  IconUsers,
  IconConfig,
  IconLogs,
  IconSettings,
} from "./components/icons";

export type UserRole = "student" | "admin";

interface SidebarProps {
  userRole: UserRole;
  activeItem: string;
  onNav: (id: string) => void;
  onLogout?: () => void;
}

const STUDENT_NAV = [
  { id: "dashboard", label: "Bảng điều khiển", Icon: IconDashboard },
  { id: "upload", label: "Tải Video Lên", Icon: IconUpload },
  { id: "history", label: "Lịch sử", Icon: IconHistory },
  { id: "settings", label: "Cài đặt", Icon: IconSettings },
];

const ADMIN_NAV = [
  { id: "dashboard", label: "Bảng điều khiển", Icon: IconDashboard },
  { id: "users", label: "Người dùng", Icon: IconUsers },
  { id: "config", label: "Cấu hình hệ thống", Icon: IconConfig },
  { id: "logs", label: "Nhật ký máy chủ", Icon: IconLogs },
  { id: "settings", label: "Cài đặt", Icon: IconSettings },
];

export default function Sidebar({ userRole, activeItem, onNav, onLogout }: SidebarProps) {
  const navigate = useNavigate();
  const { currentUser, logout } = useAuth();
  const isAdmin = userRole === "admin";
  const navItems = isAdmin ? ADMIN_NAV : STUDENT_NAV;

  const displayName = currentUser?.name || (isAdmin ? "System Administrator" : "Diễn giả");
  const displayAvatar = currentUser?.avatarText || (isAdmin ? "SA" : "DG");
  const displayRoleLabel = (currentUser?.role || userRole) === "admin" ? "Quản trị viên" : "Thành viên";

  const LEVEL_TIERS = [
    {
      level: 1,
      title: "Khởi thanh",
      minSessions: 0,
      minScore: 0,
      color: "#64748B",
      bg: "#F1F5F9",
      border: "#CBD5E1",
      track: "#E2E8F0",
    },
    {
      level: 2,
      title: "Vững nhịp",
      minSessions: 3,
      minScore: 60,
      color: "#0284C7",
      bg: "#F0F9FF",
      border: "#BAE6FD",
      track: "#E0F2FE",
    },
    {
      level: 3,
      title: "Sắc lời",
      minSessions: 5,
      minScore: 70,
      color: "#176B4B",
      bg: "#EDF8F2",
      border: "#BFE6D2",
      track: "#D6EFE1",
    },
    {
      level: 4,
      title: "Tỏa sáng",
      minSessions: 8,
      minScore: 75,
      color: "#D97706",
      bg: "#FFFBEB",
      border: "#FDE68A",
      track: "#FEF3C7",
    },
    {
      level: 5,
      title: "Bản lĩnh",
      minSessions: 12,
      minScore: 80,
      color: "#7C3AED",
      bg: "#F5F3FF",
      border: "#DDD6FE",
      track: "#EDE9FE",
    },
    {
      level: 6,
      title: "Chủ sân khấu",
      minSessions: 15,
      minScore: 85,
      color: "#BE123C",
      bg: "#FFF1F2",
      border: "#FECDD3",
      track: "#FFE4E6",
    },
  ];

  const [completedScores, setCompletedScores] = useState<number[]>(() =>
    getStoredSessions().map((s) => s.score)
  );
  const [showLevelInfo, setShowLevelInfo] = useState(false);

  useEffect(() => {
    if (isAdmin) return;
    let alive = true;
    presentationService
      .getHistory()
      .then((items) => {
        if (!alive || !Array.isArray(items)) return;
        const scores = items
          .filter((it) => it.status === "COMPLETED" && typeof it.total_score === "number")
          .map((it) => Math.round(it.total_score as number));
        setCompletedScores(scores);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [isAdmin]);

  const countQualified = (minScore: number) =>
    completedScores.filter((sc) => sc >= minScore).length;

  // Xác định cấp bậc cao nhất thỏa mãn điều kiện (số phiên >= minSessions có điểm >= minScore)
  let currentTierIdx = 0;
  for (let i = LEVEL_TIERS.length - 1; i >= 0; i--) {
    const t = LEVEL_TIERS[i];
    if (countQualified(t.minScore) >= t.minSessions) {
      currentTierIdx = i;
      break;
    }
  }

  const currentTier = LEVEL_TIERS[currentTierIdx];
  const nextTier = LEVEL_TIERS[currentTierIdx + 1] || null;
  const level = currentTier.level;
  const levelTitle = currentTier.title;
  const qualifiedForNext = nextTier ? countQualified(nextTier.minScore) : currentTier.minSessions;
  const targetForNext = nextTier ? nextTier.minSessions : currentTier.minSessions;
  const remaining = nextTier ? Math.max(0, nextTier.minSessions - qualifiedForNext) : 0;
  const pct = nextTier
    ? Math.min(100, Math.round((qualifiedForNext / nextTier.minSessions) * 100))
    : 100;

  const handleLogout = () => {
    if (onLogout) {
      onLogout();
    } else {
      logout();
      navigate("/login");
    }
  };

  return (
    <aside className="relative overflow-hidden w-16 md:w-60 flex-shrink-0 bg-white border-r border-[#DCE5DF] flex flex-col py-6 px-2 md:px-4 gap-2 transition-all">
      {/* Subtle rolling pastel hills at bottom of sidebar */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-56 overflow-hidden opacity-90 z-0"
      >
        <svg viewBox="0 0 240 224" className="w-full h-full" preserveAspectRatio="none">
          <path
            d="M-20,224 L-20,130 C30,85 95,92 150,118 C195,140 225,112 260,96 L260,224 Z"
            fill="#eef8f2"
          />
          <path
            d="M-15,224 L-15,152 C45,115 110,132 170,108 C205,94 230,104 255,118 L255,224 Z"
            fill="#e3f4ea"
            opacity="0.65"
          />
        </svg>
      </div>
      {/* Logo */}
      <div className="relative z-10 flex items-center justify-center md:justify-start px-1 md:px-2 mb-5">
        <BrandLogo height={38} iconOnly className="md:hidden" />
        <BrandLogo height={40} className="hidden md:inline-flex" />
      </div>

      {/* Compact Level & XP Bar with click-to-view progression */}
      <div className="relative z-20 px-1 md:px-2 mb-3">
        {isAdmin ? (
          <div className="flex justify-center md:justify-start">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold tracking-wide px-2.5 md:px-3 py-1 rounded-full bg-[#F5F7F6] text-[#24312B] border border-[#DCE5DF]">
              <span className="w-1.5 h-1.5 rounded-full flex-shrink-0 bg-[#69766F]" />
              <span className="hidden md:inline">Bảng quản trị</span>
            </span>
          </div>
        ) : (
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowLevelInfo((v) => !v)}
              title={
                nextTier
                  ? `Lv.${level} · ${levelTitle} (${qualifiedForNext}/${targetForNext} phiên ≥ ${nextTier.minScore}đ)`
                  : `Lv.${level} · ${levelTitle} (Cấp tối đa)`
              }
              className="w-full rounded-xl border px-2.5 py-2 transition-all text-left cursor-pointer hover:brightness-[0.98]"
              style={{
                backgroundColor: currentTier.bg,
                borderColor: currentTier.border,
              }}
            >
              <div className="flex items-center justify-center md:justify-between gap-1.5">
                <span
                  className="text-[11.5px] font-bold truncate"
                  style={{ color: currentTier.color }}
                >
                  <span className="md:hidden">Lv.{level}</span>
                  <span className="hidden md:inline">
                    Lv.{level} · {levelTitle}
                  </span>
                </span>
                <span className="hidden md:inline text-[11px] font-semibold text-[#54645c] tabular-nums flex-shrink-0">
                  {nextTier ? `${qualifiedForNext}/${targetForNext}` : "MAX"}
                </span>
              </div>
              <div
                className="hidden md:block mt-1.5 h-1.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: currentTier.track }}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${Math.max(8, pct)}%`,
                    backgroundColor: currentTier.color,
                  }}
                />
              </div>
            </button>

            {showLevelInfo && (
              <div
                className="hidden md:block absolute left-0 right-0 top-full mt-2 bg-white border border-[#d7e8df] rounded-2xl p-3 space-y-2.5 z-40 toast-enter"
                style={{ boxShadow: "0 16px 32px -12px rgba(17, 36, 30, 0.18)" }}
              >
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-bold text-[#11241E]">Lộ trình cấp bậc</span>
                  <button
                    type="button"
                    onClick={() => setShowLevelInfo(false)}
                    aria-label="Đóng"
                    className="text-[#75817b] hover:text-[#11241E] cursor-pointer px-1"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-[11.5px] text-[#54645c] leading-snug">
                  {nextTier
                    ? `Đạt thêm ${remaining} phiên ≥ ${nextTier.minScore}đ để lên Lv.${nextTier.level} · ${nextTier.title}.`
                    : "Bạn đã đạt cấp bậc cao nhất!"}
                </p>

                <div className="space-y-1 pt-1 border-t border-[#edf3ef]">
                  {LEVEL_TIERS.map((t) => {
                    const reached = level >= t.level;
                    const isCurrent = level === t.level;
                    return (
                      <div
                        key={t.level}
                        className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg text-[11px]"
                        style={{
                          backgroundColor: isCurrent ? t.bg : "transparent",
                          color: reached ? t.color : "#8a9790",
                          fontWeight: isCurrent ? 700 : reached ? 600 : 500,
                        }}
                      >
                        <span className="inline-flex items-center gap-1.5 truncate">
                          <span
                            className="w-2 h-2 rounded-full flex-shrink-0"
                            style={{
                              backgroundColor: t.color,
                              opacity: reached ? 1 : 0.35,
                            }}
                          />
                          <span className="truncate">
                            Lv.{t.level} · {t.title}
                          </span>
                        </span>
                        <span className="tabular-nums whitespace-nowrap flex-shrink-0">
                          {reached
                            ? "✓"
                            : `${t.minSessions}p ≥${t.minScore}đ`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Nav links */}
      <nav className="relative z-10 flex flex-col gap-1 flex-1">
        {navItems.map(({ id, label, Icon }) => {
          const active = id === activeItem;
          return (
            <button
              key={id}
              onClick={() => onNav(id)}
              title={label}
              className={`nav-link flex items-center justify-center md:justify-start gap-3 px-2 md:px-3 py-2.5 rounded-xl text-[13.5px] font-medium text-left w-full transition-colors ${
                active
                  ? "bg-[#E8F1EB] text-[#276749] font-semibold"
                  : "text-[#69766F] hover:bg-[#F5F7F6] hover:text-[#24312B]"
              }`}
            >
              <div className="flex-shrink-0">
                <Icon active={active} />
              </div>
              <span className="hidden md:inline truncate">{label}</span>
              {active && (
                <span className="hidden md:inline ml-auto w-1.5 h-1.5 rounded-full bg-[#276749] flex-shrink-0" />
              )}
            </button>
          );
        })}
      </nav>

      {/* User profile & Logout */}
      <div className="relative z-10 pt-4 border-t border-[#DCE5DF]/80 flex flex-col md:flex-row items-center justify-center md:justify-between px-1 md:px-2 gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div
            className={`w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 overflow-hidden ${
              isAdmin ? "bg-[#24312B] text-white" : "bg-[#276749] text-white"
            }`}
          >
            {currentUser?.avatarUrl ? (
              <img
                src={currentUser.avatarUrl}
                alt={displayName}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-white text-[11.5px] font-bold">
                {displayAvatar}
              </span>
            )}
          </div>
          <div className="hidden md:block min-w-0">
            <p className="text-[13px] font-semibold text-[#24312B] truncate" title={displayName}>
              {displayName}
            </p>
            <p className="text-[11.5px] text-[#69766F] truncate">
              {displayRoleLabel}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          title="Đăng xuất"
          aria-label="Đăng xuất"
          className="p-1.5 rounded-lg text-[#69766F] hover:text-[#24312B] hover:bg-[#F5F7F6] transition-colors flex-shrink-0"
        >
          <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
            <path
              d="M6 13H3.5a1.5 1.5 0 0 1-1.5-1.5v-7A1.5 1.5 0 0 1 3.5 3H6"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
            <path
              d="M10.5 11l3-3-3-3"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M13.5 8H5.5"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>
    </aside>
  );
}
