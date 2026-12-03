import type { GradientConfig, HSLColor, RGBColor } from '../types/document';

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function normalizeHex(hex: string): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    return (
      '#' +
      cleaned
        .split('')
        .map((c) => c + c)
        .join('')
        .toUpperCase()
    );
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return '#' + cleaned.toUpperCase();
  }
  return '#7148C9';
}

export function hexToRgb(hex: string): RGBColor {
  const norm = normalizeHex(hex).slice(1);
  const num = parseInt(norm, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clamp(Math.round(n), 0, 255).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl(r: number, g: number, b: number): HSLColor {
  const rn = clamp(r, 0, 255) / 255;
  const gn = clamp(g, 0, 255) / 255;
  const bn = clamp(b, 0, 255) / 255;

  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;

  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
    switch (max) {
      case rn:
        h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / delta + 2) * 60;
        break;
      default:
        h = ((rn - gn) / delta + 4) * 60;
        break;
    }
  }

  return {
    h: Math.round(h) % 360,
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h: number, s: number, l: number): RGBColor {
  const hn = ((h % 360) + 360) % 360;
  const sn = clamp(s, 0, 100) / 100;
  const ln = clamp(l, 0, 100) / 100;

  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;

  let r1 = 0;
  let g1 = 0;
  let b1 = 0;

  if (hn < 60) {
    r1 = c;
    g1 = x;
  } else if (hn < 120) {
    r1 = x;
    g1 = c;
  } else if (hn < 180) {
    g1 = c;
    b1 = x;
  } else if (hn < 240) {
    g1 = x;
    b1 = c;
  } else if (hn < 300) {
    r1 = x;
    b1 = c;
  } else {
    r1 = c;
    b1 = x;
  }

  return {
    r: Math.round((r1 + m) * 255),
    g: Math.round((g1 + m) * 255),
    b: Math.round((b1 + m) * 255),
  };
}

export function hexToHsl(hex: string): HSLColor {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

export function hslToHex(h: number, s: number, l: number): string {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

export function hexToRgbaString(hex: string, alpha = 1): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
}

export interface ColorHarmonies {
  complementary: string[];
  analogous: string[];
  triadic: string[];
  splitComplementary: string[];
  tintsAndShades: string[];
}

export function computeColorHarmonies(hex: string): ColorHarmonies {
  const { h, s, l } = hexToHsl(hex);
  return {
    complementary: [hex, hslToHex((h + 180) % 360, s, l)],
    analogous: [
      hslToHex((h - 30 + 360) % 360, s, l),
      hex,
      hslToHex((h + 30) % 360, s, l),
    ],
    triadic: [
      hex,
      hslToHex((h + 120) % 360, s, l),
      hslToHex((h + 240) % 360, s, l),
    ],
    splitComplementary: [
      hex,
      hslToHex((h + 150) % 360, s, l),
      hslToHex((h + 210) % 360, s, l),
    ],
    tintsAndShades: [
      hslToHex(h, s, clamp(l + 28, 8, 95)),
      hslToHex(h, s, clamp(l + 14, 8, 92)),
      hex,
      hslToHex(h, s, clamp(l - 14, 6, 88)),
      hslToHex(h, s, clamp(l - 28, 6, 85)),
    ],
  };
}

export function gradientToCss(gradient: GradientConfig): string {
  const stopsStr = [...gradient.stops]
    .sort((a, b) => a.offset - b.offset)
    .map((s) => `${hexToRgbaString(s.color, s.opacity ?? 1)} ${Math.round(s.offset * 100)}%`)
    .join(', ');
  if (gradient.type === 'radial') {
    return `radial-gradient(circle, ${stopsStr})`;
  }
  return `linear-gradient(${gradient.angle}deg, ${stopsStr})`;
}

export function createCanvasGradient(
  ctx: CanvasRenderingContext2D,
  gradient: GradientConfig,
  x: number,
  y: number,
  width: number,
  height: number
): CanvasGradient {
  let grad: CanvasGradient;
  if (gradient.type === 'radial') {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const radius = Math.max(1, Math.hypot(width, height) / 2);
    grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
  } else {
    const rad = ((gradient.angle - 90) * Math.PI) / 180;
    const cx = x + width / 2;
    const cy = y + height / 2;
    const halfDiag = Math.max(1, Math.hypot(width, height) / 2);
    const dx = Math.cos(rad) * halfDiag;
    const dy = Math.sin(rad) * halfDiag;
    grad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
  }
  const sorted = [...gradient.stops].sort((a, b) => a.offset - b.offset);
  for (const stop of sorted) {
    grad.addColorStop(clamp(stop.offset, 0, 1), hexToRgbaString(stop.color, stop.opacity ?? 1));
  }
  return grad;
}

export interface SwatchPalette {
  id: string;
  name: string;
  colors: string[];
}

export const DEFAULT_SWATCH_PALETTES: SwatchPalette[] = [
  {
    id: 'vibrant-electric',
    name: 'Vibrant Electric',
    colors: ['#7C3AED', '#E11D74', '#FF5E3A', '#F59E0B', '#A855F7', '#10B981', '#1E1533', '#FFFFFF'],
  },
  {
    id: 'lavender-studio',
    name: 'Lavender Studio',
    colors: ['#7148C9', '#A78BFA', '#C4B5FD', '#E9DEFF', '#F8DDF0', '#DB2777', '#29243A', '#FFFFFF'],
  },
  {
    id: 'botanical-rose',
    name: 'Botanical Rose',
    colors: ['#4C1D95', '#9333EA', '#E879F9', '#F472B6', '#FDA4AF', '#5B7A5E', '#A3B899', '#FAF5F0'],
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    colors: ['#2D1E2F', '#6B2D5C', '#B8336A', '#E07A5F', '#F2CC8F', '#D97706', '#65A30D', '#FFF9F2'],
  },
  {
    id: 'monochrome-plum',
    name: 'Plum Neutrals',
    colors: ['#1A1526', '#29243A', '#473E5C', '#685E7D', '#81798F', '#B6ADC9', '#E8E1F0', '#FAF8FF'],
  },
];
