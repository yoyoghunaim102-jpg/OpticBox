// 100% Local On-Device Classical Computer Vision Background Remover
// Zero AI, zero external APIs, zero network downloads.
// Pipeline:
// 1. Border multi-cluster palette extraction in CIE-Lab perceptual color space (handles gradients & vignettes)
// 2. Fast BFS edge-connected flood-fill OR global color-key segmentation
// 3. Soft continuous alpha matting across transition band
// 4. Edge-preserving 3x3 alpha feather + background color spill decontamination

export interface BgRemoveOptions {
  tolerance: number; // 8 - 85 (CIE-Lab Delta-E)
  softness: number; // 0 - 30 (transition feather width)
  mode: 'edge' | 'global'; // 'edge' = border-connected flood fill, 'global' = remove everywhere (logos)
  decontaminate: boolean; // edge spill suppression
  extraBgSamples?: Array<[number, number, number]>; // optional user-clicked RGB samples
}

export interface BgRemoveResult {
  dataUrl: string;
  width: number;
  height: number;
  removedPercent: number;
  elapsedMs: number;
}

// Fast sRGB (0-255) -> CIE-Lab conversion (precomputed gamma LUT for speed)
const GAMMA_LUT = new Float32Array(256);
for (let i = 0; i < 256; i++) {
  const v = i / 255;
  GAMMA_LUT[i] = v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92;
}

function fLab(t: number): number {
  return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
}

function rgbToLab(r: number, g: number, b: number, out: Float32Array, offset: number): void {
  const rl = GAMMA_LUT[r];
  const gl = GAMMA_LUT[g];
  const bl = GAMMA_LUT[b];

  const x = (rl * 0.4124564 + gl * 0.3575761 + bl * 0.1804375) / 0.95047;
  const y = rl * 0.2126729 + gl * 0.7151522 + bl * 0.072175;
  const z = (rl * 0.0193339 + gl * 0.119192 + bl * 0.9503041) / 1.08883;

  const fx = fLab(x);
  const fy = fLab(y);
  const fz = fLab(z);

  out[offset] = 116 * fy - 16;
  out[offset + 1] = 500 * (fx - fy);
  out[offset + 2] = 200 * (fy - fz);
}

function singleRgbToLab(r: number, g: number, b: number): [number, number, number] {
  const tmp = new Float32Array(3);
  rgbToLab(r, g, b, tmp, 0);
  return [tmp[0], tmp[1], tmp[2]];
}

// Extract up to K representative background Lab clusters from the 4 edges of the image
function extractBorderPalette(
  data: Uint8ClampedArray,
  labBuf: Float32Array,
  w: number,
  h: number,
  k = 5
): { clusters: Array<[number, number, number]>; avgRgb: [number, number, number] } {
  const samples: Array<[number, number, number]> = [];
  const stepX = Math.max(1, Math.floor(w / 40));
  const stepY = Math.max(1, Math.floor(h / 40));
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;

  const addPixel = (x: number, y: number) => {
    const idx = y * w + x;
    const p4 = idx * 4;
    if (data[p4 + 3] < 20) return;
    const l3 = idx * 3;
    samples.push([labBuf[l3], labBuf[l3 + 1], labBuf[l3 + 2]]);
    sumR += data[p4];
    sumG += data[p4 + 1];
    sumB += data[p4 + 2];
    count++;
  };

  for (let x = 0; x < w; x += stepX) {
    addPixel(x, 0);
    addPixel(x, Math.min(h - 1, 2));
    addPixel(x, h - 1);
    addPixel(x, Math.max(0, h - 3));
  }
  for (let y = 0; y < h; y += stepY) {
    addPixel(0, y);
    addPixel(Math.min(w - 1, 2), y);
    addPixel(w - 1, y);
    addPixel(Math.max(0, w - 3), y);
  }

  if (samples.length === 0) {
    return { clusters: [[100, 0, 0]], avgRgb: [255, 255, 255] };
  }

  // Deterministic k-means++ style spread initialization
  const numClusters = Math.min(k, samples.length);
  const centers: Array<[number, number, number]> = [samples[0]];

  while (centers.length < numClusters) {
    let bestSample = samples[0];
    let bestDist = -1;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let minD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dL = s[0] - centers[c][0];
        const da = s[1] - centers[c][1];
        const db = s[2] - centers[c][2];
        const d = dL * dL + da * da + db * db;
        if (d < minD) minD = d;
      }
      if (minD > bestDist) {
        bestDist = minD;
        bestSample = s;
      }
    }
    if (bestDist < 16) break; // already well represented
    centers.push([bestSample[0], bestSample[1], bestSample[2]]);
  }

  // 6 quick Lloyd iterations
  for (let iter = 0; iter < 6; iter++) {
    const accL = new Float64Array(centers.length);
    const accA = new Float64Array(centers.length);
    const accB = new Float64Array(centers.length);
    const counts = new Uint32Array(centers.length);

    for (let i = 0; i < samples.length; i++) {
      const s = samples[i];
      let bestC = 0;
      let minD = Infinity;
      for (let c = 0; c < centers.length; c++) {
        const dL = s[0] - centers[c][0];
        const da = s[1] - centers[c][1];
        const db = s[2] - centers[c][2];
        const d = dL * dL + da * da + db * db;
        if (d < minD) {
          minD = d;
          bestC = c;
        }
      }
      accL[bestC] += s[0];
      accA[bestC] += s[1];
      accB[bestC] += s[2];
      counts[bestC]++;
    }

    for (let c = 0; c < centers.length; c++) {
      if (counts[c] > 0) {
        centers[c] = [accL[c] / counts[c], accA[c] / counts[c], accB[c] / counts[c]];
      }
    }
  }

  return {
    clusters: centers,
    avgRgb: count > 0 ? [sumR / count, sumG / count, sumB / count] : [255, 255, 255],
  };
}

export function processBackgroundRemoval(
  sourceImage: HTMLImageElement | HTMLCanvasElement,
  options: BgRemoveOptions
): BgRemoveResult {
  const t0 = performance.now();

  // Cap working dimension at 1280px for instantaneous sub-80ms response
  const naturalW = sourceImage instanceof HTMLImageElement ? sourceImage.naturalWidth : sourceImage.width;
  const naturalH = sourceImage instanceof HTMLImageElement ? sourceImage.naturalHeight : sourceImage.height;
  const maxDim = 1280;
  const scale = Math.min(1, maxDim / Math.max(naturalW, naturalH, 1));
  const w = Math.max(1, Math.round(naturalW * scale));
  const h = Math.max(1, Math.round(naturalH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Could not initialize 2D canvas context');

  ctx.drawImage(sourceImage, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;
  const totalPixels = w * h;

  // Convert entire image to CIE-Lab
  const labBuf = new Float32Array(totalPixels * 3);
  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    rgbToLab(data[p4], data[p4 + 1], data[p4 + 2], labBuf, i * 3);
  }

  // Build background cluster palette
  const { clusters, avgRgb } = extractBorderPalette(data, labBuf, w, h, 5);
  if (options.extraBgSamples && options.extraBgSamples.length > 0) {
    for (const [r, g, b] of options.extraBgSamples) {
      clusters.push(singleRgbToLab(r, g, b));
    }
  }

  const numClusters = clusters.length;
  const cL = new Float32Array(numClusters);
  const cA = new Float32Array(numClusters);
  const cB = new Float32Array(numClusters);
  for (let c = 0; c < numClusters; c++) {
    cL[c] = clusters[c][0];
    cA[c] = clusters[c][1];
    cB[c] = clusters[c][2];
  }

  // Compute minimum perceptual distance to background clusters for every pixel
  const distMap = new Float32Array(totalPixels);
  for (let i = 0; i < totalPixels; i++) {
    const l3 = i * 3;
    const L = labBuf[l3];
    const a = labBuf[l3 + 1];
    const b = labBuf[l3 + 2];
    let minD2 = Infinity;
    for (let c = 0; c < numClusters; c++) {
      const dL = L - cL[c];
      const da = a - cA[c];
      const db = b - cB[c];
      // Slight extra weight on chromaticity vs luminance helps preserve shadows on white/gray backgrounds
      const d2 = dL * dL * 0.78 + da * da * 1.15 + db * db * 1.15;
      if (d2 < minD2) minD2 = d2;
    }
    distMap[i] = Math.sqrt(minD2);
  }

  const tol = Math.max(4, options.tolerance);
  const soft = Math.max(1, options.softness);
  const hardCut = Math.max(1, tol - soft * 0.55);
  const outerCut = tol + soft * 0.85;

  // Alpha mask (0 = background, 255 = foreground)
  const alphaMask = new Uint8Array(totalPixels);
  alphaMask.fill(255);

  if (options.mode === 'global') {
    for (let i = 0; i < totalPixels; i++) {
      const d = distMap[i];
      if (d <= hardCut) {
        alphaMask[i] = 0;
      } else if (d < outerCut) {
        const t = (d - hardCut) / (outerCut - hardCut);
        alphaMask[i] = Math.round(t * t * (3 - 2 * t) * 255);
      }
    }
  } else {
    // Edge-connected BFS flood fill starting from all 4 borders
    const visited = new Uint8Array(totalPixels);
    const queue = new Int32Array(totalPixels);
    let head = 0;
    let tail = 0;

    const tryEnqueue = (idx: number) => {
      if (visited[idx]) return;
      if (distMap[idx] <= outerCut || data[idx * 4 + 3] < 20) {
        visited[idx] = 1;
        queue[tail++] = idx;
      }
    };

    for (let x = 0; x < w; x++) {
      tryEnqueue(x);
      tryEnqueue((h - 1) * w + x);
    }
    for (let y = 1; y < h - 1; y++) {
      tryEnqueue(y * w);
      tryEnqueue(y * w + (w - 1));
    }

    // Neighbor color continuity guard (prevents leaking across sharp foreground edges)
    const stepGuard = Math.max(14, tol * 0.72);

    while (head < tail) {
      const idx = queue[head++];
      const d = distMap[idx];

      if (d <= hardCut) {
        alphaMask[idx] = 0;
      } else {
        const t = Math.min(1, Math.max(0, (d - hardCut) / (outerCut - hardCut)));
        alphaMask[idx] = Math.round(t * t * (3 - 2 * t) * 255);
      }

      // Only expand flood-fill from pixels strongly within background range
      if (d > tol * 1.06) continue;

      const x = idx % w;
      const y = (idx - x) / w;
      const l3 = idx * 3;
      const curL = labBuf[l3];
      const curA = labBuf[l3 + 1];
      const curB = labBuf[l3 + 2];

      const checkNeighbor = (nIdx: number) => {
        if (visited[nIdx]) return;
        const nd = distMap[nIdx];
        if (nd > outerCut) return;
        const nl3 = nIdx * 3;
        const ddL = labBuf[nl3] - curL;
        const dda = labBuf[nl3 + 1] - curA;
        const ddb = labBuf[nl3 + 2] - curB;
        const localJump = Math.sqrt(ddL * ddL + dda * dda + ddb * ddb);
        if (localJump <= stepGuard || nd <= hardCut) {
          visited[nIdx] = 1;
          queue[tail++] = nIdx;
        }
      };

      if (x > 0) checkNeighbor(idx - 1);
      if (x < w - 1) checkNeighbor(idx + 1);
      if (y > 0) checkNeighbor(idx - w);
      if (y < h - 1) checkNeighbor(idx + w);
    }
  }

  // Fast 3x3 edge-only alpha feather pass for smooth anti-aliased silhouettes
  const smoothAlpha = new Uint8Array(alphaMask);
  if (options.softness > 0) {
    for (let y = 1; y < h - 1; y++) {
      const row = y * w;
      for (let x = 1; x < w - 1; x++) {
        const idx = row + x;
        const center = alphaMask[idx];
        // Only smooth boundary pixels where neighbors differ
        const l = alphaMask[idx - 1];
        const r = alphaMask[idx + 1];
        const u = alphaMask[idx - w];
        const d = alphaMask[idx + w];
        if (center === l && center === r && center === u && center === d) continue;

        const avg =
          (center * 4 +
            (l + r + u + d) * 2 +
            alphaMask[idx - w - 1] +
            alphaMask[idx - w + 1] +
            alphaMask[idx + w - 1] +
            alphaMask[idx + w + 1]) >>
          4;
        smoothAlpha[idx] = avg;
      }
    }
  }

  // Apply alpha + edge background spill decontamination
  let removedCount = 0;
  const [bgR, bgG, bgB] = avgRgb;

  for (let i = 0; i < totalPixels; i++) {
    const p4 = i * 4;
    const origA = data[p4 + 3];
    const newA = Math.round((origA * smoothAlpha[i]) / 255);
    data[p4 + 3] = newA;

    if (newA < 16) {
      removedCount++;
    } else if (options.decontaminate && newA < 235) {
      // Unmix background halo color from semi-transparent edge pixels
      const aNorm = Math.max(0.28, newA / 255);
      const inv = 1 - aNorm;
      const r = (data[p4] - bgR * inv) / aNorm;
      const g = (data[p4 + 1] - bgG * inv) / aNorm;
      const b = (data[p4 + 2] - bgB * inv) / aNorm;
      data[p4] = Math.max(0, Math.min(255, Math.round(r)));
      data[p4 + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[p4 + 2] = Math.max(0, Math.min(255, Math.round(b)));
    }
  }

  ctx.putImageData(imgData, 0, 0);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: w,
    height: h,
    removedPercent: Math.round((removedCount / totalPixels) * 100),
    elapsedMs: Math.round(performance.now() - t0),
  };
}

// Procedural studio product demo image so users can test local background removal in 1 click
export function createSampleStudioImage(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 460;
  const ctx = c.getContext('2d')!;

  // Soft studio gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, 640, 460);
  bg.addColorStop(0, '#dbeafe');
  bg.addColorStop(0.55, '#e0e7ff');
  bg.addColorStop(1, '#c7d2fe');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 640, 460);

  // Subtle floor horizon reflection
  const floor = ctx.createRadialGradient(320, 390, 20, 320, 390, 240);
  floor.addColorStop(0, 'rgba(99, 102, 241, 0.14)');
  floor.addColorStop(1, 'rgba(99, 102, 241, 0)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, 260, 640, 200);

  // Draw a crisp minimalist studio camera / lens object at center
  ctx.save();
  ctx.translate(320, 232);

  // Main camera chassis
  const bodyGrad = ctx.createLinearGradient(-135, -90, 135, 90);
  bodyGrad.addColorStop(0, '#1f2430');
  bodyGrad.addColorStop(0.5, '#11141b');
  bodyGrad.addColorStop(1, '#262d3d');
  ctx.fillStyle = bodyGrad;
  ctx.beginPath();
  ctx.roundRect(-142, -88, 284, 176, 26);
  ctx.fill();

  // Top viewfinder prism hump
  ctx.fillStyle = '#181c26';
  ctx.beginPath();
  ctx.roundRect(-56, -122, 112, 46, [18, 18, 4, 4]);
  ctx.fill();

  // Shutter release button (brass accent)
  const brass = ctx.createLinearGradient(75, -108, 108, -88);
  brass.addColorStop(0, '#f59e0b');
  brass.addColorStop(1, '#b45309');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.roundRect(76, -104, 34, 18, 6);
  ctx.fill();

  // Grip textured stripe
  ctx.fillStyle = '#0d1016';
  ctx.beginPath();
  ctx.roundRect(-130, -68, 42, 136, 12);
  ctx.fill();

  // Outer silver lens barrel
  const ringGrad = ctx.createLinearGradient(-72, -72, 72, 72);
  ringGrad.addColorStop(0, '#f1f5f9');
  ringGrad.addColorStop(0.5, '#94a3b8');
  ringGrad.addColorStop(1, '#475569');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(14, 6, 72, 0, Math.PI * 2);
  ctx.fill();

  // Inner black lens housing
  ctx.fillStyle = '#0b0e14';
  ctx.beginPath();
  ctx.arc(14, 6, 58, 0, Math.PI * 2);
  ctx.fill();

  // Red anodized lens ring
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(14, 6, 48, 0, Math.PI * 2);
  ctx.stroke();

  // Optical glass element with deep reflection
  const glassGrad = ctx.createRadialGradient(-2, -10, 6, 14, 6, 44);
  glassGrad.addColorStop(0, '#38bdf8');
  glassGrad.addColorStop(0.32, '#1e3a8a');
  glassGrad.addColorStop(0.7, '#0f172a');
  glassGrad.addColorStop(1, '#020617');
  ctx.fillStyle = glassGrad;
  ctx.beginPath();
  ctx.arc(14, 6, 42, 0, Math.PI * 2);
  ctx.fill();

  // Specular lens glint
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-1, -11, 11, 6, -0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(125,211,252,0.55)';
  ctx.beginPath();
  ctx.arc(28, 22, 5, 0, Math.PI * 2);
  ctx.fill();

  // Small red indicator dot on body
  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.arc(-84, -46, 5.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  return c;
}
