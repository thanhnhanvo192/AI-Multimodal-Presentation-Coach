import { useEffect, useRef, useState } from "react";
import { BrandLogo } from "./BrandLogo";

interface InteractiveEyeVoicePanelProps {
  /** Khi người dùng đang focus vào ô mật khẩu, con mắt sẽ khẽ nhắm lại một cách tinh tế */
  isPrivateMode?: boolean;
  headline: string;
  onBack: () => void;
}

/**
 * Interactive Eye-Tracking + Voice Spectrum Panel dành riêng cho Login & SignUp:
 * - Lòng mắt chứa 3 thanh sóng giọng nói (voice bars) liếc nhìn mượt theo vị trí con trỏ chuột.
 * - Khi người dùng nhập mật khẩu (isPrivateMode=true), mi mắt khẽ khép lại.
 */
export function InteractiveEyeVoicePanel({
  isPrivateMode = false,
  headline,
  onBack,
}: InteractiveEyeVoicePanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [gaze, setGaze] = useState({ x: 0, y: 0 });
  const [voiceBoost, setVoiceBoost] = useState(0);

  useEffect(() => {
    let lastX = 0;
    let lastY = 0;
    let decayTimer: number | undefined;

    const onPointerMove = (e: PointerEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;

      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const dist = Math.hypot(dx, dy) || 1;
      const maxOffset = 14;
      const factor = Math.min(1, dist / 260);

      setGaze({
        x: (dx / dist) * maxOffset * factor,
        y: (dy / dist) * (maxOffset * 0.65) * factor,
      });

      const speed = Math.min(1, Math.hypot(e.clientX - lastX, e.clientY - lastY) / 45);
      lastX = e.clientX;
      lastY = e.clientY;
      setVoiceBoost(speed);

      if (decayTimer) window.clearTimeout(decayTimer);
      decayTimer = window.setTimeout(() => setVoiceBoost(0), 180);
    };

    window.addEventListener("pointermove", onPointerMove);
    return () => {
      window.removeEventListener("pointermove", onPointerMove);
      if (decayTimer) window.clearTimeout(decayTimer);
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="hidden lg:flex lg:w-[46%] relative flex-col justify-between p-9 overflow-hidden text-white select-none"
      style={{
        background:
          "radial-gradient(ellipse 85% 75% at 50% 42%, #194d3a 0%, #0e2c21 58%, #091c15 100%)",
      }}
    >
      {/* Subtle radial acoustic rings */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="w-[310px] h-[310px] rounded-full border border-white/[0.06]" />
        <div className="absolute w-[225px] h-[225px] rounded-full border border-dashed border-[#34D399]/15" />
        <div
          className="absolute w-[260px] h-[260px] rounded-full blur-3xl opacity-30 animate-ambient"
          style={{ background: "radial-gradient(circle, #34D399 0%, transparent 70%)" }}
        />
      </div>

      {/* Top Logo */}
      <div className="relative z-10">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center group cursor-pointer"
          aria-label="Về trang chủ"
        >
          <BrandLogo variant="light" height={34} />
        </button>
      </div>

      {/* Center Interactive Eye + Voice Sculpture */}
      <div className="relative z-10 flex flex-col items-center justify-center my-auto py-6">
        <div className="relative w-[240px] h-[160px] flex items-center justify-center">
          <svg
            viewBox="0 0 240 160"
            className="w-full h-full overflow-visible"
            fill="none"
          >
            {/* Soft Glow */}
            <ellipse
              cx="120"
              cy="80"
              rx="92"
              ry={isPrivateMode ? 24 : 54}
              fill="rgba(52, 211, 153, 0.08)"
              style={{ transition: "ry 0.32s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />

            {/* OPEN EYE STATE */}
            <g
              style={{
                transformOrigin: "120px 80px",
                transform: isPrivateMode ? "scaleY(0.15)" : "scaleY(1)",
                opacity: isPrivateMode ? 0 : 1,
                transition:
                  "transform 0.28s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.2s ease",
              }}
            >
              {/* Upper eyelid */}
              <path
                d="M22 80C48 32 82 14 120 14C158 14 192 32 218 80"
                stroke="#FFFFFF"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              {/* Lower eyelid */}
              <path
                d="M218 80C192 128 158 146 120 146C82 146 48 128 22 80"
                stroke="#34D399"
                strokeWidth="4.5"
                strokeLinecap="round"
              />

              {/* Gaze-Following Iris + Voice Bars */}
              <g
                style={{
                  transform: `translate(${gaze.x.toFixed(1)}px, ${gaze.y.toFixed(1)}px)`,
                  transition: "transform 0.14s ease-out",
                }}
              >
                <circle
                  cx="120"
                  cy="80"
                  r="42"
                  fill="rgba(255, 255, 255, 0.06)"
                  stroke="rgba(110, 231, 183, 0.35)"
                  strokeWidth="1.5"
                />

                {/* 5 Dynamic Voice Bars inside the Iris */}
                {[
                  { x: 96, baseH: 18, fill: "#6EE7B7" },
                  { x: 106.5, baseH: 32, fill: "#34D399" },
                  { x: 117, baseH: 46, fill: "#FFFFFF" },
                  { x: 127.5, baseH: 32, fill: "#34D399" },
                  { x: 138, baseH: 18, fill: "#6EE7B7" },
                ].map((bar, idx) => {
                  const h = bar.baseH + voiceBoost * (idx === 2 ? 12 : 9);
                  return (
                    <rect
                      key={idx}
                      x={bar.x}
                      y={80 - h / 2}
                      width="6"
                      height={h}
                      rx="3"
                      fill={bar.fill}
                      style={{
                        transition: "height 0.16s ease, y 0.16s ease",
                      }}
                    />
                  );
                })}
              </g>
            </g>

            {/* CLOSED EYE STATE WITH CURVED EYELASHES */}
            <g
              style={{
                transformOrigin: "120px 84px",
                transform: isPrivateMode ? "translateY(0px) scale(1)" : "translateY(-8px) scale(0.92)",
                opacity: isPrivateMode ? 1 : 0,
                transition:
                  "transform 0.32s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.24s ease",
              }}
            >
              {/* Soft upper crease hint */}
              <path
                d="M46 66C78 52 162 52 194 66"
                stroke="rgba(255, 255, 255, 0.18)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              {/* Main gracefully closed eyelid curve */}
              <path
                d="M24 76C58 112 182 112 216 76"
                stroke="#FFFFFF"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
              {/* 5 curved eyelashes fanning downward */}
              <path
                d="M54 91C49 101 44 107 38 111"
                stroke="#6EE7B7"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
              <path
                d="M84 100C81 112 78 119 74 125"
                stroke="#34D399"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <path
                d="M120 103C120 116 120 124 120 131"
                stroke="#FFFFFF"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <path
                d="M156 100C159 112 162 119 166 125"
                stroke="#34D399"
                strokeWidth="3.8"
                strokeLinecap="round"
              />
              <path
                d="M186 91C191 101 196 107 202 111"
                stroke="#6EE7B7"
                strokeWidth="3.6"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Bottom Clean Headline */}
      <div className="relative z-10">
        <p className="text-[22px] font-bold leading-snug tracking-[-0.02em] text-white">
          {headline}
        </p>
      </div>
    </div>
  );
}
