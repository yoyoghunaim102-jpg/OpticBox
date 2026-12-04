import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { MODES, type ModeId } from './types';
import { ReactiveDotCanvas, type DotCanvasHandle } from './components/ReactiveDotCanvas';
import { FrostedGlassCard } from './components/FrostedGlassCard';
import { ReadAloudMode } from './components/modes/ReadAloudMode';
import { TranslateMode } from './components/modes/TranslateMode';
import { KeyboardFixMode } from './components/modes/KeyboardFixMode';
import { CodeFileMode } from './components/modes/CodeFileMode';
import { BgRemoveMode } from './components/modes/BgRemoveMode';

function renderModePanel(modeId: ModeId, onOpticalPulse: () => void) {
  switch (modeId) {
    case 'read-aloud':
      return <ReadAloudMode onOpticalPulse={onOpticalPulse} />;
    case 'translate':
      return <TranslateMode />;
    case 'keyboard-fix':
      return <KeyboardFixMode />;
    case 'code-file':
      return <CodeFileMode onOpticalPulse={onOpticalPulse} />;
    case 'bg-remove':
      return <BgRemoveMode onOpticalPulse={onOpticalPulse} />;
  }
}

export default function App() {
  const [activeIndex, setActiveIndex] = useState(0);
  // +1 = moved right (next mode, dots rush LEFT); -1 = moved left (prev mode, dots rush RIGHT)
  const [navDirection, setNavDirection] = useState<1 | -1>(1);
  const dotCanvasRef = useRef<DotCanvasHandle | null>(null);

  const activeMode = MODES[activeIndex];
  const prevMode = MODES[(activeIndex - 1 + MODES.length) % MODES.length];
  const nextMode = MODES[(activeIndex + 1) % MODES.length];

  const handleCardRectChange = useCallback((rect: DOMRect | null) => {
    dotCanvasRef.current?.updateCardRect(rect);
  }, []);

  const triggerOpticalPulse = useCallback(() => {
    dotCanvasRef.current?.triggerRipple();
  }, []);

  const switchMode = useCallback((step: 1 | -1) => {
    setNavDirection(step);
    // Dots react in the OPPOSITE direction of the button pressed
    dotCanvasRef.current?.triggerImpulse(step === 1 ? -1 : 1);
    setActiveIndex((prev) => (prev + step + MODES.length) % MODES.length);
  }, []);

  const jumpToMode = useCallback(
    (targetIdx: number) => {
      if (targetIdx === activeIndex) return;
      const step: 1 | -1 = targetIdx > activeIndex ? 1 : -1;
      setNavDirection(step);
      dotCanvasRef.current?.triggerImpulse(step === 1 ? -1 : 1);
      setActiveIndex(targetIdx);
    },
    [activeIndex]
  );

  // Keyboard arrow navigation when user is not editing text inside an input/textarea/select
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'TEXTAREA' ||
          target.tagName === 'INPUT' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.getAttribute('aria-expanded') === 'true' ||
          Boolean(target.closest('[role="listbox"]')));

      if (isEditing && !e.altKey) return;

      if (e.key === 'ArrowRight') {
        e.preventDefault();
        switchMode(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        switchMode(-1);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [switchMode]);

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between overflow-x-hidden">
      {/* Reactive 60fps Dot Field Background */}
      <ReactiveDotCanvas ref={dotCanvasRef} />

      {/* Clean 3-Zone Top Navigation Bar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-6 sm:px-10 pt-6 pb-2 flex items-center justify-between gap-8">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            jumpToMode(0);
          }}
          className="text-base font-bold tracking-tight text-white whitespace-nowrap shrink-0"
        >
          OpticBox
        </a>

        <nav
          aria-label="Utility modes"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          {MODES.map((mode, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => jumpToMode(idx)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive ? 'text-white' : 'text-white/50 hover:text-white/85'
                }`}
              >
                {mode.label}
                {isActive && (
                  <motion.span
                    layoutId="active-nav-underline"
                    transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-white rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => switchMode(1)}
            className="text-xs font-medium text-white/75 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Next: {nextMode.label}
          </button>
        </div>
      </header>

      {/* Main Stage: Left White-Circle Button — Refractive Frosted Glass Card — Right White-Circle Button */}
      <main className="relative z-10 flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-6 sm:py-10 flex items-center justify-center">
        <div className="w-full flex items-center justify-center gap-4 sm:gap-8 lg:gap-12">
          {/* LEFT MODE SWITCH BUTTON: Black Arrow on White Circle */}
          <button
            type="button"
            onClick={() => switchMode(-1)}
            aria-label={`Previous mode: ${prevMode.label}`}
            title={`Previous: ${prevMode.label}`}
            className="hidden sm:flex shrink-0 w-13 h-13 lg:w-14 lg:h-14 rounded-full bg-white text-[#090B0F] items-center justify-center shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:scale-[1.07] active:scale-[0.91] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white transition-transform duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 lg:w-6 lg:h-6" strokeWidth={2.4} />
          </button>

          {/* Center Frosted Glass Card Viewport (Single composited backdrop-filter during transitions for constant 60fps) */}
          <div className="w-full max-w-[740px] min-w-0">
            <AnimatePresence mode="wait" initial={false} custom={navDirection}>
              <motion.div
                key={activeMode.id}
                custom={navDirection}
                variants={{
                  enter: (dir: 1 | -1) => ({
                    x: dir * 68,
                    opacity: 0,
                    scale: 0.968,
                  }),
                  center: {
                    x: 0,
                    opacity: 1,
                    scale: 1,
                    transition: {
                      duration: 0.38,
                      ease: [0.16, 1, 0.3, 1],
                    },
                  },
                  exit: (dir: 1 | -1) => ({
                    x: -dir * 68,
                    opacity: 0,
                    scale: 0.968,
                    transition: {
                      duration: 0.16,
                      ease: [0.4, 0, 1, 1],
                    },
                  }),
                }}
                initial="enter"
                animate="center"
                exit="exit"
                style={{ willChange: 'transform, opacity' }}
              >
                <FrostedGlassCard onRectChange={handleCardRectChange}>
                  <div className="p-6 sm:p-8 space-y-6">
                    {/* Card Header — clean unboxed typography */}
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-white/50 font-mono tabular-nums">
                          <span>
                            {activeMode.index} / 0{MODES.length}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans text-white/65">{activeMode.label}</span>
                        </div>
                        <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-white leading-tight [text-wrap:balance]">
                          {activeMode.title}
                        </h1>
                        <p className="text-sm text-white/60 leading-relaxed max-w-xl">
                          {activeMode.subtitle}
                        </p>
                      </div>
                    </div>

                    {/* Active Mode Workspace */}
                    {renderModePanel(activeMode.id, triggerOpticalPulse)}
                  </div>
                </FrostedGlassCard>
              </motion.div>
            </AnimatePresence>

            {/* Mobile Left / Right White-Circle Black-Arrow Controls */}
            <div className="flex sm:hidden items-center justify-between mt-5 px-2">
              <button
                type="button"
                onClick={() => switchMode(-1)}
                aria-label={`Previous mode: ${prevMode.label}`}
                className="w-12 h-12 rounded-full bg-white text-[#090B0F] flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer"
              >
                <ArrowLeft className="w-5 h-5" strokeWidth={2.4} />
              </button>

              <span className="text-xs text-white/60 font-mono tabular-nums">
                {activeMode.index} / 0{MODES.length} · {activeMode.label}
              </span>

              <button
                type="button"
                onClick={() => switchMode(1)}
                aria-label={`Next mode: ${nextMode.label}`}
                className="w-12 h-12 rounded-full bg-white text-[#090B0F] flex items-center justify-center shadow-[0_10px_28px_rgba(0,0,0,0.65)] active:scale-90 transition-transform cursor-pointer"
              >
                <ArrowRight className="w-5 h-5" strokeWidth={2.4} />
              </button>
            </div>
          </div>

          {/* RIGHT MODE SWITCH BUTTON: Black Arrow on White Circle */}
          <button
            type="button"
            onClick={() => switchMode(1)}
            aria-label={`Next mode: ${nextMode.label}`}
            title={`Next: ${nextMode.label}`}
            className="hidden sm:flex shrink-0 w-13 h-13 lg:w-14 lg:h-14 rounded-full bg-white text-[#090B0F] items-center justify-center shadow-[0_14px_34px_rgba(0,0,0,0.65)] hover:scale-[1.07] active:scale-[0.91] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white transition-transform duration-150 cursor-pointer"
          >
            <ArrowRight className="w-5 h-5 lg:w-6 lg:h-6" strokeWidth={2.4} />
          </button>
        </div>
      </main>

      {/* Quiet Mode Progress Indicators & Footer */}
      <footer className="relative z-10 w-full max-w-[1280px] mx-auto px-6 sm:px-10 pb-6 pt-2 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/40">
        <div className="flex items-center gap-2" role="tablist" aria-label="Mode selector">
          {MODES.map((m, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`Switch to ${m.label}`}
                onClick={() => jumpToMode(idx)}
                className={`h-1.5 rounded-full transition-all duration-200 cursor-pointer ${
                  active ? 'w-7 bg-white' : 'w-1.5 bg-white/25 hover:bg-white/50'
                }`}
              />
            );
          })}
        </div>

        <p className="text-white/40">
          Use left / right arrows or press <span className="font-mono text-white/60">←</span>{' '}
          <span className="font-mono text-white/60">→</span> to switch modes
        </p>
      </footer>
    </div>
  );
}
