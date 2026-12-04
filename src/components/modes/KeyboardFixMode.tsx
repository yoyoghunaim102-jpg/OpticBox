import { useMemo, useState } from 'react';
import { ArrowLeftRight, Check, Copy, CornerDownLeft } from 'lucide-react';
import {
  KEYBOARD_LAYOUTS,
  QUICK_KEY_EXAMPLES,
  convertKeyboardLayout,
  detectAndFixLayout,
} from '../../utils/keyboardFixer';
import { GlassSelect } from '../GlassSelect';

export function KeyboardFixMode() {
  const [input, setInput] = useState('اثغ');
  const [autoMode, setAutoMode] = useState(true);
  const [fromLayout, setFromLayout] = useState('ar');
  const [toLayout, setToLayout] = useState('en');
  const [copied, setCopied] = useState(false);

  const autoResult = useMemo(() => detectAndFixLayout(input), [input]);

  const effectiveFrom = autoMode ? autoResult.fromLayout : fromLayout;
  const effectiveTo = autoMode ? autoResult.toLayout : toLayout;

  const convertedText = useMemo(() => {
    if (!input) return '';
    return autoMode ? autoResult.converted : convertKeyboardLayout(input, fromLayout, toLayout);
  }, [input, autoMode, autoResult, fromLayout, toLayout]);

  const fromMeta = KEYBOARD_LAYOUTS.find((l) => l.id === effectiveFrom);
  const toMeta = KEYBOARD_LAYOUTS.find((l) => l.id === effectiveTo);

  const handleCopy = async () => {
    if (!convertedText) return;
    await navigator.clipboard.writeText(convertedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSwapManual = () => {
    setAutoMode(false);
    setFromLayout(effectiveTo);
    setToLayout(effectiveFrom);
    if (convertedText) setInput(convertedText);
  };

  const applyExample = (ex: (typeof QUICK_KEY_EXAMPLES)[number]) => {
    setInput(ex.text);
    setFromLayout(ex.from);
    setToLayout(ex.to);
    setAutoMode(false);
  };

  return (
    <div className="space-y-4">
      {/* Auto vs Manual Layout Controls */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center p-1 rounded-xl bg-black/35 border border-white/10">
          <button
            type="button"
            onClick={() => setAutoMode(true)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              autoMode ? 'bg-white text-[#090B0F]' : 'text-white/65 hover:text-white'
            }`}
          >
            Auto-Detect
          </button>
          <button
            type="button"
            onClick={() => {
              setAutoMode(false);
              setFromLayout(effectiveFrom);
              setToLayout(effectiveTo);
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
              !autoMode ? 'bg-white text-[#090B0F]' : 'text-white/65 hover:text-white'
            }`}
          >
            Manual Pair
          </button>
        </div>

        <div className="flex-1 min-w-[220px] flex items-center gap-2">
          <div className="flex-1 min-w-0">
            <GlassSelect
              ariaLabel="Typed layout"
              size="sm"
              value={effectiveFrom}
              onChange={(val) => {
                setAutoMode(false);
                setFromLayout(val);
              }}
              searchable={false}
              options={KEYBOARD_LAYOUTS.map((l) => ({
                value: l.id,
                label: l.name,
                sublabel: l.nativeName,
              }))}
            />
          </div>

          <button
            type="button"
            onClick={handleSwapManual}
            aria-label="Swap keyboard layouts"
            className="optic-glass-trigger shrink-0 w-9 h-9 rounded-xl text-white flex items-center justify-center transition active:scale-95 cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" />
          </button>

          <div className="flex-1 min-w-0">
            <GlassSelect
              ariaLabel="Intended layout"
              size="sm"
              value={effectiveTo}
              onChange={(val) => {
                setAutoMode(false);
                setToLayout(val);
              }}
              searchable={false}
              options={KEYBOARD_LAYOUTS.map((l) => ({
                value: l.id,
                label: l.name,
                sublabel: l.nativeName,
              }))}
            />
          </div>
        </div>
      </div>

      {/* Signature Glass Type Box + Instant Fixed Output */}
      <div className="rounded-2xl bg-black/30 border border-white/10 overflow-hidden divide-y divide-white/10">
        <div className="p-4">
          <div className="flex items-center justify-between text-xs text-white/45 mb-2">
            <span>Mistyped text ({fromMeta?.nativeName})</span>
            {input && (
              <button
                type="button"
                onClick={() => setInput('')}
                className="text-white/50 hover:text-white transition-colors cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            dir="auto"
            rows={2}
            placeholder="Type mistyped text like اثغ or lvpfh or ghbdtn..."
            className="optic-scroll w-full resize-none bg-transparent text-lg font-medium text-white placeholder:text-white/30 focus:outline-none"
          />
        </div>

        <div className="p-4 bg-white/[0.03]">
          <div className="flex items-center justify-between gap-2 text-xs text-white/50 mb-2">
            <span>
              Fixed output ({toMeta?.name})
              {autoMode && ' · Auto-matched'}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => convertedText && setInput(convertedText)}
                disabled={!convertedText}
                className="inline-flex items-center gap-1 text-white/60 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                <CornerDownLeft className="w-3.5 h-3.5" />
                Use as input
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!convertedText}
                className="inline-flex items-center gap-1 text-white/85 hover:text-white font-medium disabled:opacity-30 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>

          <div
            dir={toMeta?.rtl ? 'rtl' : 'ltr'}
            className="min-h-[44px] text-2xl font-semibold tracking-tight text-white break-words whitespace-pre-wrap"
          >
            {convertedText || <span className="text-base font-normal text-white/30">Repaired text appears instantaneously...</span>}
          </div>

          {/* Alternative layout candidates when auto-detecting Latin input */}
          {autoMode && autoResult.candidates.length > 1 && input.trim() && (
            <div className="mt-3 pt-3 border-t border-white/8 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
              <span className="text-white/40">Other layouts:</span>
              {autoResult.candidates.slice(0, 4).map((cand) => (
                <button
                  key={`${cand.from}-${cand.to}`}
                  type="button"
                  onClick={() => {
                    setAutoMode(false);
                    setFromLayout(cand.from);
                    setToLayout(cand.to);
                  }}
                  className="text-white/65 hover:text-white transition-colors cursor-pointer"
                >
                  <span className="text-white/40 mr-1.5">{cand.to.toUpperCase()}:</span>
                  <span className="font-medium text-white/90">{cand.result}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Clickable Real Examples */}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
        <span className="text-white/40">Try examples:</span>
        {QUICK_KEY_EXAMPLES.map((ex) => (
          <button
            key={ex.label}
            type="button"
            onClick={() => applyExample(ex)}
            className="text-white/70 hover:text-white transition-colors cursor-pointer font-mono"
            title={ex.hint}
          >
            {ex.label}
          </button>
        ))}
      </div>
    </div>
  );
}
