/**
 * SHOTTOBARTA24 AI Studio - High-Precision Neural Portrait Cutout & Background Removal Engine
 * Powered by in-browser neural segmentation (@imgly/background-removal),
 * Gemini Multimodal Vision API, and adaptive computer-vision subject centering.
 */

import { removeBackground } from '@imgly/background-removal';
import { ensureServerSessionReady, getAuthHeaders } from './authSession';

export interface BackgroundRemovalOptions {
  mode?: 'ai_cutout' | 'feather_fade' | 'original' | 'cutout';
  padding?: number; // Margin expansion (-15 to +15 pixels)
  blur?: number; // Soft edge antialiasing (0 to 8 pixels)
  fadeBottom?: boolean; // Smooth torso fade into photocard base
  tolerance?: number; // Legacy tolerance for manual color keying
  cachedPolygon?: Array<{ x: number; y: number } | any>; // Re-use polygon without re-calling API
}

export interface CutoutResult {
  dataUrl: string;
  polygon?: Array<{ x: number; y: number }>;
  subjectBox?: { ymin: number; xmin: number; ymax: number; xmax: number };
  headCenter?: { x: number; y: number };
  modeUsed: 'neural_ai' | 'gemini_ai' | 'smart_feather';
  trimmedBounds?: { x: number; y: number; width: number; height: number };
}

/**
 * Loads an image (base64, data URI, or remote HTTP URL) into an HTMLImageElement safely
 */
export function loadImageSafely(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    if (!src || typeof src !== 'string' || !src.trim()) {
      return reject(new Error('Empty image source provided'));
    }
    const img = new Image();
    if (src.startsWith('http://') || src.startsWith('https://')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (img.naturalWidth === 0 || img.naturalHeight === 0) {
        reject(new Error('Loaded image has zero dimensions'));
      } else {
        resolve(img);
      }
    };
    img.onerror = (e) => reject(new Error('Failed to load image: ' + String(e)));
    img.src = src;
  });
}

/**
 * Trims transparent pixels from around a canvas, tightly bounding the person.
 * This is crucial so that whether the person was on the left or right of the camera frame,
 * the resulting PNG is centered strictly on the human subject!
 */
export function trimTransparentPixels(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const width = canvas.width;
  const height = canvas.height;
  if (!width || !height) return canvas;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let found = false;

  // Scan alpha channel (threshold > 18 to ignore faint noise)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 18) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        found = true;
      }
    }
  }

  // If entire image is transparent or invalid, return original canvas
  if (!found || maxX <= minX || maxY <= minY) {
    return canvas;
  }

  // Add 12px padding around subject for natural breathing room
  const pad = 12;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return canvas;

  tCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return trimmed;
}

/**
 * Applies a smooth fade-out gradient to the bottom 12% of the torso
 * so it blends seamlessly into the photocard footer without a harsh box edge.
 */
export function applyTorsoBottomFade(canvas: HTMLCanvasElement, fadeRatio = 0.14): HTMLCanvasElement {
  const w = canvas.width;
  const h = canvas.height;
  if (!w || !h) return canvas;

  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  const fadeStart = Math.round(h * (1 - fadeRatio));
  const fadeHeight = h - fadeStart;

  const grad = ctx.createLinearGradient(0, fadeStart, 0, h);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 1)');

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = grad;
  ctx.fillRect(0, fadeStart, w, fadeHeight);
  ctx.restore();

  return canvas;
}

/**
 * Detects the center of mass / face region of the subject in an image
 * so the photocard can auto-align and center the person directly with the aura.
 */
export function autoDetectSubjectCenter(img: HTMLImageElement): {
  normalizedX: number; // 0 to 1 (0.5 is center)
  normalizedY: number; // 0 to 1
  subjectWidthRatio: number;
} {
  const w = Math.min(img.naturalWidth || img.width, 320);
  const h = Math.min(img.naturalHeight || img.height, 320);
  if (!w || !h) return { normalizedX: 0.5, normalizedY: 0.45, subjectWidthRatio: 0.7 };

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return { normalizedX: 0.5, normalizedY: 0.45, subjectWidthRatio: 0.7 };

  ctx.drawImage(img, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  let totalWeight = 0;
  let weightedX = 0;
  let weightedY = 0;
  let minX = w;
  let maxX = 0;

  // Skin tone & contrast heuristics (YCbCr / RGB rule)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = data[idx];
      const g = data[idx + 1];
      const b = data[idx + 2];
      const a = data[idx + 3];

      if (a < 50) continue;

      // Skin tone detection in RGB
      const isSkin =
        r > 95 &&
        g > 40 &&
        b > 20 &&
        Math.max(r, g, b) - Math.min(r, g, b) > 15 &&
        Math.abs(r - g) > 15 &&
        r > g &&
        r > b;

      // Center prior weight
      const weight = isSkin ? 4.0 : 0.5;
      totalWeight += weight;
      weightedX += x * weight;
      weightedY += y * weight;

      if (isSkin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
      }
    }
  }

  if (totalWeight > 0) {
    const avgX = weightedX / totalWeight / w;
    const avgY = weightedY / totalWeight / h;
    const widthRatio = maxX > minX ? (maxX - minX) / w : 0.6;
    return {
      normalizedX: Math.max(0.2, Math.min(0.8, avgX)),
      normalizedY: Math.max(0.2, Math.min(0.7, avgY)),
      subjectWidthRatio: Math.max(0.4, Math.min(0.9, widthRatio)),
    };
  }

  return { normalizedX: 0.5, normalizedY: 0.45, subjectWidthRatio: 0.7 };
}

/**
 * Intelligent Client-Side Portrait Feathering & Subject Centering
 * When neural AI is processing or unavailable, this creates a clean, feathered,
 * subject-centered portrait that never leaves harsh borders, never cuts off faces,
 * and automatically crops to the human person!
 */
export function renderSmartSubjectFeather(
  img: HTMLImageElement,
  options: { fadeBottom?: boolean } = {}
): string {
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;
  if (!origW || !origH) return '';

  const subject = autoDetectSubjectCenter(img);

  // Crop rectangle centered on the subject
  const cropSpanX = Math.round(origW * Math.min(0.85, Math.max(0.55, subject.subjectWidthRatio * 1.35)));
  const targetCenterX = Math.round(subject.normalizedX * origW);
  const startX = Math.max(0, Math.min(origW - cropSpanX, targetCenterX - Math.round(cropSpanX / 2)));
  const cropW = Math.min(origW - startX, cropSpanX);

  const canvas = document.createElement('canvas');
  canvas.width = cropW;
  canvas.height = origH;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Draw subject cropped and centered
  ctx.drawImage(img, startX, 0, cropW, origH, 0, 0, cropW, origH);

  // Apply smooth studio vignette mask centered on subject
  const cx = cropW * 0.5;
  const cy = origH * 0.44;
  const rx = cropW * 0.48;
  const ry = origH * 0.50;

  ctx.save();
  ctx.globalCompositeOperation = 'destination-in';
  const grad = ctx.createRadialGradient(cx, cy, rx * 0.42, cx, cy, rx);
  grad.addColorStop(0, 'rgba(0, 0, 0, 1)');
  grad.addColorStop(0.75, 'rgba(0, 0, 0, 0.96)');
  grad.addColorStop(0.88, 'rgba(0, 0, 0, 0.45)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Torso bottom fade
  if (options.fadeBottom !== false) {
    applyTorsoBottomFade(canvas, 0.16);
  }

  const trimmed = trimTransparentPixels(canvas);
  return trimmed.toDataURL('image/png');
}

/**
 * Prepares an optimized base64 payload to send to server if Gemini Vision is active
 */
async function prepareImageForAi(img: HTMLImageElement): Promise<string> {
  const maxDim = 960;
  let w = img.naturalWidth || img.width;
  let h = img.naturalHeight || img.height;

  if (w > maxDim || h > maxDim) {
    if (w > h) {
      h = Math.round((h * maxDim) / w);
      w = maxDim;
    } else {
      w = Math.round((w * maxDim) / h);
      h = maxDim;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not get canvas context');

  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.82);
}

export const renderFeatherFade = renderSmartSubjectFeather;

/**
 * Renders an anti-aliased cutout using a polygon silhouette.
 */
export function renderCutoutWithPolygon(
  img: HTMLImageElement,
  polygon: Array<{ x: number; y: number } | any>,
  options: {
    padding?: number;
    blur?: number;
    fadeBottom?: boolean;
  } = {}
): string {
  const width = img.naturalWidth || img.width;
  const height = img.naturalHeight || img.height;
  if (!width || !height) return '';

  const padding = options.padding ?? 3;
  const blur = Math.max(0, Math.min(8, options.blur ?? 2.5));
  const fadeBottom = options.fadeBottom ?? true;

  const points: { x: number; y: number }[] = [];
  if (Array.isArray(polygon)) {
    for (const pt of polygon) {
      if (!pt) continue;
      let px = 0;
      let py = 0;
      if (typeof pt.x === 'number' && typeof pt.y === 'number') {
        px = pt.x;
        py = pt.y;
      } else if (Array.isArray(pt) && pt.length >= 2) {
        px = Number(pt[0]);
        py = Number(pt[1]);
      } else if (typeof pt === 'object') {
        px = Number(pt.x ?? pt.col ?? pt[0] ?? 0);
        py = Number(pt.y ?? pt.row ?? pt[1] ?? 0);
      }
      if (isNaN(px) || isNaN(py)) continue;
      if (px <= 1.0 && py <= 1.0 && (px > 0 || py > 0)) {
        px *= 1000;
        py *= 1000;
      }
      points.push({
        x: (Math.max(0, Math.min(1000, px)) / 1000) * width,
        y: (Math.max(0, Math.min(1000, py)) / 1000) * height,
      });
    }
  }

  if (points.length < 3) {
    return renderSmartSubjectFeather(img, { fadeBottom });
  }

  // 1. Offscreen Mask Canvas
  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = width;
  maskCanvas.height = height;
  const mCtx = maskCanvas.getContext('2d');
  if (!mCtx) return renderSmartSubjectFeather(img, { fadeBottom });

  mCtx.clearRect(0, 0, width, height);
  mCtx.fillStyle = '#FFFFFF';
  mCtx.beginPath();
  mCtx.moveTo(points[0].x, points[0].y);

  for (let i = 0; i < points.length; i++) {
    const p0 = points[i];
    const p1 = points[(i + 1) % points.length];
    const midX = (p0.x + p1.x) / 2;
    const midY = (p0.y + p1.y) / 2;
    mCtx.quadraticCurveTo(p0.x, p0.y, midX, midY);
  }

  mCtx.closePath();
  mCtx.fill();

  if (padding > 0) {
    mCtx.strokeStyle = '#FFFFFF';
    mCtx.lineWidth = padding * 2;
    mCtx.lineJoin = 'round';
    mCtx.stroke();
  }

  // 2. Output Compositing Canvas
  const outCanvas = document.createElement('canvas');
  outCanvas.width = width;
  outCanvas.height = height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) return renderSmartSubjectFeather(img, { fadeBottom });

  outCtx.clearRect(0, 0, width, height);
  outCtx.drawImage(img, 0, 0, width, height);

  outCtx.globalCompositeOperation = 'destination-in';
  if (blur > 0) {
    outCtx.filter = `blur(${blur}px)`;
  }
  outCtx.drawImage(maskCanvas, 0, 0);
  outCtx.filter = 'none';

  if (fadeBottom) {
    applyTorsoBottomFade(outCanvas, 0.14);
  }

  const trimmed = trimTransparentPixels(outCanvas);
  return trimmed.toDataURL('image/png');
}

/**
 * Executes Neural In-Browser Background Removal with @imgly/background-removal
 * Returns a high-resolution, perfectly trimmed transparent PNG with torso bottom fade.
 */
async function runNeuralBackgroundRemoval(imageSrc: string): Promise<string> {
  // Run removeBackground with a timeout guarantee (15 seconds)
  const timeoutPromise = new Promise<never>((_, reject) =>
    setTimeout(() => reject(new Error('Neural background removal timed out')), 15000)
  );

  const removalPromise = (async () => {
    const blob = await removeBackground(imageSrc, {
      model: 'isnet_fp16',
      output: {
        format: 'image/png',
        quality: 0.95,
      },
    });

    const url = URL.createObjectURL(blob);
    try {
      const cutImg = await loadImageSafely(url);
      const canvas = document.createElement('canvas');
      canvas.width = cutImg.naturalWidth || cutImg.width;
      canvas.height = cutImg.naturalHeight || cutImg.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context failed');

      ctx.drawImage(cutImg, 0, 0);
      applyTorsoBottomFade(canvas, 0.14);
      const trimmed = trimTransparentPixels(canvas);
      return trimmed.toDataURL('image/png');
    } finally {
      URL.revokeObjectURL(url);
    }
  })();

  return Promise.race([removalPromise, timeoutPromise]);
}

/**
 * Main Universal Background Removal Engine
 * Automatically extracts the human subject cleanly into a transparent PNG.
 * 1. Runs high-accuracy Neural In-Browser AI (@imgly/background-removal).
 * 2. If Gemini API is available on server, uses multimodal silhouette segmentation.
 * 3. Falls back to smart subject-centered portrait feathering with zero hard edges.
 * 4. In all modes, trims transparent padding so the subject automatically centers in the photocard!
 */
export async function removeImageBackgroundAi(
  imageSrc: string,
  options: BackgroundRemovalOptions = {}
): Promise<CutoutResult> {
  const img = await loadImageSafely(imageSrc);

  // If user explicitly chose feather_fade mode
  if (options.mode === 'feather_fade') {
    const feathered = renderSmartSubjectFeather(img, { fadeBottom: options.fadeBottom });
    return { dataUrl: feathered, modeUsed: 'smart_feather' };
  }

  // If cached polygon exists, re-render immediately on client
  if (options.cachedPolygon && Array.isArray(options.cachedPolygon) && options.cachedPolygon.length >= 10) {
    const png = renderCutoutWithPolygon(img, options.cachedPolygon, {
      padding: options.padding ?? 3,
      blur: options.blur ?? 2.5,
      fadeBottom: options.fadeBottom ?? true,
    });
    return {
      dataUrl: png,
      polygon: options.cachedPolygon,
      modeUsed: 'gemini_ai',
    };
  }

  // Step 1: Try Neural In-Browser Background Removal (@imgly/background-removal)
  try {
    const neuralPng = await runNeuralBackgroundRemoval(imageSrc);
    return {
      dataUrl: neuralPng,
      modeUsed: 'neural_ai',
    };
  } catch (neuralErr) {
    console.warn('Neural background removal in browser was unavailable, trying server API:', neuralErr);
  }

  // Step 2: Try Server Gemini Vision API (if configured)
  try {
    const preparedPayload = await prepareImageForAi(img);
    await ensureServerSessionReady();
    const res = await fetch('/api/ai/cutout-portrait', {
      method: 'POST',
      headers: getAuthHeaders({ 'Content-Type': 'application/json' }),
      body: JSON.stringify({
        imageBase64: preparedPayload,
        imageMimeType: 'image/jpeg',
      }),
    });

    if (res.ok) {
      const json = await res.json();
      if (json.success && json.data?.polygon && Array.isArray(json.data.polygon) && json.data.polygon.length >= 10) {
        const polygon: Array<{ x: number; y: number }> = json.data.polygon;
        const png = renderCutoutWithPolygon(img, polygon, {
          padding: options.padding ?? 3,
          blur: options.blur ?? 2.5,
          fadeBottom: options.fadeBottom ?? true,
        });

        return {
          dataUrl: png,
          polygon,
          subjectBox: json.data.subjectBox,
          headCenter: json.data.headCenter,
          modeUsed: 'gemini_ai',
        };
      }
    }
  } catch (apiErr) {
    console.warn('Server Gemini cutout was not active:', apiErr);
  }

  // Step 3: Reliable Smart Subject Feathering (Auto-detects person's location, centers them, fades borders)
  const fallbackPng = renderSmartSubjectFeather(img, { fadeBottom: options.fadeBottom });
  return {
    dataUrl: fallbackPng,
    modeUsed: 'smart_feather',
  };
}

/**
 * Universal wrapper maintaining backward compatibility
 */
export async function removeImageBackground(
  imageSrc: string,
  options: BackgroundRemovalOptions = {}
): Promise<string> {
  const result = await removeImageBackgroundAi(imageSrc, options);
  return result.dataUrl;
}

/**
 * Default transparent cutout portrait matching the reference activist in suit & tie
 */
export const DEFAULT_TRANSPARENT_SPEAKER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 750" width="600" height="750">
  <defs>
    <linearGradient id="suitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1E293B" />
      <stop offset="50%" stop-color="#0F172A" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>
    <linearGradient id="lapelGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#334155" />
      <stop offset="100%" stop-color="#1E293B" />
    </linearGradient>
    <linearGradient id="skinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#F3C892" />
      <stop offset="50%" stop-color="#E2B176" />
      <stop offset="100%" stop-color="#C78A4E" />
    </linearGradient>
    <linearGradient id="hairGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#2D1F17" />
      <stop offset="100%" stop-color="#140D07" />
    </linearGradient>
    <linearGradient id="fadeMaskGrad" x1="0%" y1="0%" x2="0%" y2="100%">
      <stop offset="0%" stop-color="#FFFFFF" />
      <stop offset="78%" stop-color="#FFFFFF" />
      <stop offset="100%" stop-color="#000000" />
    </linearGradient>
    <mask id="bottomTorsoMask">
      <rect width="600" height="750" fill="url(#fadeMaskGrad)" />
    </mask>
  </defs>
  <g mask="url(#bottomTorsoMask)">
    <!-- Suit Body -->
    <path d="M 80 750 L 140 480 L 240 425 L 360 425 L 460 480 L 520 750 Z" fill="url(#suitGrad)" />
    <!-- White Shirt -->
    <polygon points="240,425 360,425 300,570" fill="#FFFFFF" />
    <!-- Shirt Collar Left -->
    <polygon points="250,418 300,490 235,455" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />
    <!-- Shirt Collar Right -->
    <polygon points="350,418 300,490 365,455" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="2" />
    <!-- Dark Necktie -->
    <polygon points="292,485 308,485 316,515 300,750 284,515" fill="#0F172A" stroke="#334155" stroke-width="2" />
    <!-- Suit Lapel Left -->
    <polygon points="240,425 300,590 220,560 180,470" fill="url(#lapelGrad)" />
    <!-- Suit Lapel Right -->
    <polygon points="360,425 300,590 380,560 420,470" fill="url(#lapelGrad)" />
    <!-- Neck -->
    <rect x="265" y="335" width="70" height="95" rx="8" fill="url(#skinGrad)" />
    <!-- Head / Face -->
    <ellipse cx="300" cy="265" rx="92" ry="112" fill="url(#skinGrad)" />
    <!-- Ears -->
    <ellipse cx="204" cy="265" rx="14" ry="24" fill="#C78A4E" />
    <ellipse cx="396" cy="265" rx="14" ry="24" fill="#C78A4E" />
    <!-- Beard & Stubble -->
    <path d="M 215 265 C 215 385, 385 385, 385 265 C 378 325, 350 365, 300 365 C 250 365, 222 325, 215 265 Z" fill="#1C140E" opacity="0.92" />
    <path d="M 255 305 Q 300 315 345 305 Q 300 328 255 305 Z" fill="#140D07" />
    <!-- Modern Styled Hair -->
    <path d="M 200 235 C 195 150, 235 110, 300 110 C 365 110, 405 150, 400 235 C 390 180, 350 150, 300 150 C 250 150, 210 180, 200 235 Z" fill="url(#hairGrad)" />
    <!-- Eyebrows -->
    <path d="M 240 220 Q 265 210 288 220" stroke="#1C140E" stroke-width="7" stroke-linecap="round" fill="none" />
    <path d="M 312 220 Q 335 210 360 220" stroke="#1C140E" stroke-width="7" stroke-linecap="round" fill="none" />
    <!-- Eyes -->
    <ellipse cx="264" cy="242" rx="11" ry="6.5" fill="#140D07" />
    <ellipse cx="336" cy="242" rx="11" ry="6.5" fill="#140D07" />
    <!-- Nose -->
    <path d="M 300 238 L 293 280 L 307 280 Z" fill="#B7793D" />
  </g>
</svg>`);

/**
 * Verified transparent PNG cutout samples for instant testing
 */
export const SAMPLE_TRANSPARENT_PORTRAITS = [
  {
    id: 'young_activist',
    name: 'তরুণ অ্যাক্টিভিস্ট',
    url: DEFAULT_TRANSPARENT_SPEAKER,
  },
  {
    id: 'leader_suit',
    name: 'রাজনৈতিক ব্যক্তিত্ব',
    url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=800&fit=crop&crop=face',
  },
  {
    id: 'female_leader',
    name: 'নারী মুখপাত্র',
    url: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=800&fit=crop&crop=face',
  },
];
