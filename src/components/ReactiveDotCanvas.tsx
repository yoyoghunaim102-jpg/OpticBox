import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';

export interface DotCanvasHandle {
  /**
   * Triggers a fast directional dot surge that smoothly decelerates to rest.
   * Pass -1 to rush dots LEFT (when user clicks Right arrow),
   * or +1 to rush dots RIGHT (when user clicks Left arrow).
   */
  triggerImpulse: (flowDirection: 1 | -1) => void;
  /**
   * Triggers an expanding radial focus wave from the center of the viewport
   * during loading, processing, or downloading animations.
   */
  triggerRipple: () => void;
  updateCardRect: (rect: DOMRect | null) => void;
}

const TWO_PI = Math.PI * 2;

export const ReactiveDotCanvas = forwardRef<DotCanvasHandle>(function ReactiveDotCanvas(_, ref) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const cardRectRef = useRef<{ left: number; top: number; right: number; bottom: number } | null>(
    null
  );

  // Physics state stored purely in refs (zero React re-renders per frame)
  const physicsRef = useRef({
    offsetX: 0,
    velocityX: 0,
    boostVelocity: 0,
    rawX: -9999,
    rawY: -9999,
    smoothX: -9999,
    smoothY: -9999,
    pointerActive: 0,
    hasMoved: false,
    rippleRadius: -1,
    rippleStrength: 0,
  });

  useImperativeHandle(ref, () => ({
    triggerImpulse(flowDirection: 1 | -1) {
      const p = physicsRef.current;
      // Inject strong opposite-direction impulse; stacks smoothly on rapid clicks with speed cap
      const impulse = flowDirection * 2550;
      p.boostVelocity = Math.max(-3400, Math.min(3400, p.boostVelocity * 0.25 + impulse));
    },
    triggerRipple() {
      const p = physicsRef.current;
      p.rippleRadius = 40;
      p.rippleStrength = 1;
    },
    updateCardRect(rect: DOMRect | null) {
      if (!rect) {
        cardRectRef.current = null;
        return;
      }
      cardRectRef.current = {
        left: rect.left,
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
      };
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize, { passive: true });

    const onPointerMove = (e: PointerEvent) => {
      const p = physicsRef.current;
      p.rawX = e.clientX;
      p.rawY = e.clientY;
      if (!p.hasMoved) {
        p.smoothX = e.clientX;
        p.smoothY = e.clientY;
        p.hasMoved = true;
      }
    };

    const onPointerLeave = () => {
      physicsRef.current.hasMoved = false;
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('mouseleave', onPointerLeave, { passive: true });

    const SPACING = 30;
    const BASE_RADIUS = 1.4;
    const MAX_GROWTH = 5.1;
    const FOCUS_RADIUS = 230;
    const FOCUS_RADIUS_SQ = FOCUS_RADIUS * FOCUS_RADIUS;
    const SIGMA_SQ_2 = 2 * 86 * 86;

    // Pre-computed quantized alpha buckets for zero string allocations per dot
    const ALPHA_STEPS = 24;
    const FOCUS_COLORS: string[] = [];
    for (let i = 0; i <= ALPHA_STEPS; i++) {
      const t = i / ALPHA_STEPS;
      const alpha = (0.22 + t * 0.76).toFixed(3);
      // Smoothly brighten from cool slate-silver to crisp pure white at focus peak
      const r = Math.round(192 + t * 63);
      const g = Math.round(204 + t * 51);
      const b = Math.round(226 + t * 29);
      FOCUS_COLORS.push(`rgba(${r},${g},${b},${alpha})`);
    }

    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const p = physicsRef.current;

      // 1. Update opposite-direction velocity envelope (fast attack -> silky exponential deceleration)
      if (!prefersReduced) {
        // Transfer boost into active velocity quickly, then decay both smoothly
        const attack = 1 - Math.exp(-26 * dt);
        p.velocityX += (p.boostVelocity - p.velocityX) * attack;
        p.boostVelocity *= Math.exp(-5.1 * dt);
        p.velocityX *= Math.exp(-4.6 * dt);

        if (Math.abs(p.velocityX) < 1.5 && Math.abs(p.boostVelocity) < 1.5) {
          p.velocityX = 0;
          p.boostVelocity = 0;
        }

        p.offsetX = (((p.offsetX + p.velocityX * dt) % SPACING) + SPACING) % SPACING;

        // Expand radial optical ripple wave when active
        if (p.rippleStrength > 0.01) {
          p.rippleRadius += 680 * dt;
          p.rippleStrength *= Math.exp(-1.55 * dt);
          if (p.rippleStrength <= 0.01 || p.rippleRadius > Math.hypot(width, height)) {
            p.rippleStrength = 0;
            p.rippleRadius = -1;
          }
        }
      }

      // 2. Smooth pointer focusing coordinates
      const targetPresence = p.hasMoved ? 1 : 0;
      p.pointerActive += (targetPresence - p.pointerActive) * (1 - Math.exp(-10 * dt));

      if (p.hasMoved) {
        const follow = 1 - Math.exp(-18 * dt);
        p.smoothX += (p.rawX - p.smoothX) * follow;
        p.smoothY += (p.rawY - p.smoothY) * follow;
      }

      // 3. Clear obsidian studio background
      ctx.fillStyle = '#090B0F';
      ctx.fillRect(0, 0, width, height);

      // Subtle optical spotlight aura beneath pointer
      if (p.pointerActive > 0.02) {
        const aura = ctx.createRadialGradient(
          p.smoothX,
          p.smoothY,
          0,
          p.smoothX,
          p.smoothY,
          260
        );
        aura.addColorStop(0, `rgba(186, 214, 255, ${(0.055 * p.pointerActive).toFixed(4)})`);
        aura.addColorStop(0.5, `rgba(148, 178, 232, ${(0.02 * p.pointerActive).toFixed(4)})`);
        aura.addColorStop(1, 'rgba(9, 11, 15, 0)');
        ctx.fillStyle = aura;
        ctx.fillRect(p.smoothX - 260, p.smoothY - 260, 520, 520);
      }

      const speed = Math.abs(p.velocityX);
      // Motion streak half-length during high-speed mode switch (clamped for sleek aesthetic)
      const streak = speed > 35 ? Math.min(22, (speed - 35) * 0.0082) : 0;
      const speedNorm = Math.min(1, speed / 1800);

      const cols = Math.ceil(width / SPACING) + 2;
      const rows = Math.ceil(height / SPACING) + 2;
      const startX = p.offsetX - SPACING;
      const startY = ((height % SPACING) * 0.5) - SPACING;

      const card = cardRectRef.current;
      const px = p.smoothX;
      const py = p.smoothY;
      const active = p.pointerActive;
      const pointerOverCard =
        active > 0.05 &&
        card !== null &&
        px >= card.left - 80 &&
        px <= card.right + 80 &&
        py >= card.top - 80 &&
        py <= card.bottom + 80;

      // Pass A: Batch ALL resting ambient dots in a single GPU stroke/fill call!
      ctx.beginPath();
      // Slightly brighten ambient dots during high-speed velocity burst so the directional rush reads unmistakably
      const ambientAlpha = 0.21 + speedNorm * 0.16;

      // Collect focused / refracted dots into flat scratch arrays (no object allocation)
      const focusX: number[] = [];
      const focusY: number[] = [];
      const focusR: number[] = [];
      const focusColorIdx: number[] = [];
      const focusPrism: number[] = [];

      const centerX = width * 0.5;
      const centerY = height * 0.5;
      const hasRipple = p.rippleStrength > 0.02 && p.rippleRadius > 0;
      const rippleR = p.rippleRadius;
      const rippleBand = 95;
      const rippleMin = Math.max(0, rippleR - rippleBand);
      const rippleMax = rippleR + rippleBand;
      const rippleMinSq = rippleMin * rippleMin;
      const rippleMaxSq = rippleMax * rippleMax;

      for (let r = 0; r < rows; r++) {
        const y = startY + r * SPACING;
        if (y < -SPACING || y > height + SPACING) continue;

        for (let c = 0; c < cols; c++) {
          const x = startX + c * SPACING;
          if (x < -SPACING || x > width + SPACING) continue;

          const dx = x - px;
          const dy = y - py;
          const distSq = dx * dx + dy * dy;

          const inFocus = active > 0.01 && distSq < FOCUS_RADIUS_SQ;

          let rippleInfluence = 0;
          if (hasRipple) {
            const cx = x - centerX;
            const cy = y - centerY;
            const cDistSq = cx * cx + cy * cy;
            if (cDistSq >= rippleMinSq && cDistSq <= rippleMaxSq) {
              const ringDist = Math.abs(Math.sqrt(cDistSq) - rippleR);
              if (ringDist < rippleBand) {
                const wave = Math.cos((ringDist / rippleBand) * Math.PI * 0.5);
                rippleInfluence = wave * wave * p.rippleStrength * 0.72;
              }
            }
          }

          if (!inFocus && rippleInfluence <= 0.01) {
            if (streak > 0.4) {
              ctx.moveTo(x - streak, y);
              ctx.lineTo(x + streak, y);
            } else {
              ctx.moveTo(x + BASE_RADIUS, y);
              ctx.arc(x, y, BASE_RADIUS, 0, TWO_PI);
            }
            continue;
          }

          // Gaussian focus magnification combined with radial ripple wave
          const pointerInfluence = inFocus ? Math.exp(-distSq / SIGMA_SQ_2) * active : 0;
          const influence = Math.min(1, Math.max(pointerInfluence, rippleInfluence));
          let drawX = x;
          let drawY = y;
          let radius = BASE_RADIUS + MAX_GROWTH * influence;
          let prismStrength = 0;

          // Optical refraction warp when dot sits directly behind the frosted glass card
          if (
            inFocus &&
            pointerOverCard &&
            card !== null &&
            x >= card.left &&
            x <= card.right &&
            y >= card.top &&
            y <= card.bottom
          ) {
            const dist = Math.sqrt(distSq) || 1;
            const lensWave = Math.sin(Math.min(1, dist / 190) * Math.PI);
            const bend = lensWave * 11 * active;
            drawX += (dx / dist) * bend;
            drawY += (dy / dist) * bend;
            radius += 1.25 * pointerInfluence;
            prismStrength = Math.max(prismStrength, pointerInfluence);
          }

          focusX.push(drawX);
          focusY.push(drawY);
          focusR.push(radius);
          focusColorIdx.push(Math.min(ALPHA_STEPS, Math.round(influence * ALPHA_STEPS)));
          focusPrism.push(prismStrength);
        }
      }

      if (streak > 0.4) {
        ctx.strokeStyle = `rgba(205, 218, 240, ${ambientAlpha.toFixed(3)})`;
        ctx.lineWidth = BASE_RADIUS * 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(205, 218, 240, ${ambientAlpha.toFixed(3)})`;
        ctx.fill();
      }

      // Pass B: Draw focused & optically refracted dots
      const count = focusX.length;
      for (let i = 0; i < count; i++) {
        const fx = focusX[i];
        const fy = focusY[i];
        const fr = focusR[i];
        const prism = focusPrism[i];

        // Chromatic RGB dispersion fringe inside the frosted glass lens zone
        if (prism > 0.22 && streak < 4) {
          const shift = 2.6 * prism;
          ctx.fillStyle = `rgba(110, 210, 255, ${(0.34 * prism).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx + shift, fy - shift * 0.4, fr * 0.92, 0, TWO_PI);
          ctx.fill();

          ctx.fillStyle = `rgba(255, 182, 128, ${(0.28 * prism).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(fx - shift, fy + shift * 0.4, fr * 0.92, 0, TWO_PI);
          ctx.fill();
        }

        if (streak > 0.4) {
          const localStreak = streak * (0.75 + (fr / 6.5) * 0.45);
          ctx.strokeStyle = FOCUS_COLORS[focusColorIdx[i]];
          ctx.lineWidth = fr * 2;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(fx - localStreak, fy);
          ctx.lineTo(fx + localStreak, fy);
          ctx.stroke();
        } else {
          ctx.fillStyle = FOCUS_COLORS[focusColorIdx[i]];
          ctx.beginPath();
          ctx.arc(fx, fy, fr, 0, TWO_PI);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('mouseleave', onPointerLeave);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full pointer-events-none select-none z-0"
    />
  );
});
