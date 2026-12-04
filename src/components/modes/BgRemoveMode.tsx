import React, { useCallback, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, Image as ImageIcon, Pipette, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import {
  createSampleStudioImage,
  processBackgroundRemoval,
  type BgRemoveResult,
} from '../../utils/bgRemover';
import { OpticalProcessStage } from '../OpticalProcessStage';

interface BgRemoveModeProps {
  onOpticalPulse?: () => void;
}

const PROCESSING_STAGES = [
  'Sampling border palette in CIE-Lab space...',
  'Clustering background gradients and shadows...',
  'Tracing foreground contours and alpha mask...',
  'Decontaminating color spill along edges...',
];

const DOWNLOAD_STAGES = [
  'Encoding 32-bit RGBA alpha channel...',
  'Compressing lossless PNG transparency...',
  'Preparing transparent cutout file...',
];

export function BgRemoveMode({ onOpticalPulse }: BgRemoveModeProps) {
  const [sourceCanvas, setSourceCanvas] = useState<HTMLCanvasElement | null>(null);
  const [sourcePreviewUrl, setSourcePreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState('cutout');
  const [tolerance, setTolerance] = useState(28);
  const [softness, setSoftness] = useState(10);
  const [segMode, setSegMode] = useState<'edge' | 'global'>('edge');
  const [decontaminate, setDecontaminate] = useState(true);
  const [extraSamples, setExtraSamples] = useState<Array<[number, number, number]>>([]);
  const [result, setResult] = useState<BgRemoveResult | null>(null);
  const [phase, setPhase] = useState<'empty' | 'processing' | 'ready' | 'downloading'>('empty');
  const [dirtyParams, setDirtyParams] = useState(false);
  const [processRunId, setProcessRunId] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const pendingResultRef = useRef<BgRemoveResult | null>(null);

  // Compute real local cutout and stage it behind the mandatory 4.2s optical processing animation
  const startProcessingRun = useCallback(
    (
      src: HTMLCanvasElement,
      tol: number,
      soft: number,
      mode: 'edge' | 'global',
      decontam: boolean,
      samples: Array<[number, number, number]>
    ) => {
      try {
        const computed = processBackgroundRemoval(src, {
          tolerance: tol,
          softness: soft,
          mode,
          decontaminate: decontam,
          extraBgSamples: samples,
        });
        pendingResultRef.current = computed;
        setDirtyParams(false);
        setError(null);
        setProcessRunId((id) => id + 1);
        setPhase('processing');
        onOpticalPulse?.();
      } catch (err) {
        setError((err as Error)?.message || 'Failed to process image locally.');
        setPhase('empty');
      }
    },
    [onOpticalPulse]
  );

  const handleProcessingComplete = useCallback(() => {
    if (pendingResultRef.current) {
      setResult(pendingResultRef.current);
      pendingResultRef.current = null;
    }
    onOpticalPulse?.();
    setPhase('ready');
  }, [onOpticalPulse]);

  const loadImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      setError('Please select a PNG, JPG, or WebP image file.');
      return;
    }
    setError(null);
    setExtraSamples([]);
    setResult(null);
    const baseName = file.name.replace(/\.[^.]+$/, '') || 'cutout';
    setFileName(baseName);

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      const maxDim = 1280;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight, 1));
      c.width = Math.max(1, Math.round(img.naturalWidth * scale));
      c.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = c.getContext('2d');
      ctx?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      setSourceCanvas(c);
      setSourcePreviewUrl(c.toDataURL('image/png'));
      startProcessingRun(c, tolerance, softness, segMode, decontaminate, []);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setError('Could not decode this image file.');
    };
    img.src = url;
  };

  const handleLoadSample = () => {
    setError(null);
    setExtraSamples([]);
    setResult(null);
    setFileName('studio-camera');
    const sample = createSampleStudioImage();
    setSourceCanvas(sample);
    setSourcePreviewUrl(sample.toDataURL('image/png'));
    startProcessingRun(sample, tolerance, softness, segMode, decontaminate, []);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) loadImageFile(file);
  };

  const handlePickPixel = (e: React.MouseEvent<HTMLImageElement>) => {
    if (!sourceCanvas || phase !== 'ready') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width);
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height);
    const px = Math.max(0, Math.min(sourceCanvas.width - 1, Math.floor(nx * sourceCanvas.width)));
    const py = Math.max(0, Math.min(sourceCanvas.height - 1, Math.floor(ny * sourceCanvas.height)));
    const ctx = sourceCanvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const d = ctx.getImageData(px, py, 1, 1).data;
    const nextSamples: Array<[number, number, number]> = [
      ...extraSamples.slice(-4),
      [d[0], d[1], d[2]],
    ];
    setExtraSamples(nextSamples);
    startProcessingRun(sourceCanvas, tolerance, softness, segMode, decontaminate, nextSamples);
  };

  const handleApplyParameters = () => {
    if (!sourceCanvas) return;
    startProcessingRun(sourceCanvas, tolerance, softness, segMode, decontaminate, extraSamples);
  };

  const handleStartDownload = () => {
    if (!result?.dataUrl || phase !== 'ready') return;
    onOpticalPulse?.();
    setPhase('downloading');
  };

  const handleDownloadComplete = useCallback(() => {
    if (result?.dataUrl) {
      const link = document.createElement('a');
      link.href = result.dataUrl;
      link.download = `${fileName}-transparent.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
    onOpticalPulse?.();
    setPhase('ready');
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  }, [result?.dataUrl, fileName, onOpticalPulse]);

  const handleReset = () => {
    pendingResultRef.current = null;
    setSourceCanvas(null);
    setSourcePreviewUrl(null);
    setResult(null);
    setExtraSamples([]);
    setDirtyParams(false);
    setPhase('empty');
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) loadImageFile(f);
          e.target.value = '';
        }}
        className="hidden"
      />

      <AnimatePresence mode="wait">
        {phase === 'empty' && (
          <motion.div
            key="bg-empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={`rounded-2xl border border-dashed transition-colors px-6 py-10 text-center flex flex-col items-center justify-center gap-4 ${
              isDragging
                ? 'border-white/60 bg-white/10'
                : 'border-white/18 bg-black/30 hover:border-white/30'
            }`}
          >
            <div className="w-11 h-11 rounded-2xl bg-white/10 flex items-center justify-center text-white">
              <Upload className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm">
              <p className="text-sm font-medium text-white">
                Drop an image to remove its background locally
              </p>
              <p className="text-xs text-white/50">
                Runs 100% on-device with CIE-Lab color clustering and edge matting. Zero AI or external APIs.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white text-[#090B0F] text-sm font-semibold hover:bg-white/90 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                Choose Image
              </button>
              <button
                type="button"
                onClick={handleLoadSample}
                className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/10 text-white text-sm font-medium hover:bg-white/18 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
              >
                <ImageIcon className="w-3.5 h-3.5" />
                Try Sample
              </button>
            </div>
            {error && <p className="text-xs text-rose-300">{error}</p>}
          </motion.div>
        )}

        {phase === 'processing' && (
          <OpticalProcessStage
            key={`bg-processing-${processRunId}`}
            variant="processing"
            durationMs={4200}
            stages={PROCESSING_STAGES}
            title="Isolating Foreground Subject"
            subtitle={segMode === 'edge' ? 'Edge Flood · CIE-Lab' : 'Global Key · CIE-Lab'}
            previewImageUrl={sourcePreviewUrl}
            onComplete={handleProcessingComplete}
            onCancel={result ? () => setPhase('ready') : handleReset}
          />
        )}

        {phase === 'downloading' && (
          <OpticalProcessStage
            key="bg-downloading"
            variant="downloading"
            durationMs={3400}
            stages={DOWNLOAD_STAGES}
            title={`Exporting ${fileName}-transparent.png`}
            subtitle={result ? `${result.width}×${result.height} · RGBA PNG` : 'Transparent PNG'}
            onComplete={handleDownloadComplete}
            onCancel={() => setPhase('ready')}
          />
        )}

        {phase === 'ready' && sourcePreviewUrl && (
          <motion.div
            key="bg-ready"
            initial={{ opacity: 0, scale: 0.985 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.985 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-4"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Original (Click Eyedropper) */}
              <div className="rounded-2xl bg-black/35 border border-white/10 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-white/55 border-b border-white/8">
                  <span className="inline-flex items-center gap-1.5">
                    <Pipette className="w-3 h-3" />
                    Original · Click bg to add sample
                  </span>
                  {extraSamples.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setExtraSamples([]);
                        if (sourceCanvas) {
                          startProcessingRun(
                            sourceCanvas,
                            tolerance,
                            softness,
                            segMode,
                            decontaminate,
                            []
                          );
                        }
                      }}
                      className="text-white/75 hover:text-white cursor-pointer"
                    >
                      Reset picks ({extraSamples.length})
                    </button>
                  )}
                </div>
                <div className="relative h-44 sm:h-48 flex items-center justify-center p-2 bg-black/20">
                  <img
                    src={sourcePreviewUrl}
                    alt="Original uploaded image"
                    onClick={handlePickPixel}
                    className="max-h-full max-w-full object-contain rounded-lg cursor-crosshair select-none"
                  />
                </div>
              </div>

              {/* Cutout Preview on Transparency Checkerboard */}
              <div className="rounded-2xl border border-white/12 overflow-hidden flex flex-col">
                <div className="flex items-center justify-between px-3.5 py-2 text-[11px] text-white/60 bg-black/35 border-b border-white/8 tabular-nums">
                  <span>Transparent Cutout</span>
                  {result && (
                    <span>
                      {result.removedPercent}% removed · {result.width}×{result.height}
                    </span>
                  )}
                </div>
                <div className="transparency-checker relative h-44 sm:h-48 flex items-center justify-center p-2">
                  {result?.dataUrl && (
                    <img
                      src={result.dataUrl}
                      alt="Background removed cutout preview"
                      className="max-h-full max-w-full object-contain select-none"
                    />
                  )}
                </div>
              </div>
            </div>

            {/* Local Model Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
              <div className="sm:col-span-4 space-y-1.5">
                <span className="block text-xs font-medium text-white/60">Segmentation</span>
                <div className="flex items-center p-1 rounded-xl bg-black/35 border border-white/10">
                  <button
                    type="button"
                    onClick={() => {
                      if (segMode === 'edge' || !sourceCanvas) return;
                      setSegMode('edge');
                      startProcessingRun(
                        sourceCanvas,
                        tolerance,
                        softness,
                        'edge',
                        decontaminate,
                        extraSamples
                      );
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                      segMode === 'edge'
                        ? 'bg-white text-[#090B0F]'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    Edge Flood
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (segMode === 'global' || !sourceCanvas) return;
                      setSegMode('global');
                      startProcessingRun(
                        sourceCanvas,
                        tolerance,
                        softness,
                        'global',
                        decontaminate,
                        extraSamples
                      );
                    }}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer whitespace-nowrap ${
                      segMode === 'global'
                        ? 'bg-white text-[#090B0F]'
                        : 'text-white/65 hover:text-white'
                    }`}
                  >
                    Global Key
                  </button>
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/60">Tolerance</span>
                  <span className="font-mono tabular-nums text-white/85">{tolerance}</span>
                </div>
                <div className="h-9 flex items-center">
                  <input
                    type="range"
                    min={8}
                    max={80}
                    step={1}
                    value={tolerance}
                    onChange={(e) => {
                      setTolerance(Number(e.target.value));
                      setDirtyParams(true);
                    }}
                    aria-label="Color tolerance"
                    className="optic-slider w-full"
                  />
                </div>
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-white/60">Edge Softness</span>
                  <span className="font-mono tabular-nums text-white/85">{softness}</span>
                </div>
                <div className="h-9 flex items-center">
                  <input
                    type="range"
                    min={0}
                    max={26}
                    step={1}
                    value={softness}
                    onChange={(e) => {
                      setSoftness(Number(e.target.value));
                      setDirtyParams(true);
                    }}
                    aria-label="Edge softness"
                    className="optic-slider w-full"
                  />
                </div>
              </div>
            </div>

            {error && <p className="text-xs text-rose-300">{error}</p>}

            {/* Bottom Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="flex flex-wrap items-center gap-4 text-xs text-white/60">
                <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={decontaminate}
                    onChange={(e) => {
                      setDecontaminate(e.target.checked);
                      setDirtyParams(true);
                    }}
                    className="accent-white rounded"
                  />
                  <span>Reduce edge halo</span>
                </label>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-white/60 hover:text-white transition-colors cursor-pointer"
                >
                  Replace image
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reset image"
                  className="inline-flex items-center gap-1 text-white/45 hover:text-white transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
                {savedNotice && <span className="text-emerald-300 font-mono">Saved PNG</span>}
              </div>

              <div className="flex items-center gap-2">
                {dirtyParams && (
                  <button
                    type="button"
                    onClick={handleApplyParameters}
                    className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-white/14 text-white text-sm font-medium hover:bg-white/22 active:scale-[0.98] transition cursor-pointer whitespace-nowrap"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Re-process
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleStartDownload}
                  disabled={!result?.dataUrl}
                  className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-white text-[#090B0F] text-sm font-semibold hover:bg-white/90 active:scale-[0.98] disabled:opacity-35 transition cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Download PNG
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
