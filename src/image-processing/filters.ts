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
