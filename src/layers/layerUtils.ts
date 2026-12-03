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
    parentId: null,
    visible: true,
    locked: false,
    opacity: 1,
    blendMode: 'source-over',
    transform: createDefaultTransform(docWidth, docHeight, 0, 0),
    effects: {},
    expanded: true,
  };
}

export function renameLayerInList(layers: Layer[], id: string, name: string): Layer[] {
  const trimmed = name.trim();
  if (!trimmed) return layers;
  return layers.map((l) => (l.id === id ? { ...l, name: trimmed } : l));
}

export function deleteLayerFromList(layers: Layer[], id: string): Layer[] {
  const target = layers.find((l) => l.id === id);
  if (!target) return layers;
  if (target.type === 'group') {
    // Delete group and promote its children to root (or remove children? Usually ungroup or remove group & children; let's delete group + children cleanly)
    return layers.filter((l) => l.id !== id && l.parentId !== id);
  }
  return layers.filter((l) => l.id !== id);
}

export function duplicateLayerInList(
  layers: Layer[],
  id: string
): { layers: Layer[]; duplicatedId: string | null; bitmapCloneMap: Record<string, string> } {
  const idx = layers.findIndex((l) => l.id === id);
  if (idx === -1) return { layers, duplicatedId: null, bitmapCloneMap: {} };

  const source = layers[idx];
  const bitmapCloneMap: Record<string, string> = {};
  const clone = structuredClone(source);
  clone.id = generateId(source.type.slice(0, 3));
  clone.name = `${source.name} Copy`;

  if (clone.type === 'raster' || clone.type === 'image') {
    const newBmpId = generateId('bmp');
    bitmapCloneMap[newBmpId] = source.type === 'raster' || source.type === 'image' ? source.bitmapId : '';
    clone.bitmapId = newBmpId;
  }

  if (clone.type === 'vector' || clone.type === 'text' || clone.type === 'image') {
    clone.transform = {
      ...clone.transform,
      x: clone.transform.x + 18,
      y: clone.transform.y + 18,
    };
  }

  const next = [...layers];
  next.splice(idx + 1, 0, clone);
  return { layers: next, duplicatedId: clone.id, bitmapCloneMap };
}

export function reorderLayerInList(layers: Layer[], fromIndex: number, toIndex: number): Layer[] {
  if (
    fromIndex < 0 ||
    fromIndex >= layers.length ||
    toIndex < 0 ||
    toIndex >= layers.length ||
    fromIndex === toIndex
  ) {
    return layers;
  }
  const next = [...layers];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function moveLayerStep(layers: Layer[], id: string, direction: 'up' | 'down'): Layer[] {
  const idx = layers.findIndex((l) => l.id === id);
  if (idx === -1) return layers;
  // Note: layers array is bottom-to-top, so moving "up" visually means index + 1
  const targetIdx = direction === 'up' ? idx + 1 : idx - 1;
  return reorderLayerInList(layers, idx, targetIdx);
}

export function groupLayersInList(
  layers: Layer[],
  layerIds: string[],
  docWidth: number,
  docHeight: number,
  groupName = 'Layer Group'
): { layers: Layer[]; groupId: string | null } {
  const validIds = layerIds.filter((id) => layers.some((l) => l.id === id && l.type !== 'group'));
  if (validIds.length === 0) return { layers, groupId: null };

  const group = createGroupLayer(groupName, docWidth, docHeight);
  let highestIdx = -1;
  layers.forEach((l, i) => {
    if (validIds.includes(l.id)) highestIdx = i;
  });

  const updated = layers.map((l) =>
    validIds.includes(l.id) ? { ...l, parentId: group.id } : l
  );
  updated.splice(highestIdx + 1, 0, group);
  return { layers: updated, groupId: group.id };
}

export function ungroupLayerInList(layers: Layer[], groupId: string): Layer[] {
  return layers
    .filter((l) => l.id !== groupId)
    .map((l) => (l.parentId === groupId ? { ...l, parentId: null } : l));
}

export function isLayerEffectivelyVisible(layer: Layer, allLayers: Layer[]): boolean {
  if (!layer.visible) return false;
  if (layer.parentId) {
    const parent = allLayers.find((l) => l.id === layer.parentId);
    if (parent && !isLayerEffectivelyVisible(parent, allLayers)) return false;
  }
  return true;
}

export function isLayerEffectivelyLocked(layer: Layer, allLayers: Layer[]): boolean {
  if (layer.locked) return true;
  if (layer.parentId) {
    const parent = allLayers.find((l) => l.id === layer.parentId);
    if (parent && isLayerEffectivelyLocked(parent, allLayers)) return true;
  }
  return false;
}

export function getEffectiveOpacity(layer: Layer, allLayers: Layer[]): number {
  let opacity = layer.opacity;
  if (layer.parentId) {
    const parent = allLayers.find((l) => l.id === layer.parentId);
    if (parent) opacity *= getEffectiveOpacity(parent, allLayers);
  }
  return opacity;
}

export const BLEND_MODE_OPTIONS: { value: BlendMode; label: string }[] = [
  { value: 'source-over', label: 'Normal' },
  { value: 'multiply', label: 'Multiply' },
  { value: 'screen', label: 'Screen' },
  { value: 'overlay', label: 'Overlay' },
  { value: 'darken', label: 'Darken' },
  { value: 'lighten', label: 'Lighten' },
  { value: 'color-dodge', label: 'Color Dodge' },
  { value: 'color-burn', label: 'Color Burn' },
  { value: 'hard-light', label: 'Hard Light' },
  { value: 'soft-light', label: 'Soft Light' },
  { value: 'difference', label: 'Difference' },
  { value: 'exclusion', label: 'Exclusion' },
  { value: 'hue', label: 'Hue' },
  { value: 'saturation', label: 'Saturation' },
  { value: 'color', label: 'Color' },
  { value: 'luminosity', label: 'Luminosity' },
];
