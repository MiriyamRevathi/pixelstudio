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
  strokeJoin: 'miter' | 'round' | 'bevel';
  cornerRadius?: number; // for rect
  sides?: number; // for polygon (3..12)
  starInnerRatio?: number; // optional star ratio (0..1)
  points?: PathNode[]; // relative to layer width/height or local 0..w, 0..h
  closed?: boolean;
}

export type TextAlign = 'left' | 'center' | 'right';
export type TextTransformMode = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

export interface TextObject {
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: number; // 300..900
  fontStyle: 'normal' | 'italic';
  letterSpacing: number; // px
  lineHeight: number; // multiplier e.g. 1.3
  align: TextAlign;
  color: string;
  textTransform: TextTransformMode;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;
}

export interface BaseLayer {
  id: string;
  name: string;
  type: LayerType;
  parentId: string | null;
  visible: boolean;
  locked: boolean;
  opacity: number; // 0..1
  blendMode: BlendMode;
  transform: Transform;
  effects: LayerEffectStyle;
  adjustments?: ImageAdjustments;
  expanded?: boolean; // for group layers
}

export interface RasterLayer extends BaseLayer {
  type: 'raster';
  bitmapId: string;
  dataUrl?: string; // persisted snapshot
}

export interface ImageLayer extends BaseLayer {
  type: 'image';
  bitmapId: string;
  sourceDataUrl: string;
  naturalWidth: number;
  naturalHeight: number;
}

export interface VectorLayer extends BaseLayer {
  type: 'vector';
  vector: VectorObject;
}

export interface TextLayer extends BaseLayer {
  type: 'text';
  text: TextObject;
}

export interface AdjustmentLayer extends BaseLayer {
  type: 'adjustment';
  adjustments: ImageAdjustments;
}

export interface GroupLayer extends BaseLayer {
  type: 'group';
}

export type Layer =
  | RasterLayer
  | ImageLayer
  | VectorLayer
  | TextLayer
  | AdjustmentLayer
  | GroupLayer;

export type SelectionKind = 'rect' | 'ellipse' | 'lasso';

export interface Point2D {
  x: number;
  y: number;
}

export interface SelectionState {
  kind: SelectionKind;
  x: number;
  y: number;
  width: number;
  height: number;
  points?: Point2D[];
  inverted: boolean;
}

export interface GuideLine {
  id: string;
  orientation: 'horizontal' | 'vertical';
  position: number; // in document pixels
}

export interface StudioDocument {
  id: string;
  name: string;
  width: number;
  height: number;
  dpi: number;
  background: DocumentBackground;
  layers: Layer[]; // Bottom-to-top rendering order
  guides: GuideLine[];
  createdAt: number;
  updatedAt: number;
}

export type ToolId =
  | 'move'
  | 'select-rect'
  | 'select-ellipse'
  | 'select-lasso'
  | 'crop'
  | 'brush'
  | 'pencil'
  | 'soft-brush'
  | 'hard-brush'
  | 'airbrush'
  | 'eraser'
  | 'line'
  | 'rect'
  | 'ellipse'
  | 'polygon'
  | 'pen'
  | 'node-edit'
  | 'text'
  | 'eyedropper'
  | 'hand'
  | 'zoom';

export interface BrushSettings {
  size: number; // 1..250
  opacity: number; // 0.01..1
  hardness: number; // 0..1
  flow: number; // 0.05..1
  smoothing: number; // 0..0.92
  pressureSize: boolean;
  pressureOpacity: boolean;
}

export interface ShapeToolSettings {
  fillType: 'none' | 'solid' | 'gradient';
  fillColor: string;
  fillGradient: GradientConfig;
  strokeEnabled: boolean;
  strokeColor: string;
  strokeWidth: number;
  cornerRadius: number;
  polygonSides: number;
}

export interface TextToolSettings {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  fontStyle: 'normal' | 'italic';
  letterSpacing: number;
  lineHeight: number;
  align: TextAlign;
  textTransform: TextTransformMode;
  outlineEnabled: boolean;
  outlineColor: string;
  outlineWidth: number;
}

export interface StudioAsset {
  id: string;
  name: string;
  folder: string;
  mimeType: string;
  width: number;
  height: number;
  dataUrl: string;
  createdAt: number;
}

export interface HistorySnapshot {
  id: string;
  label: string;
  timestamp: number;
  isCheckpoint: boolean;
  document: StudioDocument;
  // Memory-conscious delta: stores dataUrls only for raster bitmaps changed or referenced
  bitmapDataUrls: Record<string, string>;
}

export interface ProjectMetadata {
  id: string;
  name: string;
  width: number;
  height: number;
  dpi: number;
  layerCount: number;
  updatedAt: number;
  createdAt: number;
  thumbnailDataUrl: string;
}

export interface SerializedProjectFile {
  format: 'pixelstudio-project';
  version: 1;
  document: StudioDocument;
  bitmaps: Record<string, string>;
}

export interface WorkspacePreferences {
  showGrid: boolean;
  gridSize: number;
  showRulers: boolean;
  showGuides: boolean;
  snapToGrid: boolean;
  snapToGuides: boolean;
  snapToEdges: boolean;
  autosaveEnabled: boolean;
  autosaveIntervalSec: number;
  canvasBackdrop: 'lavender' | 'light' | 'plum-dark';
  maxHistoryStates: number;
}

export interface RGBColor {
  r: number;
  g: number;
  b: number;
}

export interface HSLColor {
  h: number; // 0..360
  s: number; // 0..100
  l: number; // 0..100
}
