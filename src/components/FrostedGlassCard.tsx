import React, { useEffect, useRef } from 'react';

interface FrostedGlassCardProps {
  children: React.ReactNode;
  onRectChange?: (rect: DOMRect | null) => void;
  className?: string;
}

export function FrostedGlassCard({
  children,
  onRectChange,
  className = '',
}: FrostedGlassCardProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const latestCoords = useRef<{ x: number; y: number; tiltX: number; tiltY: number } | null>(null);

  useEffect(() => {
    const el = cardRef.current;
    if (!el || !onRectChange) return;

    const notify = () => {
      onRectChange(el.getBoundingClientRect());
    };

    notify();
    const ro = new ResizeObserver(notify);
    ro.observe(el);
    window.addEventListener('resize', notify, { passive: true });
    window.addEventListener('scroll', notify, { passive: true });

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', notify);
      window.removeEventListener('scroll', notify);
      onRectChange(null);
    };
  }, [onRectChange]);

  const flushPointerVars = () => {
    rafRef.current = null;
    const el = cardRef.current;
    const c = latestCoords.current;
    if (!el || !c) return;
    el.style.setProperty('--mx', `${c.x.toFixed(1)}px`);
    el.style.setProperty('--my', `${c.y.toFixed(1)}px`);
    el.style.setProperty('--tilt-x', `${c.tiltX.toFixed(2)}deg`);
    el.style.setProperty('--tilt-y', `${c.tiltY.toFixed(2)}deg`);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Subtle physical optical tilt (±1.6deg max so inputs remain razor sharp and effortless)
    const nx = (x / Math.max(1, rect.width)) * 2 - 1;
    const ny = (y / Math.max(1, rect.height)) * 2 - 1;
    latestCoords.current = {
      x,
      y,
      tiltX: -ny * 1.4,
      tiltY: nx * 1.6,
    };

    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(flushPointerVars);
    }
  };

  const handlePointerEnter = () => {
    cardRef.current?.style.setProperty('--hover', '1');
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (!el) return;
    el.style.setProperty('--hover', '0');
    el.style.setProperty('--tilt-x', '0deg');
    el.style.setProperty('--tilt-y', '0deg');
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  return (
    <div
      ref={cardRef}
      onPointerMove={handlePointerMove}
      onPointerEnter={handlePointerEnter}
      onPointerLeave={handlePointerLeave}
      className={`optic-glass-card rounded-[28px] overflow-hidden ${className}`}
    >
      {/* Optical refraction & caustic overlays (purely GPU composited, pointer-events-none) */}
      <div className="optic-glass-refraction" aria-hidden="true" />
      <div className="optic-glass-caustic" aria-hidden="true" />
      <div className="optic-glass-prism-border" aria-hidden="true" />

      {/* Inner card content */}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
