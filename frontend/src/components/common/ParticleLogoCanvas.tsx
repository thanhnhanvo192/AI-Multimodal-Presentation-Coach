import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  r: number;
  color: string;
  phase: number;
  driftAmp: number;
}

interface ParticleLogoCanvasProps {
  className?: string;
  density?: "normal" | "dense";
  palette?: string[];
  logoScale?: number;
}

const DEFAULT_PALETTE = [
  "#0F3D2E",
  "#14583E",
  "#176B4B",
  "#1E7F5A",
  "#279B6E",
];

/**
 * Interactive Particle Morph Canvas (60fps HTML5 Canvas 2D):
 * - Khởi tạo: các đốm tròn bay tụ chậm rãi, mượt mà về ghép thành biểu tượng Oravue (2 cánh sóng đối xứng + lõi tâm).
 * - Di chuột: vùng tản gọn nhẹ quanh đầu chuột (bán kính 62px), đẩy mượt như mặt nước rồi đàn hồi quay lại.
 * - Click: gợn sóng nhẹ đẩy bung các hạt gần điểm chạm.
 */
export function ParticleLogoCanvas({
  className = "",
  density = "normal",
  palette = DEFAULT_PALETTE,
  logoScale = 0.74,
}: ParticleLogoCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    const mouse = { x: -9999, y: -9999, active: false };
    let shockwave: { x: number; y: number; strength: number } | null = null;

    const buildParticles = (w: number, h: number) => {
      if (w <= 0 || h <= 0) return;

      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d");
      if (!octx) return;

      const cx = w / 2;
      const cy = h / 2;
      const size = Math.min(w, h) * logoScale;
      const s = size / 44;

      octx.clearRect(0, 0, w, h);
      octx.save();
      octx.translate(cx - 22 * s, cy - 22 * s);
      octx.scale(s, s);
      octx.lineCap = "round";
      octx.lineJoin = "round";

      // 1. Viền cung trên hình con mắt (khớp 100% BrandLogo)
      octx.beginPath();
      octx.moveTo(4.5, 22);
      octx.bezierCurveTo(9.5, 13, 15.5, 9.5, 22, 9.5);
      octx.bezierCurveTo(28.5, 9.5, 34.5, 13, 39.5, 22);
      octx.strokeStyle = "#000";
      octx.lineWidth = 3.8;
      octx.stroke();

      // 2. Viền cung dưới hình con mắt
      octx.beginPath();
      octx.moveTo(39.5, 22);
      octx.bezierCurveTo(34.5, 31, 28.5, 34.5, 22, 34.5);
      octx.bezierCurveTo(15.5, 34.5, 9.5, 31, 4.5, 22);
      octx.strokeStyle = "#000";
      octx.lineWidth = 3.8;
      octx.stroke();

      // 3. 3 thanh sóng giọng nói (voice bars) ở giữa lòng mắt
      const drawPill = (rx: number, ry: number, rw: number, rh: number) => {
        const rr = rw / 2;
        octx.beginPath();
        octx.moveTo(rx + rr, ry);
        octx.arcTo(rx + rw, ry, rx + rw, ry + rh, rr);
        octx.arcTo(rx + rw, ry + rh, rx, ry + rh, rr);
        octx.arcTo(rx, ry + rh, rx, ry, rr);
        octx.arcTo(rx, ry, rx + rw, ry, rr);
        octx.closePath();
        octx.fillStyle = "#000";
        octx.fill();
      };
      drawPill(14.4, 17.8, 3.4, 8.4);
      drawPill(20.3, 13.8, 3.4, 16.4);
      drawPill(26.2, 17.8, 3.4, 8.4);

      octx.restore();

      const imgData = octx.getImageData(0, 0, w, h).data;
      const baseGap = density === "dense" ? 6.8 : 8.2;
      const gap = Math.max(5, Math.round((Math.min(w, h) / 420) * baseGap));

      const nextParticles: Particle[] = [];
      for (let y = 0; y < h; y += gap) {
        for (let x = 0; x < w; x += gap) {
          const alpha = imgData[(y * w + x) * 4 + 3];
          if (alpha > 110) {
            const jitterX = (Math.random() - 0.5) * gap * 0.8;
            const jitterY = (Math.random() - 0.5) * gap * 0.8;
            const tx = x + jitterX;
            const ty = y + jitterY;

            // Xuất phát ngẫu nhiên rải khắp khung hình rồi bay tụ chậm rãi về logo
            const angle = Math.random() * Math.PI * 2;
            const dist = Math.max(w, h) * (0.42 + Math.random() * 0.52);
            const sx = cx + Math.cos(angle) * dist;
            const sy = cy + Math.sin(angle) * dist;

            const rRand = Math.random();
            const r =
              rRand > 0.86
                ? 4.2 + Math.random() * 1.9
                : rRand > 0.45
                ? 2.4 + Math.random() * 1.6
                : 1.4 + Math.random() * 1.0;

            nextParticles.push({
              x: sx,
              y: sy,
              vx: (Math.random() - 0.5) * 1.8,
              vy: (Math.random() - 0.5) * 1.8,
              tx,
              ty,
              r,
              color: palette[Math.floor(Math.random() * palette.length)],
              phase: Math.random() * Math.PI * 2,
              driftAmp: 0.45 + Math.random() * 0.8,
            });
          }
        }
      }

      // Một vài đốm bay tự do siêu nhẹ ngoài viền
      for (let i = 0; i < 20; i++) {
        const ax = Math.random() * w;
        const ay = Math.random() * h;
        nextParticles.push({
          x: ax,
          y: ay,
          vx: 0,
          vy: 0,
          tx: ax,
          ty: ay,
          r: 1.3 + Math.random() * 1.8,
          color: palette[palette.length - 1],
          phase: Math.random() * Math.PI * 2,
          driftAmp: 3 + Math.random() * 3.5,
        });
      }

      particles = nextParticles;
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(240, Math.floor(rect.width));
      height = Math.max(240, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles(width, height);
    };

    resize();

    const ro = new ResizeObserver(() => resize());
    ro.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = true;
    };

    const onPointerLeave = () => {
      mouse.active = false;
      mouse.x = -9999;
      mouse.y = -9999;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      shockwave = {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        strength: 12,
      };
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointerdown", onPointerDown);

    // Pha bay vào chậm rãi, điện ảnh (~3.5s) rồi chuyển mượt sang vật lý tương tác êm
    const repelRadius = 62;
    const repelRadiusSq = repelRadius * repelRadius;
    const startTime = performance.now();

    const tick = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      const t = time * 0.001;
      const elapsedSec = (time - startTime) * 0.001;
      // 0 -> 3.6s: spring tăng chậm từ 0.0038 lên 0.015; ma sát cao hơn để bay trôi mượt
      const introProgress = Math.min(1, elapsedSec / 3.6);
      const activeSpring = 0.0038 + introProgress * introProgress * 0.0112;
      const activeFriction = 0.935 - introProgress * 0.035;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        const goalX = p.tx + Math.cos(t + p.phase) * p.driftAmp;
        const goalY = p.ty + Math.sin(t * 1.1 + p.phase) * p.driftAmp;

        p.vx += (goalX - p.x) * activeSpring;
        p.vy += (goalY - p.y) * activeSpring;

        // Vùng đẩy gọn đúng quanh mũi chuột
        if (mouse.active) {
          const dx = p.x - mouse.x;
          const dy = p.y - mouse.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < repelRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const force = ((repelRadius - dist) / repelRadius) * 4.4;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
          }
        }

        // Gợn sóng nhẹ khi click
        if (shockwave) {
          const dx = p.x - shockwave.x;
          const dy = p.y - shockwave.y;
          const dist = Math.sqrt(dx * dx + dy * dy) || 1;
          if (dist < 140) {
            const burst = ((140 - dist) / 140) * shockwave.strength;
            p.vx += (dx / dist) * burst;
            p.vy += (dy / dist) * burst;
          }
        }

        p.vx *= activeFriction;
        p.vy *= activeFriction;
        p.x += p.vx;
        p.y += p.vy;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }

      if (shockwave) {
        shockwave = null;
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointerdown", onPointerDown);
    };
  }, [density, logoScale, palette]);

  return (
    <div ref={containerRef} className={`relative w-full h-full ${className}`}>
      <canvas
        ref={canvasRef}
        className="block w-full h-full cursor-default touch-none"
        aria-label="Hiệu ứng hạt tương tác oravue"
      />
    </div>
  );
}
