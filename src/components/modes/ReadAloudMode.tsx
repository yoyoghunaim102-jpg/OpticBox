import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Pause, Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { GlassSelect } from '../GlassSelect';
import { OpticalProcessStage } from '../OpticalProcessStage';

interface ReadAloudModeProps {
  onOpticalPulse?: () => void;
}

const SAMPLES = [
  {
    label: 'English',
    lang: 'en',
    text: 'Precision glass refracts light along every movement, turning quiet utility into a tactile instrument.',
  },
  {
    label: 'Arabic',
    lang: 'ar',
    text: 'مرحباً بك في أوبتيك بوكس، حيث يمكنك الاستماع إلى أي نص بوضوح وسرعة طبيعية.',
  },
  {
    label: 'French',
    lang: 'fr',
    text: 'La lumière traverse le verre dépoli avec une fluidité constante et naturelle.',
  },
];

const LOADING_STAGES = [
  'Calibrating selected voice profile...',
  'Mapping phrasing and word boundaries...',
  'Shaping speech rate and pitch curve...',
  'Synchronizing acoustic output...',
];

export function ReadAloudMode({ onOpticalPulse }: ReadAloudModeProps) {
  const [text, setText] = useState(SAMPLES[0].text);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [rate, setRate] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [status, setStatus] = useState<'idle' | 'loading' | 'speaking' | 'paused'>('idle');
  const [charIndex, setCharIndex] = useState<number>(-1);
  const [error, setError] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const isSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices();
      if (list.length > 0) {
        setVoices(list);
        setSelectedVoiceURI((prev) => {
          if (prev && list.some((v) => v.voiceURI === prev)) return prev;
          const preferred =
            list.find((v) => v.default) ||
            list.find((v) => v.lang.toLowerCase().startsWith('en')) ||
            list[0];
          return preferred?.voiceURI ?? '';
        });
      }
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const wordCount = useMemo(() => {
    const trimmed = text.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [text]);

  const selectedVoice = useMemo(
    () => voices.find((v) => v.voiceURI === selectedVoiceURI) ?? null,
    [voices, selectedVoiceURI]
  );

  const startActualSpeech = useCallback(() => {
    if (!isSupported) {
      setStatus('idle');
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) {
      setStatus('idle');
      return;
    }

    onOpticalPulse?.();
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(trimmed);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
      utterance.lang = selectedVoice.lang;
    }
    utterance.rate = rate;
    utterance.pitch = pitch;

    utterance.onstart = () => {
      setStatus('speaking');
      setCharIndex(0);
    };
    utterance.onboundary = (event) => {
      if (typeof event.charIndex === 'number') {
        setCharIndex(event.charIndex);
      }
    };
    utterance.onend = () => {
      setStatus('idle');
      setCharIndex(-1);
    };
    utterance.onerror = (event) => {
      if (event.error !== 'interrupted' && event.error !== 'canceled') {
        setError(`Playback error: ${event.error}`);
      }
      setStatus('idle');
      setCharIndex(-1);
    };

    utteranceRef.current = utterance;
    setStatus('speaking');
    window.speechSynthesis.speak(utterance);
  }, [isSupported, text, selectedVoice, rate, pitch, onOpticalPulse]);

  const handleSpeak = () => {
    if (!isSupported) {
      setError('Speech synthesis is not supported in this browser.');
      return;
    }
    const trimmed = text.trim();
    if (!trimmed) return;

    setError(null);

    if (status === 'paused') {
      window.speechSynthesis.resume();
      setStatus('speaking');
      return;
    }

    // Prime browser speech synthesis synchronously during click gesture so playback unlocks cleanly after loading
    window.speechSynthesis.cancel();
    const primer = new SpeechSynthesisUtterance('');
    primer.volume = 0;
    window.speechSynthesis.speak(primer);

    onOpticalPulse?.();
    setStatus('loading');
  };

  const handlePause = () => {
    if (!isSupported || status !== 'speaking') return;
    window.speechSynthesis.pause();
    setStatus('paused');
  };

  const handleStop = () => {
    if (isSupported) window.speechSynthesis.cancel();
    setStatus('idle');
    setCharIndex(-1);
  };

  const applySample = (sample: (typeof SAMPLES)[number]) => {
    handleStop();
    setText(sample.text);
    const matchingVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(sample.lang.toLowerCase())
    );
    if (matchingVoice) setSelectedVoiceURI(matchingVoice.voiceURI);
  };

  const progressPercent = useMemo(() => {
    if (status !== 'speaking' && status !== 'paused') return 0;
    if (charIndex < 0 || text.length === 0) return 0;
    return Math.min(100, Math.round((charIndex / text.length) * 100));
  }, [status, charIndex, text.length]);

  const activeWordSlice = useMemo(() => {
    if ((status !== 'speaking' && status !== 'paused') || charIndex < 0) return null;
    const trimmed = text.trim();
    const rest = trimmed.slice(charIndex);
    const match = rest.match(/^\S+/);
    const wordLen = match ? match[0].length : 0;
    return {
      before: trimmed.slice(0, charIndex),
      current: trimmed.slice(charIndex, charIndex + wordLen),
      after: trimmed.slice(charIndex + wordLen),
    };
  }, [status, charIndex, text]);

  return (
    <div className="space-y-5">
      <AnimatePresence mode="wait">
        {status === 'loading' ? (
          <OpticalProcessStage
            key="speech-loading"
            variant="loading"
            durationMs={3500}
            stages={LOADING_STAGES}
            title="Preparing Voice Playback"
            subtitle={selectedVoice ? `${selectedVoice.name} · ${rate.toFixed(1)}×` : `${rate.toFixed(1)}× speed`}
            compact
            onComplete={startActualSpeech}
            onCancel={handleStop}
          />
        ) : (
          <div
            key="speech-editor"
            className="relative rounded-2xl bg-black/30 border border-white/10 focus-within:border-white/28 transition-colors"
          >
            <textarea
              value={text}
              onChange={(e) => {
                if (status !== 'idle') handleStop();
                setText(e.target.value);
              }}
              dir="auto"
              rows={4}
              placeholder="Type or paste anything here to hear it read aloud..."
              className="optic-scroll w-full resize-none bg-transparent px-4 pt-4 pb-10 text-[15px] leading-relaxed text-white placeholder:text-white/35 focus:outline-none"
            />

            {/* Quiet bottom metadata strip inside the type box */}
            <div className="flex items-center justify-between gap-4 px-4 pb-3 text-xs text-white/45">
              <div className="flex items-center gap-2 tabular-nums">
                <span>{wordCount} words</span>
                <span aria-hidden="true">·</span>
                <span>{text.length} chars</span>
              </div>
              <div className="flex items-center gap-3">
                {SAMPLES.map((s) => (
                  <button
                    key={s.label}
                    type="button"
                    onClick={() => applySample(s)}
                    className="text-white/55 hover:text-white transition-colors whitespace-nowrap cursor-pointer"
                  >
                    {s.label}
                  </button>
                ))}
                {text && (
                  <button
                    type="button"
                    onClick={() => {
                      handleStop();
                      setText('');
                    }}
                    aria-label="Clear text"
                    className="text-white/45 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Live spoken word highlight strip when active */}
      {activeWordSlice && (
        <div className="space-y-2 px-1">
          <div className="h-[2px] w-full rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-white transition-[width] duration-150"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <p dir="auto" className="text-xs leading-relaxed text-white/45 line-clamp-2">
            <span className="text-white/60">{activeWordSlice.before}</span>
            <span className="text-white font-semibold underline decoration-white/60 underline-offset-4">
              {activeWordSlice.current}
            </span>
            <span>{activeWordSlice.after}</span>
          </p>
        </div>
      )}

      {/* Voice, Speed & Pitch Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
        <div className="sm:col-span-6 space-y-1.5">
          <label htmlFor="speech-voice" className="block text-xs font-medium text-white/60">
            Voice
          </label>
          <GlassSelect
            id="speech-voice"
            ariaLabel="Voice"
            value={selectedVoiceURI}
            onChange={(val) => {
              if (status !== 'idle') handleStop();
              setSelectedVoiceURI(val);
            }}
            searchPlaceholder="Search voices or language..."
            options={
              voices.length === 0
                ? [{ value: '', label: 'System Default Voice' }]
                : voices.map((v) => ({
                    value: v.voiceURI,
                    label: v.name,
                    sublabel: v.lang,
                  }))
            }
          />
        </div>

        <div className="sm:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/60">Speed</span>
            <span className="font-mono tabular-nums text-white/85">{rate.toFixed(1)}×</span>
          </div>
          <div className="h-10 flex items-center">
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.1}
              value={rate}
              onChange={(e) => setRate(parseFloat(e.target.value))}
              aria-label="Speech speed"
              className="optic-slider w-full"
            />
          </div>
        </div>

        <div className="sm:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-white/60">Pitch</span>
            <span className="font-mono tabular-nums text-white/85">{pitch.toFixed(1)}</span>
          </div>
          <div className="h-10 flex items-center">
            <input
              type="range"
              min={0.5}
              max={1.8}
              step={0.1}
              value={pitch}
              onChange={(e) => setPitch(parseFloat(e.target.value))}
              aria-label="Speech pitch"
              className="optic-slider w-full"
            />
          </div>
        </div>
      </div>

      {error && <p className="text-xs text-rose-300">{error}</p>}

      {/* Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-2 text-xs text-white/50">
          <Volume2 className="w-3.5 h-3.5 text-white/60" />
          <span>
            {status === 'loading'
              ? 'Calibrating voice stream'
              : status === 'speaking'
                ? 'Reading aloud'
                : status === 'paused'
                  ? 'Paused'
                  : isSupported
                    ? 'Local browser voice engine'
                    : 'Speech unavailable'}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {status === 'speaking' ? (
            <button
              type="button"
              onClick={handlePause}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white text-[#090B0F] text-sm font-semibold hover:bg-white/90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
            >
              <Pause className="w-4 h-4 fill-current" />
              Pause
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSpeak}
              disabled={!text.trim() || status === 'loading'}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white text-[#090B0F] text-sm font-semibold hover:bg-white/90 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              {status === 'paused' ? 'Resume' : status === 'loading' ? 'Preparing...' : 'Read Aloud'}
            </button>
          )}

          {(status === 'speaking' || status === 'paused') && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/18 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
