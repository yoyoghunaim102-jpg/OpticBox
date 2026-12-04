import { useCallback, useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Check, Copy, Download, FileCode2, Wand2 } from 'lucide-react';
import {
  COMMON_EXTENSIONS,
  detectCodeLanguage,
  downloadCodeAsFile,
} from '../../utils/codeDetector';
import { GlassSelect } from '../GlassSelect';
import { OpticalProcessStage } from '../OpticalProcessStage';

interface CodeFileModeProps {
  onOpticalPulse?: () => void;
}

const DEFAULT_CODE = `export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t;
}

console.log(lerp(0, 100, 0.25));
`;

const DOWNLOAD_STAGES = [
  'Inspecting syntax and character encoding...',
  'Normalizing line endings and whitespace...',
  'Building UTF-8 binary file stream...',
  'Sealing package for download...',
];

export function CodeFileMode({ onOpticalPulse }: CodeFileModeProps) {
  const [code, setCode] = useState(DEFAULT_CODE);
  const [fileName, setFileName] = useState('lerp');
  const [extension, setExtension] = useState('ts');
  const [autoExt, setAutoExt] = useState(true);
  const [lineEnding, setLineEnding] = useState<'lf' | 'crlf'>('lf');
  const [copied, setCopied] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const [lastSaved, setLastSaved] = useState<string | null>(null);

  const detected = useMemo(() => detectCodeLanguage(code), [code]);

  const activeExt = autoExt ? detected.extension : extension;
  const targetFileLabel = `${fileName.trim() || detected.suggestedName}.${activeExt || 'txt'}`;

  const stats = useMemo(() => {
    const lines = code ? code.split(/\r?\n/).length : 0;
    const bytes = new TextEncoder().encode(code).length;
    const sizeLabel = bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
    return { lines, chars: code.length, sizeLabel };
  }, [code]);

  const isJson = useMemo(() => {
    const t = code.trim();
    if (!t || (t[0] !== '{' && t[0] !== '[')) return false;
    try {
      JSON.parse(t);
      return true;
    } catch {
      return false;
    }
  }, [code]);

  const handleCodeChange = (next: string) => {
    setCode(next);
    setLastSaved(null);
    if (autoExt) {
      const spec = detectCodeLanguage(next);
      setExtension(spec.extension);
      if (!fileName || fileName === 'snippet' || fileName === 'lerp') {
        setFileName(spec.suggestedName);
      }
    }
  };

  const handleStartDownload = () => {
    if (!code || isDownloading) return;
    setLastSaved(null);
    onOpticalPulse?.();
    setIsDownloading(true);
  };

  const finishDownload = useCallback(() => {
    const saved = downloadCodeAsFile(
      code,
      fileName || detected.suggestedName,
      activeExt,
      lineEnding
    );
    onOpticalPulse?.();
    setIsDownloading(false);
    setLastSaved(saved);
    window.setTimeout(() => setLastSaved(null), 3200);
  }, [code, fileName, detected.suggestedName, activeExt, lineEnding, onOpticalPulse]);

  const handleCopy = async () => {
    if (!code) return;
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(code);
      setCode(JSON.stringify(parsed, null, 2));
    } catch {
      // ignore invalid json
    }
  };

  return (
    <div className="space-y-4">
      <AnimatePresence mode="wait">
        {isDownloading ? (
          <OpticalProcessStage
            key="code-downloading"
            variant="downloading"
            durationMs={3700}
            stages={DOWNLOAD_STAGES}
            title={`Packaging ${targetFileLabel}`}
            subtitle={`${stats.lines} lines · ${stats.sizeLabel} · ${lineEnding.toUpperCase()}`}
            onComplete={finishDownload}
            onCancel={() => setIsDownloading(false)}
          />
        ) : (
          <div
            key="code-editor"
            className="rounded-2xl bg-black/35 border border-white/10 focus-within:border-white/28 transition-colors overflow-hidden"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-white/8 text-xs text-white/50">
              <div className="flex items-center gap-2 min-w-0">
                <FileCode2 className="w-3.5 h-3.5 text-white/60 shrink-0" />
                <span className="truncate text-white/80 font-medium">{detected.language}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums whitespace-nowrap">{stats.lines} lines</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums whitespace-nowrap">{stats.sizeLabel}</span>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {isJson && (
                  <button
                    type="button"
                    onClick={handleFormatJson}
                    className="inline-flex items-center gap-1 text-white/65 hover:text-white transition-colors cursor-pointer"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    Beautify
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!code}
                  className="inline-flex items-center gap-1 text-white/60 hover:text-white disabled:opacity-30 transition-colors cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-300" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copied ? 'Copied' : 'Copy'}
                </button>
                {code && (
                  <button
                    type="button"
                    onClick={() => setCode('')}
                    className="text-white/45 hover:text-white transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            <textarea
              value={code}
              onChange={(e) => handleCodeChange(e.target.value)}
              spellCheck={false}
              rows={6}
              placeholder="Paste any code, config, markup, or script here..."
              className="optic-scroll w-full resize-none bg-transparent px-4 py-3.5 font-mono text-[13px] leading-relaxed text-white/95 placeholder:text-white/30 focus:outline-none"
            />
          </div>
        )}
      </AnimatePresence>

      {/* File Name + Any Custom Extension + Preset Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
        <div className="sm:col-span-5 space-y-1.5">
          <label htmlFor="code-filename" className="block text-xs font-medium text-white/60">
            File name
          </label>
          <input
            id="code-filename"
            type="text"
            value={fileName}
            disabled={isDownloading}
            onChange={(e) => setFileName(e.target.value)}
            placeholder="script"
            className="w-full h-10 rounded-xl bg-black/35 border border-white/12 px-3 font-mono text-sm text-white placeholder:text-white/30 focus:border-white/35 focus:outline-none disabled:opacity-50"
          />
        </div>

        <div className="sm:col-span-3 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="code-ext" className="font-medium text-white/60">
              Any extension
            </label>
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => {
                setAutoExt(true);
                setExtension(detected.extension);
              }}
              className={`text-[11px] cursor-pointer transition-colors disabled:opacity-40 ${
                autoExt ? 'text-white' : 'text-white/45 hover:text-white'
              }`}
            >
              Auto
            </button>
          </div>
          <div className="flex items-center h-10 rounded-xl bg-black/35 border border-white/12 px-3 focus-within:border-white/35">
            <span className="font-mono text-sm text-white/45 select-none">.</span>
            <input
              id="code-ext"
              type="text"
              value={activeExt}
              disabled={isDownloading}
              onChange={(e) => {
                setAutoExt(false);
                setExtension(e.target.value.replace(/^\.+/, '').replace(/\s+/g, ''));
              }}
              placeholder="py, ts, glsl..."
              className="w-full bg-transparent font-mono text-sm text-white focus:outline-none disabled:opacity-50"
            />
          </div>
        </div>

        <div className="sm:col-span-4 space-y-1.5">
          <label htmlFor="code-preset" className="block text-xs font-medium text-white/60">
            Quick type
          </label>
          <GlassSelect
            id="code-preset"
            ariaLabel="Quick file type"
            value={COMMON_EXTENSIONS.some((e) => e.ext === activeExt) ? activeExt : '__custom__'}
            onChange={(val) => {
              if (val === '__custom__' || isDownloading) return;
              setAutoExt(false);
              setExtension(val);
            }}
            searchable
            searchPlaceholder="Search file types..."
            options={[
              ...(!COMMON_EXTENSIONS.some((e) => e.ext === activeExt)
                ? [
                    {
                      value: '__custom__',
                      label: `Custom (.${activeExt || 'txt'})`,
                      sublabel: 'CUSTOM',
                    },
                  ]
                : []),
              ...COMMON_EXTENSIONS.map((item) => ({
                value: item.ext,
                label: item.label,
                sublabel: `.${item.ext}`,
              })),
            ]}
          />
        </div>
      </div>

      {/* Footer Export Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 text-xs text-white/50">
          <div className="inline-flex items-center p-0.5 rounded-lg bg-black/35 border border-white/10">
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => setLineEnding('lf')}
              className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition cursor-pointer ${
                lineEnding === 'lf' ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white'
              }`}
            >
              LF
            </button>
            <button
              type="button"
              disabled={isDownloading}
              onClick={() => setLineEnding('crlf')}
              className={`px-2.5 py-1 rounded-md font-mono text-[11px] transition cursor-pointer ${
                lineEnding === 'crlf' ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white'
              }`}
            >
              CRLF
            </button>
          </div>
          {lastSaved && <span className="text-emerald-300 font-mono">Saved {lastSaved}</span>}
        </div>

        <button
          type="button"
          onClick={handleStartDownload}
          disabled={!code || isDownloading}
          className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white text-[#090B0F] text-sm font-semibold hover:bg-white/90 active:scale-[0.98] disabled:opacity-35 disabled:cursor-not-allowed transition cursor-pointer whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          {isDownloading ? 'Packaging...' : `Download ${targetFileLabel}`}
        </button>
      </div>
    </div>
  );
}
