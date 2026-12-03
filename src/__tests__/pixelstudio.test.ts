import { describe, expect, it } from 'vitest';
import {
  computeColorHarmonies,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  rgbToHex,
  rgbToHsl,
} from '../colors/colorUtils';
import { parseSerializedProject, serializeProjectDocument } from '../documents/persistence';
import { createBlankDocument, STUDIO_TEMPLATES } from '../documents/templates';
import { smoothStrokePoint, startStrokeSession } from '../drawing/brushEngine';
import {
  createHistorySnapshot,
  createInitialHistoryState,
  jumpToHistorySnapshot,
  markPresentAsCheckpoint,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
} from '../history/historyManager';
import {
  adjustmentsToCssFilter,
  hasActiveAdjustments,
  processPixels,
} from '../image-processing/filters';
import {
  createRasterLayer,
  createTextLayer,
  deleteLayerFromList,
  duplicateLayerInList,
  groupLayersInList,
  isLayerEffectivelyVisible,
  moveLayerStep,
  renameLayerInList,
  reorderLayerInList,
  ungroupLayerInList,
} from '../layers/layerUtils';
import {
  createLassoSelection,
  createRectSelection,
  invertSelection,
  isPointInSelection,
} from '../selection/selectionUtils';
import {
  applyHandleResize,
  computeRotationAngle,
  createDefaultTransform,
  flipTransformHorizontal,
  flipTransformVertical,
  isPointInTransform,
  snapTransformPosition,
} from '../transforms/transformUtils';
import { DEFAULT_ADJUSTMENTS } from '../types/document';
import { buildPolygonPoints, exportDocumentToSvg } from '../vectors/vectorUtils';

describe('Color Studio conversions & harmonies', () => {
  it('converts HEX <-> RGB <-> HSL accurately', () => {
    expect(normalizeHex('#a78bfa')).toBe('#A78BFA');
    expect(hexToRgb('#7148C9')).toEqual({ r: 113, g: 72, b: 201 });
    expect(rgbToHex(113, 72, 201)).toBe('#7148C9');

    const hsl = rgbToHsl(113, 72, 201);
    expect(hsl.h).toBeGreaterThanOrEqual(255);
    expect(hsl.h).toBeLessThanOrEqual(262);
    expect(hslToHex(hsl.h, hsl.s, hsl.l)).toMatch(/^#[0-9A-F]{6}$/);
    expect(hexToHsl('#FFFFFF').l).toBe(100);
  });

  it('computes local complementary, analogous, and triadic harmonies', () => {
    const harmonies = computeColorHarmonies('#7148C9');
    expect(harmonies.complementary).toHaveLength(2);
    expect(harmonies.analogous).toHaveLength(3);
    expect(harmonies.triadic).toHaveLength(3);
    expect(harmonies.tintsAndShades).toHaveLength(5);
  });
});

describe('Layer operations & ordering', () => {
  it('creates, renames, duplicates, reorders, groups, ungroups, and deletes layers', () => {
    const l1 = createRasterLayer(800, 600, 'Sketch');
    const l2 = createTextLayer(
      {
        content: 'Hello',
        fontFamily: 'Georgia, serif',
        fontSize: 32,
        fontWeight: 700,
        fontStyle: 'normal',
        letterSpacing: 0,
        lineHeight: 1.2,
        align: 'left',
        color: '#29243A',
        textTransform: 'none',
        outlineEnabled: false,
        outlineColor: '#FFFFFF',
        outlineWidth: 0,
      },
      20,
      20
    );
    let layers: import('../types/document').Layer[] = [l1, l2];

    layers = renameLayerInList(layers, l1.id, 'Underpainting');
    expect(layers[0].name).toBe('Underpainting');

    const dup = duplicateLayerInList(layers, l1.id);
    expect(dup.layers).toHaveLength(3);
    expect(dup.duplicatedId).toBeTruthy();
    layers = dup.layers;

    // Move l1 up one step
    layers = moveLayerStep(layers, l1.id, 'up');
    expect(layers[1].id).toBe(l1.id);

    // Reorder back to index 0
    layers = reorderLayerInList(layers, 1, 0);
    expect(layers[0].id).toBe(l1.id);

    // Group two layers and check parent visibility inheritance
    const grouped = groupLayersInList(layers, [l1.id, l2.id], 800, 600, 'Art Group');
    expect(grouped.groupId).toBeTruthy();
    const hiddenGroup = grouped.layers.map((l) =>
      l.id === grouped.groupId ? { ...l, visible: false } : l
    );
    const child = hiddenGroup.find((l) => l.id === l1.id)!;
    expect(isLayerEffectivelyVisible(child, hiddenGroup)).toBe(false);

    const ungrouped = ungroupLayerInList(hiddenGroup, grouped.groupId!);
    expect(ungrouped.find((l) => l.id === l1.id)?.parentId).toBeNull();

    const deleted = deleteLayerFromList(ungrouped, l2.id);
    expect(deleted.some((l) => l.id === l2.id)).toBe(false);
  });
});

describe('Transform math & snapping', () => {
  it('resizes, rotates, flips, hit-tests, and snaps transforms accurately', () => {
    const t = createDefaultTransform(200, 100, 50, 40);
    expect(isPointInTransform({ x: 100, y: 80 }, t)).toBe(true);
    expect(isPointInTransform({ x: 10, y: 10 }, t)).toBe(false);

    const resized = applyHandleResize(t, 'se', { x: 350, y: 240 }, false);
    expect(resized.width).toBe(300);
    expect(resized.height).toBe(200);

    const aspectResized = applyHandleResize(t, 'se', { x: 450, y: 150 }, true);
