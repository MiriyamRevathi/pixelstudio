import { createDefaultTransform } from '../transforms/transformUtils';
import {
  DEFAULT_ADJUSTMENTS,
  type AdjustmentLayer,
  type BlendMode,
  type GroupLayer,
  type ImageAdjustments,
  type ImageLayer,
  type Layer,
  type RasterLayer,
  type TextLayer,
  type TextObject,
  type VectorLayer,
  type VectorObject,
} from '../types/document';

export function generateId(prefix = 'id'): string {
  const rand = Math.random().toString(36).slice(2, 9);
  return `${prefix}_${Date.now().toString(36)}_${rand}`;
}

export function createRasterLayer(
  width: number,
  height: number,
  name = 'Paint Layer',
  parentId: string | null = null
): RasterLayer {
  const id = generateId('layer');
  return {
    id,
    name,
    type: 'raster',
    parentId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(width, height, 0, 0),
    effects: {},
    bitmapId: generateId('bmp'),
  };
}

export function createVectorLayer(
  vector: VectorObject,
  x: number,
  y: number,
  width: number,
  height: number,
  name = 'Vector Shape',
  parentId: string | null = null
): VectorLayer {
  return {
    id: generateId('vec'),
    name,
    type: 'vector',
    parentId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(Math.max(4, width), Math.max(4, height), x, y),
    effects: {},
    vector,
  };
}

export function createTextLayer(
  text: TextObject,
  x: number,
  y: number,
  width = 360,
  height = 84,
  name = 'Text Layer',
  parentId: string | null = null
): TextLayer {
  return {
    id: generateId('txt'),
    name,
    type: 'text',
    parentId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(width, height, x, y),
    effects: {},
    text,
  };
}

export function createImageLayer(
  sourceDataUrl: string,
  naturalWidth: number,
  naturalHeight: number,
  docWidth: number,
  docHeight: number,
  name = 'Image Layer',
  parentId: string | null = null
): ImageLayer {
  // Fit nicely inside document while keeping aspect ratio
  const scale = Math.min(1, (docWidth * 0.85) / Math.max(1, naturalWidth), (docHeight * 0.85) / Math.max(1, naturalHeight));
  const w = Math.max(16, Math.round(naturalWidth * scale));
  const h = Math.max(16, Math.round(naturalHeight * scale));
  const x = Math.round((docWidth - w) / 2);
  const y = Math.round((docHeight - h) / 2);

  return {
    id: generateId('img'),
    name,
    type: 'image',
    parentId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(w, h, x, y),
    effects: {},
    adjustments: { ...DEFAULT_ADJUSTMENTS },
    bitmapId: generateId('bmp'),
    sourceDataUrl,
    naturalWidth,
    naturalHeight,
  };
}

export function createAdjustmentLayer(
  name = 'Color Adjustment',
  initial: Partial<ImageAdjustments> = {},
  docWidth = 1080,
  docHeight = 1080,
  parentId: string | null = null
): AdjustmentLayer {
  return {
    id: generateId('adj'),
    name,
    type: 'adjustment',
    parentId,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(docWidth, docHeight, 0, 0),
    effects: {},
    adjustments: { ...DEFAULT_ADJUSTMENTS, ...initial },
  };
}

export function createGroupLayer(
  name = 'Group',
  docWidth = 1080,
  docHeight = 1080
): GroupLayer {
  return {
    id: generateId('grp'),
    name,
    type: 'group',
