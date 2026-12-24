import React from "react";

export interface BrandLogoProps extends React.HTMLAttributes<HTMLDivElement> {
  className?: string;
  height?: number | string;
  width?: number | string;
  inlineSvg?: boolean;
  alt?: string;
  variant?: "dark" | "light";
  iconOnly?: boolean;
}

/**
 * Logo oravue:
 * Hai vòng cung tạo dáng Con Mắt (Vue) + 3 thanh sóng giọng nói (Ora) ở giữa lòng mắt.
 * Khi hover: 3 thanh sóng nhảy theo nhịp nhạc và chữ "oravue" chạy dải màu như thanh nhạc.
 */
export function BrandLogo({
  className = "",
  height = 36,
  variant = "dark",
  iconOnly = false,
  alt = "oravue",
  style,
  ...props
}: BrandLogoProps) {
  const numericHeight = typeof height === "number" ? height : parseInt(String(height), 10) || 36;
  const markSize = Math.max(28, Math.min(40, Math.round(numericHeight * 0.88)));
  const isLight = variant === "light";
  const ink = isLight ? "#FFFFFF" : "#11241E";
  const accent = isLight ? "#34D399" : "#176B4B";

  return (
    <div
      role="img"
      aria-label={alt}
      className={`oravue-logo ${isLight ? "oravue-logo-light" : ""} inline-flex items-center gap-2.5 select-none shrink-0 cursor-pointer ${className}`}
      style={style}
      {...props}
    >
      <svg
        width={markSize}
        height={markSize}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0 transition-transform duration-300"
      >
        {/* Upper eyelid arc */}
        <path
          d="M4.5 22C9.5 13 15.5 9.5 22 9.5C28.5 9.5 34.5 13 39.5 22"
          stroke={ink}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Lower eyelid arc */}
        <path
          d="M39.5 22C34.5 31 28.5 34.5 22 34.5C15.5 34.5 9.5 31 4.5 22"
          stroke={accent}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        {/* Animated voice waveform bars inside the iris */}
        <rect className="oravue-bar oravue-bar-1" x="14.6" y="18.2" width="3.1" height="7.6" rx="1.55" fill={accent} />
        <rect className="oravue-bar oravue-bar-2" x="20.45" y="14.4" width="3.1" height="15.2" rx="1.55" fill={ink} />
        <rect className="oravue-bar oravue-bar-3" x="26.3" y="18.2" width="3.1" height="7.6" rx="1.55" fill={accent} />
      </svg>

      {!iconOnly && (
        <span
          className="oravue-wordmark font-bold tracking-[-0.03em] leading-none whitespace-nowrap"
          style={{
            fontSize: `${Math.max(19, Math.round(markSize * 0.62))}px`,
            color: ink,
          }}
        >
          oravue
        </span>
      )}
    </div>
  );
}

export default BrandLogo;
