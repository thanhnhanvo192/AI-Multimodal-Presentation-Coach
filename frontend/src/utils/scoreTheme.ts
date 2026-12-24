import { useEffect, useState } from "react";
import type { BadgeVariant } from "../components/common";

export type ScoreLevel = "low" | "medium" | "high";

export interface ScoreTheme {
  level: ScoreLevel;
  hex: string;
  hexLight: string;
  textHex: string;
  softBg: string;
  borderHex: string;
  glowRgba: string;
  badgeVariant: BadgeVariant;
  label: string;
  barGradient: string;
  pillClass: string;
  circleClass: string;
  dotClass: string;
  textClass: string;
}

/**
 * Thang màu điểm số 3 mức chuẩn:
 * - < 50: Đỏ (Thấp / Cần cải thiện)
 * - 50 - 74: Vàng hổ phách (Trung bình khá)
 * - >= 75: Xanh lá (Tốt / Xuất sắc)
 */
export function getScoreTheme(score: number): ScoreTheme {
  const safe = Number.isFinite(score) ? score : 0;

  if (safe < 50) {
    return {
      level: "low",
      hex: "#DC2626",
      hexLight: "#EF4444",
      textHex: "#991B1B",
      softBg: "#FEE2E2",
      borderHex: "#FECACA",
      glowRgba: "rgba(220, 38, 38, 0.24)",
      badgeVariant: "danger",
      label: "Cần cải thiện",
      barGradient: "linear-gradient(90deg, #DC2626 0%, #F87171 100%)",
      pillClass: "bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]",
      circleClass: "bg-[#FEE2E2] text-[#B91C1C] border border-[#FECACA]",
      dotClass: "bg-[#DC2626]",
      textClass: "text-[#B91C1C]",
    };
  }

  if (safe < 75) {
    return {
      level: "medium",
      hex: "#D97706",
      hexLight: "#F59E0B",
      textHex: "#92400E",
      softBg: "#FEF3C7",
      borderHex: "#FDE68A",
      glowRgba: "rgba(217, 119, 6, 0.24)",
      badgeVariant: "warning",
      label: "Khá",
      barGradient: "linear-gradient(90deg, #D97706 0%, #FBBF24 100%)",
      pillClass: "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]",
      circleClass: "bg-[#FEF3C7] text-[#B45309] border border-[#FDE68A]",
      dotClass: "bg-[#D97706]",
      textClass: "text-[#B45309]",
    };
  }

  return {
    level: "high",
    hex: "#176B4B",
    hexLight: "#22A06B",
    textHex: "#14583E",
    softBg: "#DFF3E8",
    borderHex: "#B7DFCA",
    glowRgba: "rgba(23, 107, 75, 0.24)",
    badgeVariant: "success",
    label: safe >= 85 ? "Xuất sắc" : "Tốt",
    barGradient: "linear-gradient(90deg, #176B4B 0%, #2CB67D 100%)",
    pillClass: "bg-[#E2F5EB] text-[#176B4B] border border-[#BFE6D2]",
    circleClass: "bg-[#DFF3E8] text-[#176B4B] border border-[#BFE6D2]",
    dotClass: "bg-[#1D8F5E]",
    textClass: "text-[#176B4B]",
  };
}

/**
 * Hook đếm số mượt mà (count-up) bằng requestAnimationFrame
 */
export function useAnimatedNumber(target: number, durationMs = 750): number {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const safeTarget = Number.isFinite(target) ? target : 0;
    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(Math.round(safeTarget * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return display;
}
