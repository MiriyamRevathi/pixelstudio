import { clamp } from '../colors/colorUtils';
import type { ImageAdjustments } from '../types/document';

export function hasActiveAdjustments(adj?: ImageAdjustments): boolean {
  if (!adj) return false;
  return (
    adj.brightness !== 0 ||
    adj.contrast !== 0 ||
    adj.saturation !== 0 ||
    adj.hue !== 0 ||
    adj.grayscale !== 0 ||
    adj.sepia !== 0 ||
    adj.blur > 0 ||
    adj.sharpen > 0 ||
    adj.noise > 0 ||
    adj.pixelate > 1 ||
    adj.vignette > 0
  );
}

export function adjustmentsToCssFilter(adj: ImageAdjustments): string {
  const parts: string[] = [];
  if (adj.brightness !== 0) {
    parts.push(`brightness(${Math.max(0, 1 + adj.brightness / 100).toFixed(3)})`);
  }
  if (adj.contrast !== 0) {
    parts.push(`contrast(${Math.max(0, 1 + adj.contrast / 100).toFixed(3)})`);
  }
  if (adj.saturation !== 0) {
    parts.push(`saturate(${Math.max(0, 1 + adj.saturation / 100).toFixed(3)})`);
  }
  if (adj.hue !== 0) {
    parts.push(`hue-rotate(${Math.round(adj.hue)}deg)`);
  }
  if (adj.grayscale > 0) {
    parts.push(`grayscale(${clamp(adj.grayscale / 100, 0, 1).toFixed(3)})`);
  }
  if (adj.sepia > 0) {
    parts.push(`sepia(${clamp(adj.sepia / 100, 0, 1).toFixed(3)})`);
  }
  if (adj.blur > 0) {
    parts.push(`blur(${adj.blur.toFixed(1)}px)`);
  }
  return parts.length > 0 ? parts.join(' ') : 'none';
}

export function applyColorMatrixToPixels(
  data: Uint8ClampedArray,
  adj: ImageAdjustments
): void {
  const brightOffset = (adj.brightness / 100) * 255;
  const contrastFactor =
    adj.contrast >= 0
      ? 1 + (adj.contrast / 100) * 2
      : Math.max(0.05, 1 + adj.contrast / 100);
  const satFactor = Math.max(0, 1 + adj.saturation / 100);
  const grayAmt = clamp(adj.grayscale / 100, 0, 1);
  const sepiaAmt = clamp(adj.sepia / 100, 0, 1);
  const hueRad = (adj.hue * Math.PI) / 180;
  const cosH = Math.cos(hueRad);
  const sinH = Math.sin(hueRad);

  const hasHue = adj.hue !== 0;
  const hasNoise = adj.noise > 0;
  const noiseAmp = (adj.noise / 100) * 90;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue;

    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    // Brightness
    if (brightOffset !== 0) {
      r += brightOffset;
      g += brightOffset;
      b += brightOffset;
    }

    // Contrast
    if (adj.contrast !== 0) {
      r = (r - 128) * contrastFactor + 128;
      g = (g - 128) * contrastFactor + 128;
      b = (b - 128) * contrastFactor + 128;
    }

    // Saturation
    if (adj.saturation !== 0) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = lum + (r - lum) * satFactor;
      g = lum + (g - lum) * satFactor;
      b = lum + (b - lum) * satFactor;
    }

    // Hue rotation (Rodrigues matrix around (1,1,1) luminance axis)
    if (hasHue) {
      const nr =
        r * (0.213 + cosH * 0.787 - sinH * 0.213) +
        g * (0.715 - cosH * 0.715 - sinH * 0.715) +
        b * (0.072 - cosH * 0.072 + sinH * 0.928);
      const ng =
        r * (0.213 - cosH * 0.213 + sinH * 0.143) +
        g * (0.715 + cosH * 0.285 + sinH * 0.14) +
        b * (0.072 - cosH * 0.072 - sinH * 0.283);
      const nb =
        r * (0.213 - cosH * 0.213 - sinH * 0.787) +
        g * (0.715 - cosH * 0.715 + sinH * 0.715) +
        b * (0.072 + cosH * 0.928 + sinH * 0.072);
      r = nr;
      g = ng;
      b = nb;
    }

    // Grayscale
    if (grayAmt > 0) {
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      r = r * (1 - grayAmt) + lum * grayAmt;
      g = g * (1 - grayAmt) + lum * grayAmt;
      b = b * (1 - grayAmt) + lum * grayAmt;
    }

    // Sepia
    if (sepiaAmt > 0) {
      const sr = 0.393 * r + 0.769 * g + 0.189 * b;
      const sg = 0.349 * r + 0.686 * g + 0.168 * b;
      const sb = 0.272 * r + 0.534 * g + 0.131 * b;
      r = r * (1 - sepiaAmt) + sr * sepiaAmt;
      g = g * (1 - sepiaAmt) + sg * sepiaAmt;
      b = b * (1 - sepiaAmt) + sb * sepiaAmt;
    }

    // Noise (deterministic hash per pixel index for reproducible previews)
    if (hasNoise) {
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const n = ((seed - Math.floor(seed)) * 2 - 1) * noiseAmp;
      r += n;
      g += n;
      b += n;
    }

    data[i] = clamp(r, 0, 255);
    data[i + 1] = clamp(g, 0, 255);
    data[i + 2] = clamp(b, 0, 255);
  }
}

export function applyPixelateToPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  blockSize: number
): void {
  const step = Math.max(2, Math.round(blockSize));
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      let count = 0;
      const maxY = Math.min(height, y + step);
      const maxX = Math.min(width, x + step);

      for (let py = y; py < maxY; py++) {
        for (let px = x; px < maxX; px++) {
          const idx = (py * width + px) * 4;
          r += data[idx];
          g += data[idx + 1];
          b += data[idx + 2];
          a += data[idx + 3];
          count++;
        }
      }
      if (count === 0) continue;
      const ar = Math.round(r / count);
      const ag = Math.round(g / count);
      const ab = Math.round(b / count);
      const aa = Math.round(a / count);

      for (let py = y; py < maxY; py++) {
        for (let px = x; px < maxX; px++) {
          const idx = (py * width + px) * 4;
          data[idx] = ar;
          data[idx + 1] = ag;
          data[idx + 2] = ab;
          data[idx + 3] = aa;
        }
      }
    }
  }
}

export function applyBoxBlurToPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(25, Math.max(1, Math.round(radius)));
  const temp = new Uint8ClampedArray(data.length);

  // Horizontal pass
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let sr = 0;
      let sg = 0;
      let sb = 0;
      let sa = 0;
      let count = 0;
      const x0 = Math.max(0, x - r);
      const x1 = Math.min(width - 1, x + r);
      for (let kx = x0; kx <= x1; kx++) {
        const idx = (y * width + kx) * 4;
        sr += data[idx];
        sg += data[idx + 1];
        sb += data[idx + 2];
        sa += data[idx + 3];
        count++;
      }
      const outIdx = (y * width + x) * 4;
      temp[outIdx] = sr / count;
      temp[outIdx + 1] = sg / count;
      temp[outIdx + 2] = sb / count;
      temp[outIdx + 3] = sa / count;
    }
