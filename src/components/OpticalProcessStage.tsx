import { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Check } from 'lucide-react';

export type OpticalStageVariant = 'loading' | 'processing' | 'downloading';

interface OpticalProcessStageProps {
  variant: OpticalStageVariant;
  durationMs: number;
  stages: string[];
  title: string;
  subtitle?: string;
  previewImageUrl?: string | null;
  onComplete: () => void;
  onCancel?: () => void;
  compact?: boolean;
}

const TWO_PI = Math.PI * 2;

// Organic ease curve: energetic start, deliberate precision glide near 75%, crisp lock-in to 100%
function organicProgress(raw: number): number {
  const t = Math.max(0, Math.min(1, raw));
  if (t < 0.72) {
    const n = t / 0.72;
    return 0.78 * (1 - Math.pow(1 - n, 2.35));
  }
  const n = (t - 0.72) / 0.28;
  return 0.78 + 0.22 * (n * n * (3 - 2 * n));
}

export function OpticalProcessStage({
  variant,
  durationMs,
  stages,
  title,
  subtitle,
  previewImageUrl,
  onComplete,
  onCancel,
  compact = false,
}: OpticalProcessStageProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [percent, setPercent] = useState(0);
  const [stageIndex, setStageIndex] = useState(0);
  const [done, setDone] = useState(false);

  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;
  const stagesRef = useRef(stages);
  stagesRef.current = stages;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = canvas.clientWidth || 420;
    let height = canvas.clientHeight || (compact ? 176 : 230);

    const resize = () => {
      width = canvas.clientWidth || 420;
      height = canvas.clientHeight || (compact ? 176 : 230);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Deterministic orbital particle seeds for smooth 60fps rendering (no GC allocations per frame)
    const PARTICLE_COUNT = 56;
    const pAngle = new Float32Array(PARTICLE_COUNT);
    const pSpeed = new Float32Array(PARTICLE_COUNT);
    const pRadius = new Float32Array(PARTICLE_COUNT);
    const pSize = new Float32Array(PARTICLE_COUNT);
    const pPhase = new Float32Array(PARTICLE_COUNT);
    const pBright = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pAngle[i] = (i / PARTICLE_COUNT) * TWO_PI + ((i * 1.618) % 1) * 0.5;
      pSpeed[i] = 0.75 + (((i * 37) % 100) / 100) * 1.35;
      pRadius[i] = 0.42 + (((i * 53) % 100) / 100) * 0.58;
      pSize[i] = 1.4 + (((i * 19) % 100) / 100) * 2.4;
      pPhase[i] = (((i * 71) % 100) / 100) * TWO_PI;
      pBright[i] = 0.65 + (((i * 29) % 100) / 100) * 0.35;
    }

    const startTime = performance.now();
    let rafId = 0;
    let lastReportedPct = -1;
    let lastReportedStage = -1;
    let finished = false;
    let completionTimer: number | null = null;

    const render = (now: number) => {
      const elapsed = now - startTime;
      const rawT = Math.min(1, elapsed / durationMs);
      const prog = organicProgress(rawT);
      const tSec = elapsed / 1000;

      // Throttled React UI updates only when integer % or stage label changes
      const pct = Math.min(100, Math.round(prog * 100));
      if (pct !== lastReportedPct) {
        lastReportedPct = pct;
        setPercent(pct);
      }

      const stageList = stagesRef.current;
      const nextStage = Math.min(stageList.length - 1, Math.floor(prog * stageList.length));
      if (nextStage !== lastReportedStage) {
        lastReportedStage = nextStage;
        setStageIndex(nextStage);
      }

      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const minDim = Math.min(width, height);

      // Pure white ambient optical glow behind canvas choreography
      const coreGlow = ctx.createRadialGradient(cx, cy, 4, cx, cy, minDim * 0.52);
      coreGlow.addColorStop(0, 'rgba(255, 255, 255, 0.14)');
      coreGlow.addColorStop(0.5, 'rgba(255, 255, 255, 0.045)');
      coreGlow.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = coreGlow;
      ctx.fillRect(0, 0, width, height);

      if (variant === 'processing') {
        // ============================================================
        // VARIANT 1: PURE WHITE OPTICAL SCAN & SEGMENTATION LATTICE
        // ============================================================
        const sweepCycle = (tSec * 0.62) % 1;
        const scanX = width * (0.06 + 0.88 * (0.5 - 0.5 * Math.cos(sweepCycle * TWO_PI)));
        const beamDir = Math.sin(sweepCycle * TWO_PI) >= 0 ? 1 : -1;

        // Luminous white dot grid awakened near the sweeping scan beam
        const gridStep = 18;
        for (let gy = gridStep * 0.6; gy < height; gy += gridStep) {
          for (let gx = gridStep * 0.6; gx < width; gx += gridStep) {
            const distBeam = Math.abs(gx - scanX);
            if (distBeam > 82) continue;
            const norm = 1 - distBeam / 82;
            const wave = Math.sin(gy * 0.05 - tSec * 5.2 + gx * 0.02) * 0.5 + 0.5;
            const dotR = 1.0 + norm * norm * (2.6 + wave * 1.4);
            const alpha = norm * norm * (distBeam < 18 ? 0.95 : 0.32 + wave * 0.48);

            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(gx, gy, dotR, 0, TWO_PI);
            ctx.fill();
          }
        }

        // Trailing pure white light curtain
        const curtainW = 96;
        const curtain = ctx.createLinearGradient(scanX, 0, scanX - beamDir * curtainW, 0);
        curtain.addColorStop(0, 'rgba(255, 255, 255, 0.3)');
        curtain.addColorStop(0.32, 'rgba(255, 255, 255, 0.12)');
        curtain.addColorStop(0.7, 'rgba(255, 255, 255, 0.03)');
        curtain.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = curtain;
        ctx.fillRect(beamDir > 0 ? scanX - curtainW : scanX, 0, curtainW, height);

        // Soft diffused white bloom + razor-sharp scan beam
        ctx.lineWidth = 6;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.moveTo(scanX, 0);
        ctx.lineTo(scanX, height);
        ctx.stroke();

        ctx.lineWidth = 1.8;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
        ctx.beginPath();
        ctx.moveTo(scanX, 0);
        ctx.lineTo(scanX, height);
        ctx.stroke();

        // Central optical aperture lock ring showing progress
        const ringR = Math.min(54, minDim * 0.27);
        ctx.save();
        ctx.translate(cx, cy);

        ctx.fillStyle = 'rgba(9, 11, 15, 0.54)';
        ctx.beginPath();
        ctx.arc(0, 0, ringR + 12, 0, TWO_PI);
        ctx.fill();

        // Rotating dashed white calibration ticks
        ctx.rotate(tSec * 0.75);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
        ctx.lineWidth = 1.25;
        ctx.setLineDash([4, 7]);
        ctx.beginPath();
        ctx.arc(0, 0, ringR + 7, 0, TWO_PI);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();

        // Pure white progress arc with soft outer halo
        const startA = -Math.PI * 0.5;
        const endA = startA + prog * TWO_PI;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, TWO_PI);
        ctx.stroke();

        ctx.lineCap = 'round';
        ctx.lineWidth = 6.5;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, startA, endA);
        ctx.stroke();

        ctx.lineWidth = 3;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, startA, endA);
        ctx.stroke();

        // Leading comet spark
        const sparkX = cx + Math.cos(endA) * ringR;
        const sparkY = cy + Math.sin(endA) * ringR;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sparkX, sparkY, 3.8, 0, TWO_PI);
        ctx.fill();
      } else if (variant === 'downloading') {
        // ============================================================
        // VARIANT 2: PURE WHITE CONVERGING VORTEX & DOWNWARD BEAM
        // ============================================================
        const ringR = Math.min(54, minDim * 0.29);
        const maxOrbit = minDim * 0.62;

        // Converging orbital white dot vortex pulling particles into the central ring
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const cycle = (tSec * 0.48 * pSpeed[i] + pPhase[i] / TWO_PI) % 1;
          const inward = 1 - cycle;
          const r = ringR + inward * inward * (maxOrbit - ringR) * pRadius[i];
          const theta = pAngle[i] + tSec * (0.9 + (1 - inward) * 2.4) * pSpeed[i];
          const x = cx + Math.cos(theta) * r;
          const y = cy + Math.sin(theta) * r;

          const alpha = Math.sin(cycle * Math.PI) * (0.32 + prog * 0.58) * pBright[i];
          const rad = pSize[i] * (0.65 + (1 - inward) * 0.8);

          const tx = cx + Math.cos(theta - 0.14) * (r + 5);
          const ty = cy + Math.sin(theta - 0.14) * (r + 5);

          ctx.strokeStyle = `rgba(255, 255, 255, ${(alpha * 0.5).toFixed(3)})`;
          ctx.lineWidth = rad * 1.1;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();

          ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, TWO_PI);
          ctx.fill();
        }

        // Expanding white pulse ring
        const pulse = (tSec * 0.85) % 1;
        ctx.strokeStyle = `rgba(255, 255, 255, ${((1 - pulse) * 0.24).toFixed(3)})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR + pulse * 58, 0, TWO_PI);
        ctx.stroke();

        // Pure white progress ring with subtle glow halo
        const startA = -Math.PI * 0.5;
        const endA = startA + prog * TWO_PI;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, 0, TWO_PI);
        ctx.stroke();

        ctx.lineCap = 'round';
        ctx.lineWidth = 7;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, startA, endA);
        ctx.stroke();

        ctx.lineWidth = 3.2;
        ctx.strokeStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, ringR, startA, endA);
        ctx.stroke();

        // Leading comet spark
        const sx = cx + Math.cos(endA) * ringR;
        const sy = cy + Math.sin(endA) * ringR;
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(sx, sy, 3.8, 0, TWO_PI);
        ctx.fill();

        // Animated downward optical arrow inside the ring
        if (rawT < 0.96) {
          const drop = (tSec * 1.6) % 1;
          const arrowY = cy - 12 + Math.sin(drop * TWO_PI) * 5;
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
          ctx.lineWidth = 2.2;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.beginPath();
          ctx.moveTo(cx, arrowY - 11);
          ctx.lineTo(cx, arrowY + 11);
          ctx.moveTo(cx - 8, arrowY + 3);
          ctx.lineTo(cx, arrowY + 11);
          ctx.lineTo(cx + 8, arrowY + 3);
          ctx.stroke();

          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.beginPath();
          ctx.moveTo(cx - 12, cy + 19);
          ctx.lineTo(cx + 12, cy + 19);
          ctx.stroke();
        }
      } else {
        // ============================================================
        // VARIANT 3: PURE WHITE HARMONIC ACOUSTIC DOT-WAVE RESONANCE
        // ============================================================
        const numCols = 38;
        const marginX = Math.max(24, width * 0.08);
        const spanW = width - marginX * 2;
        const ampMax = height * 0.27;
        const envBuild = Math.min(1, tSec * 1.1) * (1 - Math.max(0, (rawT - 0.9) * 3.5));

        const ribbons = [
          { opacityScale: 0.34, freq: 2.3, speed: 4.4, phase: 0.7, amp: 0.82, offsetY: -3 },
          { opacityScale: 0.52, freq: 2.9, speed: -3.6, phase: 2.1, amp: 0.72, offsetY: 3 },
          { opacityScale: 1.0, freq: 2.0, speed: 5.2, phase: 0.0, amp: 1.0, offsetY: 0 },
        ];

        for (let rIdx = 0; rIdx < ribbons.length; rIdx++) {
          const rb = ribbons[rIdx];
          for (let i = 0; i < numCols; i++) {
            const u = i / (numCols - 1);
            const x = marginX + u * spanW;
            const bell = Math.sin(u * Math.PI);
            const focus = bell * bell;
            const wave =
              Math.sin(u * Math.PI * rb.freq * 2 - tSec * rb.speed + rb.phase) *
              Math.cos(u * Math.PI * 1.5 + tSec * 2.1);
            const y = cy + rb.offsetY + wave * ampMax * rb.amp * focus * (0.28 + 0.72 * envBuild);

            const lit = u <= prog;
            const radius = (lit ? 2.2 : 1.35) + focus * (lit ? 3.2 : 1.1);
            const alpha = ((lit ? 0.45 : 0.16) + focus * (lit ? 0.55 : 0.22)) * rb.opacityScale;

            ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.arc(x, y, radius, 0, TWO_PI);
            ctx.fill();
          }
        }

        // Crisp horizontal white progress filament across center
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(marginX, cy);
        ctx.lineTo(marginX + spanW, cy);
        ctx.stroke();

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(marginX, cy);
        ctx.lineTo(marginX + spanW * prog, cy);
        ctx.stroke();
      }

      if (rawT < 1) {
        rafId = requestAnimationFrame(render);
      } else if (!finished) {
        finished = true;
        setPercent(100);
        setDone(true);
        completionTimer = window.setTimeout(() => {
          onCompleteRef.current();
        }, 420);
      }
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      if (completionTimer !== null) window.clearTimeout(completionTimer);
      ro.disconnect();
    };
  }, [variant, durationMs, compact]);

  const activeStageLabel = done
    ? variant === 'downloading'
      ? 'Ready — saving file'
      : variant === 'processing'
        ? 'Cutout complete'
        : 'Ready — starting playback'
    : stages[stageIndex] ?? stages[0];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className="relative rounded-2xl bg-black/40 border border-white/15 overflow-hidden"
    >
      {/* Optional dimmed source image underneath the optical scanner */}
      {previewImageUrl && (
        <div className="absolute inset-0 flex items-center justify-center p-4 pointer-events-none">
          <img
            src={previewImageUrl}
            alt=""
            aria-hidden="true"
            className="max-h-full max-w-full object-contain opacity-38 blur-[1.5px] scale-[0.98]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B0F]/85 via-[#090B0F]/35 to-[#090B0F]/65" />
        </div>
      )}

      {/* 60fps Pure White Optical Canvas Layer */}
      <div className={`relative w-full ${compact ? 'h-44' : 'h-56 sm:h-60'}`}>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="block w-full h-full"
        />

        {/* Center Completion Check Burst */}
        {done && (
          <motion.div
            initial={{ scale: 0.65, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            className="absolute inset-0 flex items-center justify-center pointer-events-none"
          >
            <div className="w-14 h-14 rounded-full bg-white text-[#090B0F] flex items-center justify-center shadow-[0_0_40px_rgba(255,255,255,0.55)]">
              <Check className="w-7 h-7" strokeWidth={2.8} />
            </div>
          </motion.div>
        )}
      </div>

      {/* Crisp Glass Footer Status Strip */}
      <div className="relative z-10 flex items-center justify-between gap-4 px-5 py-3.5 bg-black/45 backdrop-blur-md border-t border-white/10">
        <div className="min-w-0 space-y-0.5">
          <p className="text-sm font-medium text-white truncate">{title}</p>
          <p className="text-xs text-white/60 truncate">
            {activeStageLabel}
            {subtitle ? ` · ${subtitle}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <span className="font-mono text-sm font-semibold tabular-nums text-white">
            {percent}%
          </span>
          {onCancel && !done && (
            <button
              type="button"
              onClick={onCancel}
              className="text-xs text-white/55 hover:text-white transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </div>

      {/* Razor-thin bottom pure white progress hairline */}
      <div className="relative z-10 h-[2px] w-full bg-white/10 overflow-hidden">
        <div
          className="h-full bg-white transition-[width] duration-100"
          style={{ width: `${percent}%` }}
        />
      </div>
    </motion.div>
  );
}
