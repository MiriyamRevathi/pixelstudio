export type BlendMode =
  | 'source-over'
  | 'multiply'
  | 'screen'
  | 'overlay'
  | 'darken'
  | 'lighten'
  | 'color-dodge'
  | 'color-burn'
  | 'hard-light'
  | 'soft-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export type LayerType = 'raster' | 'vector' | 'text' | 'image' | 'adjustment' | 'group';

export type BackgroundType = 'solid' | 'transparent' | 'gradient';

export interface GradientStop {
  offset: number; // 0..1
  color: string; // HEX
  opacity?: number; // 0..1
}

export interface GradientConfig {
  type: 'linear' | 'radial';
  angle: number; // degrees 0..360
  stops: GradientStop[];
}

export interface DocumentBackground {
  type: BackgroundType;
  color: string;
  gradient?: GradientConfig;
}

export interface Transform {
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // degrees
  scaleX: number;
  scaleY: number;
  flipX: boolean;
  flipY: boolean;
}

export interface LayerEffectStyle {
  dropShadow?: {
    enabled: boolean;
    color: string;
    opacity: number;
    blur: number;
    offsetX: number;
    offsetY: number;
  };
  glow?: {
    enabled: boolean;
    color: string;
    opacity: number;
    blur: number;
  };
}

export interface ImageAdjustments {
  brightness: number; // -100..100
  contrast: number; // -100..100
  saturation: number; // -100..100
  hue: number; // -180..180
  grayscale: number; // 0..100
  sepia: number; // 0..100
  blur: number; // 0..40 px
  sharpen: number; // 0..100
  noise: number; // 0..100
  pixelate: number; // 1..40
  vignette: number; // 0..100
}

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0,
  contrast: 0,
  saturation: 0,
  hue: 0,
  grayscale: 0,
  sepia: 0,
  blur: 0,
  sharpen: 0,
  noise: 0,
  pixelate: 1,
  vignette: 0,
};

export interface PathNode {
  x: number;
  y: number;
  cp1x?: number;
  cp1y?: number;
  cp2x?: number;
  cp2y?: number;
}

export type VectorShapeKind = 'rect' | 'ellipse' | 'polygon' | 'line' | 'path';

export interface VectorObject {
  kind: VectorShapeKind;
  fillType: 'none' | 'solid' | 'gradient';
  fillColor: string;
  fillOpacity: number;
  fillGradient?: GradientConfig;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
  strokeOpacity: number;
  strokeDash?: number[];
  strokeCap: 'butt' | 'round' | 'square';
