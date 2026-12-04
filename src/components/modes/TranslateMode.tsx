import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeftRight, Check, Copy, Loader2, Volume2 } from 'lucide-react';
import { LANGUAGES } from '../../data/languages';
import { translateText, type TranslationResult } from '../../utils/translator';
import { GlassSelect } from '../GlassSelect';

export function TranslateMode() {
  const [sourceLang, setSourceLang] = useState<string>('auto');
  const [targetLang, setTargetLang] = useState<string>('ar');
  const [input, setInput] = useState('Hello, how are you today?');
  const [result, setResult] = useState<TranslationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const targetMeta = useMemo(
    () => LANGUAGES.find((l) => l.code === targetLang) ?? LANGUAGES[0],
    [targetLang]
  );

  const detectedName = useMemo(() => {
    if (!result?.detectedSource) return null;
    const found = LANGUAGES.find(
      (l) => l.code.toLowerCase() === result.detectedSource?.toLowerCase()
    );
    return found?.name ?? result.detectedSource.toUpperCase();
  }, [result?.detectedSource]);

  const runTranslation = useCallback(
    async (textToTranslate: string, src: string, tgt: string) => {
      abortRef.current?.abort();
      if (!textToTranslate.trim()) {
        setResult(null);
        setError(null);
        setLoading(false);
        return;
      }

      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);

      try {
        const res = await translateText(textToTranslate, src, tgt, controller.signal);
        if (!controller.signal.aborted) {
          setResult(res);
          setLoading(false);
        }
      } catch (err) {
        if ((err as Error)?.name === 'AbortError') return;
        setError((err as Error)?.message || 'Translation failed.');
        setLoading(false);
      }
    },
    []
  );

  useEffect(() => {
    const timer = window.setTimeout(() => {
      runTranslation(input, sourceLang, targetLang);
    }, 340);
    return () => {
      window.clearTimeout(timer);
    };
  }, [input, sourceLang, targetLang, runTranslation]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const handleSwap = () => {
    const nextSource = targetLang;
    const nextTarget = sourceLang === 'auto' ? result?.detectedSource || 'en' : sourceLang;
    if (nextSource === nextTarget) return;
    setSourceLang(nextSource);
    setTargetLang(nextTarget);
    if (result?.translatedText) {
      setInput(result.translatedText);
    }
  };

  const handleCopy = async () => {
    if (!result?.translatedText) return;
    await navigator.clipboard.writeText(result.translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleSpeakOutput = () => {
    if (!result?.translatedText || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(result.translatedText);
    u.lang = targetMeta.speechCode;
    window.speechSynthesis.speak(u);
  };

  return (
    <div className="space-y-4">
      {/* Language Pair Selector */}
      <div className="flex items-center gap-2.5">
        <div className="flex-1 min-w-0">
          <GlassSelect
            ariaLabel="Source language"
            value={sourceLang}
            onChange={setSourceLang}
            searchable
            searchPlaceholder="Search 56 languages..."
            options={[
              {
                value: 'auto',
                label:
                  sourceLang === 'auto' && detectedName
                    ? `Auto-detect (${detectedName})`
                    : 'Auto-detect',
                sublabel: 'AUTO',
              },
              ...LANGUAGES.map((lang) => ({
                value: lang.code,
                label: lang.name,
                sublabel: lang.nativeName,
              })),
            ]}
          />
        </div>

        <button
          type="button"
          onClick={handleSwap}
          aria-label="Swap languages"
          className="optic-glass-trigger shrink-0 w-10 h-10 rounded-xl text-white flex items-center justify-center transition active:scale-95 cursor-pointer"
        >
          <ArrowLeftRight className="w-4 h-4" />
        </button>

        <div className="flex-1 min-w-0">
          <GlassSelect
            ariaLabel="Target language"
            value={targetLang}
            onChange={setTargetLang}
            searchable
            searchPlaceholder="Search 56 languages..."
            options={LANGUAGES.map((lang) => ({
              value: lang.code,
              label: lang.name,
              sublabel: lang.nativeName,
            }))}
          />
        </div>
      </div>

      {/* Unified Glass Type + Output Split Box */}
      <div className="grid grid-cols-1 md:grid-cols-2 rounded-2xl bg-black/30 border border-white/10 overflow-hidden divide-y md:divide-y-0 md:divide-x divide-white/10">
        <div className="flex flex-col">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            dir="auto"
            rows={5}
            placeholder="Enter text to translate into 56 languages..."
            className="optic-scroll flex-1 w-full resize-none bg-transparent p-4 text-[15px] leading-relaxed text-white placeholder:text-white/35 focus:outline-none"
          />
          <div className="flex items-center justify-between px-4 pb-3 text-xs text-white/40 tabular-nums">
            <span>{input.length} chars</span>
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
        </div>

        <div className="flex flex-col bg-white/[0.025] min-h-[164px]">
          <div className="optic-scroll flex-1 p-4 overflow-y-auto">
            {loading ? (
              <div className="flex items-center gap-2 text-sm text-white/55">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Translating to {targetMeta.name}...</span>
              </div>
            ) : error ? (
              <p className="text-sm text-rose-300 leading-relaxed">{error}</p>
            ) : result?.translatedText ? (
              <p
                dir={targetMeta.rtl ? 'rtl' : 'ltr'}
                className="text-[15px] leading-relaxed text-white whitespace-pre-wrap"
              >
                {result.translatedText}
              </p>
            ) : (
              <p className="text-sm text-white/30">Translation appears here...</p>
            )}
          </div>

          <div className="flex items-center justify-between gap-2 px-4 pb-3 text-xs text-white/45">
            <span>
              {LANGUAGES.length} languages
              {result?.engine === 'browser' && ' · On-device'}
              {result?.engine === 'offline' && ' · Offline lexicon'}
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleSpeakOutput}
                disabled={!result?.translatedText}
                aria-label="Listen to translation"
                className="inline-flex items-center gap-1 text-white/60 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                Listen
              </button>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!result?.translatedText}
                className="inline-flex items-center gap-1 text-white/60 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Quick language shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-xs text-white/50">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="text-white/35">Quick target:</span>
          {[
            { code: 'ar', label: 'Arabic' },
            { code: 'es', label: 'Spanish' },
            { code: 'fr', label: 'French' },
            { code: 'ja', label: 'Japanese' },
            { code: 'de', label: 'German' },
            { code: 'ko', label: 'Korean' },
            { code: 'ru', label: 'Russian' },
          ].map((item) => (
            <button
              key={item.code}
              type="button"
              onClick={() => setTargetLang(item.code)}
              className={`transition-colors cursor-pointer ${
                targetLang === item.code ? 'text-white font-semibold' : 'text-white/55 hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
