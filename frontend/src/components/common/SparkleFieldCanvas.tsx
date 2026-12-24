import { useEffect, useRef } from "react";

interface Sparkle {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  phase: number;
  isStar: boolean;
}

/**
 * Hiệu ứng hạt kim tuyến & ánh sáng sân khấu siêu nhạt bay lơ lửng trên nền sáng
 * (nhẹ nhàng, không rối mắt, 60fps Canvas 2D).
 */
export function SparkleFieldCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let sparkles: Sparkle[] = [];

    const init = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = parent.clientWidth;
      height = parent.clientHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(44, Math.max(22, Math.floor((width * height) / 28000)));
      sparkles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vy: -(0.12 + Math.random() * 0.25),
        vx: (Math.random() - 0.5) * 0.14,
        size: 1.4 + Math.random() * 2.4,
        alpha: 0.12 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        isStar: Math.random() > 0.62,
      }));
    };

    init();
    const ro = new ResizeObserver(init);
    if (canvas.parentElement) ro.observe(canvas.parentElement);

    const draw = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.0018;

      for (let i = 0; i < sparkles.length; i++) {
        const s = sparkles[i];
        s.y += s.vy;
        s.x += s.vx + Math.sin(t + s.phase) * 0.08;

        if (s.y < -10) {
          s.y = height + 10;
          s.x = Math.random() * width;
        }
        if (s.x < -10) s.x = width + 10;
        if (s.x > width + 10) s.x = -10;

        const twinkle = 0.45 + 0.55 * Math.sin(t * 1.6 + s.phase);
        const a = s.alpha * twinkle;

        ctx.fillStyle = `rgba(23, 107, 75, ${a.toFixed(3)})`;

        if (s.isStar) {
          const r = s.size * 2.1;
          ctx.beginPath();
          ctx.moveTo(s.x, s.y - r);
          ctx.quadraticCurveTo(s.x, s.y, s.x + r, s.y);
          ctx.quadraticCurveTo(s.x, s.y, s.x, s.y + r);
          ctx.quadraticCurveTo(s.x, s.y, s.x - r, s.y);
          ctx.quadraticCurveTo(s.x, s.y, s.x, s.y - r);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    />
  );
}
