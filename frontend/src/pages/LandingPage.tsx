import { useState } from "react";
import { BrandLogo } from "../components/common";
import { StageBackdrop } from "../components/common/StageBackdrop";
import { ParticleLogoCanvas } from "../components/common/ParticleLogoCanvas";
import { getScoreTheme } from "../utils/scoreTheme";

function ArrowRight() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12h14M13 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

interface DemoScenario {
  id: string;
  label: string;
  duration: string;
  score: number;
  grade: string;
  wpm: number;
  fillers: number;
  gaze: number;
  metrics: { label: string; value: number }[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "academic",
    label: "Bảo vệ đồ án",
    duration: "04:32",
    score: 88,
    grade: "A",
    wpm: 148,
    fillers: 2,
    gaze: 91,
    metrics: [
      { label: "Giao tiếp mắt", value: 91 },
      { label: "Tốc độ nói", value: 86 },
      { label: "Biểu cảm & Tư thế", value: 84 },
      { label: "Hạn chế từ đệm", value: 92 },
    ],
  },
  {
    id: "pitching",
    label: "Gọi vốn",
    duration: "03:15",
    score: 66,
    grade: "B",
    wpm: 174,
    fillers: 6,
    gaze: 76,
    metrics: [
      { label: "Giao tiếp mắt", value: 76 },
      { label: "Tốc độ nói", value: 58 },
      { label: "Biểu cảm & Tư thế", value: 72 },
      { label: "Hạn chế từ đệm", value: 60 },
    ],
  },
  {
    id: "interview",
    label: "Hùng biện",
    duration: "02:48",
    score: 44,
    grade: "C",
    wpm: 192,
    fillers: 11,
    gaze: 42,
    metrics: [
      { label: "Giao tiếp mắt", value: 42 },
      { label: "Tốc độ nói", value: 48 },
      { label: "Biểu cảm & Tư thế", value: 55 },
      { label: "Hạn chế từ đệm", value: 36 },
    ],
  },
];

function LivePreviewRing({ score }: { score: number }) {
  const theme = getScoreTheme(score);
  const R = 42;
  const sw = 6.5;
  const circ = 2 * Math.PI * (R - sw / 2);
  const dash = (score / 100) * circ;

  return (
    <div className="relative flex-shrink-0 flex items-center justify-center">
      <div
        aria-hidden="true"
        className="absolute inset-0 rounded-full animate-score-halo pointer-events-none"
        style={{ background: `radial-gradient(circle, ${theme.glowRgba} 0%, transparent 70%)` }}
      />
      <svg width={R * 2} height={R * 2} viewBox={`0 0 ${R * 2} ${R * 2}`} className="-rotate-90 relative z-10">
        <circle cx={R} cy={R} r={R - sw / 2} fill="none" stroke={theme.softBg} strokeWidth={sw} />
        <circle
          cx={R}
          cy={R}
          r={R - sw / 2}
          fill="none"
          stroke={theme.hex}
          strokeWidth={sw}
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
          style={{ transition: "stroke-dasharray 0.65s cubic-bezier(0.22, 1, 0.36, 1), stroke 0.35s ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center z-20">
        <span className="text-[22px] font-extrabold leading-none tabular-nums" style={{ color: theme.textHex }}>
          {score}
        </span>
        <span className="text-[10px] font-semibold text-[#68766f] mt-0.5">/ 100</span>
      </div>
    </div>
  );
}

interface LandingPageProps {
  onLogin: () => void;
  onSignUp: () => void;
  onAdmin: () => void;
}

export default function LandingPage({ onLogin, onSignUp }: LandingPageProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);

  const activeScenario = DEMO_SCENARIOS[activeIdx];
  const scoreTheme = getScoreTheme(activeScenario.score);

  const pillars = [
    {
      title: "Theo dõi ánh mắt & tư thế",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      ),
    },
    {
      title: "Bóc băng & bắt từ đệm tiếng Việt",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" />
          <path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3" />
        </svg>
      ),
    },
    {
      title: "Đo nhịp độ nói & năng lượng giọng",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 12h3l3-8 4 16 3-8h5" />
        </svg>
      ),
    },
    {
      title: "Báo cáo trực quan theo mốc giây",
      icon: (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 3v18h18" />
          <path d="m19 9-5 5-4-4-3 3" />
        </svg>
      ),
    },
  ];

  return (
    <div className="min-h-screen stage-backdrop relative flex flex-col overflow-x-hidden text-[#11241E]">
      <StageBackdrop />

      {/* Navigation */}
      <nav className="sticky top-0 z-50 bg-white/75 backdrop-blur-md border-b border-[#e2eee7]">
        <div className="max-w-[1320px] mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between">
          <BrandLogo height={36} className="group" />

          <div className="hidden md:flex items-center gap-4">
            <button
              type="button"
              onClick={onLogin}
              className="px-4 py-2 rounded-full text-[13.5px] font-semibold text-[#11241E] hover:bg-[#edf7f1] transition-colors cursor-pointer"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={onSignUp}
              className="btn-shine inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#176b4b] hover:bg-[#13573d] text-white text-[13.5px] font-semibold transition-colors cursor-pointer"
            >
              <span>Bắt đầu ngay</span>
              <ArrowRight />
            </button>
          </div>

          <button
            type="button"
            className="md:hidden p-2 rounded-xl text-[#54645c] hover:bg-[#edf7f1]"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Mở menu"
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#e5eee9] bg-white px-5 py-4 space-y-2.5">
            <button
              type="button"
              onClick={onLogin}
              className="w-full h-11 rounded-full border border-[#dce6e0] text-[14px] font-semibold text-[#11241E]"
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={onSignUp}
              className="w-full h-11 rounded-full bg-[#11241E] text-white text-[14px] font-semibold"
            >
              Bắt đầu ngay
            </button>
          </div>
        )}
      </nav>

      {/* HERO: Interactive Particle Logo Centerpiece */}
      <section className="relative z-10 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pt-6 pb-10 lg:min-h-[calc(100vh-70px)] flex items-center">
        <div className="grid lg:grid-cols-12 gap-6 xl:gap-8 items-center w-full">
          {/* Left Copy & CTA */}
          <div className="lg:col-span-5 space-y-6 animate-enter">
            <h1 className="text-[36px] sm:text-[44px] xl:text-[48px] font-bold text-[#11241E] leading-[1.18] tracking-[-0.02em]">
              Thuyết trình tự tin,
              <span
                className="bg-clip-text text-transparent block mt-1"
                style={{
                  backgroundImage: "linear-gradient(115deg, #176B4B 0%, #24A16D 100%)",
                }}
              >
                cuốn hút mọi góc nhìn.
              </span>
            </h1>

            <p className="text-[15.5px] sm:text-[16.5px] text-[#52635b] leading-[1.65] font-normal max-w-[440px]">
              Phân tích giọng nói, ánh mắt và biểu cảm tự động từ video của bạn.
            </p>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
              <button
                type="button"
                onClick={onSignUp}
                className="btn-shine inline-flex items-center justify-center gap-2.5 h-12 px-7 rounded-full bg-[#176b4b] hover:bg-[#13573d] text-white text-[14.5px] font-semibold transition-all cursor-pointer"
                style={{ boxShadow: "0 14px 26px -12px rgba(23, 107, 75, 0.48)" }}
              >
                <span>Bắt đầu luyện tập</span>
                <ArrowRight />
              </button>

              <button
                type="button"
                onClick={onLogin}
                className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-full bg-white/90 border border-[#cfe3d7] hover:border-[#11241E]/35 hover:bg-white text-[#11241E] text-[14.5px] font-semibold transition-all cursor-pointer"
              >
                <span>Đăng nhập</span>
              </button>
            </div>
          </div>

          {/* Right Interactive Particle Logo Canvas */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            <div className="w-full h-[360px] sm:h-[460px] lg:h-[520px] relative">
              <ParticleLogoCanvas density="dense" logoScale={0.76} />
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2: Interactive Score Preview + 4 Core Pillars */}
      <section className="relative z-10 max-w-[1320px] w-full mx-auto px-5 sm:px-8 pb-16 space-y-8">
        <div
          className="bg-white/95 backdrop-blur-md rounded-[28px] border border-[#d9ebe1] p-6 sm:p-8 grid lg:grid-cols-12 gap-8 items-center"
          style={{
            boxShadow: "0 24px 48px -22px rgba(17, 36, 30, 0.12)",
          }}
        >
          {/* Left: Scenario Controls & Ring */}
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-1 p-1 rounded-full bg-[#f0f7f3] border border-[#dfede5] flex-wrap">
              {DEMO_SCENARIOS.map((sc, i) => {
                const active = i === activeIdx;
                return (
                  <button
                    key={sc.id}
                    type="button"
                    onClick={() => setActiveIdx(i)}
                    className={`px-3.5 py-1.5 rounded-full text-[12.5px] font-semibold transition-all cursor-pointer ${
                      active ? "bg-[#176b4b] text-white" : "text-[#54645c] hover:text-[#176b4b]"
                    }`}
                  >
                    {sc.label}
                  </button>
                );
              })}
            </div>

            <div
              className="rounded-2xl p-5 flex items-center gap-5 border transition-colors duration-300"
              style={{
                backgroundColor: scoreTheme.softBg + "70",
                borderColor: scoreTheme.borderHex,
              }}
            >
              <LivePreviewRing score={activeScenario.score} />
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span
                    className="px-2.5 py-0.5 rounded-lg text-[12.5px] font-extrabold text-white"
                    style={{ backgroundColor: scoreTheme.hex }}
                  >
                    Hạng {activeScenario.grade}
                  </span>
                  <span className="text-[14px] font-bold" style={{ color: scoreTheme.textHex }}>
                    {scoreTheme.label}
                  </span>
                </div>
                <p className="text-[13px] font-semibold text-[#485952] tabular-nums">
                  {activeScenario.wpm} WPM · {activeScenario.fillers} từ đệm · {activeScenario.duration}
                </p>
              </div>
            </div>
          </div>

          {/* Right: 4 Color-Coded Bars */}
          <div className="lg:col-span-7 space-y-4">
            {activeScenario.metrics.map((m) => {
              const mTheme = getScoreTheme(m.value);
              return (
                <div key={m.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-[13.5px]">
                    <span className="font-semibold text-[#11241E]">{m.label}</span>
                    <span className="font-bold tabular-nums" style={{ color: mTheme.textHex }}>
                      {m.value}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#edf2ef] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bar-sheen transition-all duration-500"
                      style={{
                        width: `${m.value}%`,
                        background: mTheme.barGradient,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4 Core Pillars */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {pillars.map((item, idx) => (
            <div
              key={item.title}
              style={{ animationDelay: `${idx * 55}ms` }}
              className="bg-white/90 backdrop-blur-sm border border-[#dfede5] rounded-2xl p-4 flex items-center gap-3.5 surface-card animate-enter"
            >
              <div className="w-10 h-10 rounded-xl bg-[#e3f4eb] text-[#176b4b] flex items-center justify-center flex-shrink-0">
                {item.icon}
              </div>
              <p className="text-[13.5px] font-bold text-[#11241E] leading-snug">
                {item.title}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
