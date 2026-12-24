/**
 * Nền sân khấu thuyết trình độc quyền của VocaStage:
 * - Tia spotlight chiếu chéo nhẹ từ trần sân khấu
 * - Lưới tọa độ camera mờ dần
 * - Dải sóng âm thanh đa tầng uốn lượn phía đáy
 */
export function StageBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      {/* Subtle camera calibration grid masked to center-top */}
      <div
        className="absolute inset-0 stage-grid-overlay"
        style={{
          maskImage: "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(ellipse 75% 65% at 50% 35%, black 20%, transparent 100%)",
        }}
      />

      {/* Left Stage Spotlight Cone */}
      <div
        className="absolute -top-24 left-[8%] w-[440px] h-[680px] animate-spotlight"
        style={{
          background:
            "conic-gradient(from 168deg at 50% 0%, transparent 0deg, rgba(44, 182, 125, 0.16) 14deg, rgba(23, 107, 75, 0.08) 26deg, transparent 40deg)",
          filter: "blur(18px)",
        }}
      />

      {/* Right Stage Spotlight Cone */}
      <div
        className="absolute -top-28 right-[6%] w-[460px] h-[680px] animate-spotlight"
        style={{
          background:
            "conic-gradient(from 166deg at 50% 0%, transparent 0deg, rgba(23, 107, 75, 0.14) 15deg, rgba(245, 158, 11, 0.08) 28deg, transparent 42deg)",
          filter: "blur(20px)",
          animationDelay: "-4.5s",
        }}
      />

      {/* Concentric acoustic ripples top-right */}
      <svg
        viewBox="0 0 360 360"
        className="absolute -top-20 -right-20 w-[340px] h-[340px] opacity-35"
        fill="none"
      >
        <circle cx="180" cy="180" r="70" stroke="#176B4B" strokeOpacity="0.16" strokeWidth="1" strokeDasharray="4 6" />
        <circle cx="180" cy="180" r="115" stroke="#176B4B" strokeOpacity="0.12" strokeWidth="1" />
        <circle cx="180" cy="180" r="160" stroke="#176B4B" strokeOpacity="0.08" strokeWidth="1" strokeDasharray="3 8" />
      </svg>

      {/* Flowing Acoustic Silk Wave along the bottom */}
      <div className="absolute bottom-0 inset-x-0 h-44 overflow-hidden opacity-70">
        <div className="flex w-[200%] h-full animate-acoustic-flow">
          {[0, 1].map((dup) => (
            <svg
              key={dup}
              viewBox="0 0 1440 180"
              className="w-1/2 h-full flex-shrink-0"
              preserveAspectRatio="none"
              fill="none"
            >
              <path
                d="M0,118 C180,68 360,152 540,104 C720,56 900,142 1080,96 C1260,50 1350,128 1440,118"
                stroke="#176B4B"
                strokeOpacity="0.14"
                strokeWidth="2"
              />
              <path
                d="M0,136 C200,92 380,164 600,118 C820,72 1020,158 1240,112 C1340,92 1400,128 1440,136"
                stroke="#2CB67D"
                strokeOpacity="0.18"
                strokeWidth="1.5"
              />
              <path
                d="M0,152 C240,118 480,174 720,138 C960,102 1200,164 1440,152 L1440,180 L0,180 Z"
                fill="#DDF2E7"
                fillOpacity="0.55"
              />
            </svg>
          ))}
        </div>
      </div>
    </div>
  );
}
