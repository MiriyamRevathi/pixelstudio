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
    expect(Math.round(aspectResized.width / aspectResized.height)).toBe(2);

    const angle = computeRotationAngle({ x: 100, y: 100 }, { x: 200, y: 100 }, true);
    expect(angle).toBe(90);

    expect(flipTransformHorizontal(t).flipX).toBe(true);
    expect(flipTransformVertical(t).flipY).toBe(true);

    const snapped = snapTransformPosition(98, 48, 100, 100, 500, 500, {
      snapToGrid: true,
      gridSize: 25,
      snapToGuides: true,
      guides: [{ id: 'g1', orientation: 'vertical', position: 100 }],
      snapToEdges: true,
      threshold: 6,
    });
    expect(snapped.x).toBe(100);
    expect(snapped.snappedX).toBe(100);
    expect(snapped.y).toBe(50);
  });
});

describe('Selection geometry & inversion', () => {
  it('evaluates rectangular, elliptical, freehand lasso, and inverted selections', () => {
    const rect = createRectSelection(10, 20, 110, 120, 'rect');
    expect(isPointInSelection({ x: 50, y: 50 }, rect)).toBe(true);
    expect(isPointInSelection({ x: 5, y: 5 }, rect)).toBe(false);

    const inv = invertSelection(rect);
    expect(isPointInSelection({ x: 50, y: 50 }, inv)).toBe(false);
    expect(isPointInSelection({ x: 5, y: 5 }, inv)).toBe(true);

    const ellipse = createRectSelection(0, 0, 100, 100, 'ellipse');
    expect(isPointInSelection({ x: 50, y: 50 }, ellipse)).toBe(true);
    expect(isPointInSelection({ x: 2, y: 2 }, ellipse)).toBe(false);

    const lasso = createLassoSelection([
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 50, y: 100 },
    ]);
    expect(lasso).not.toBeNull();
    expect(isPointInSelection({ x: 50, y: 30 }, lasso!)).toBe(true);
    expect(isPointInSelection({ x: 95, y: 95 }, lasso!)).toBe(false);
  });
});

describe('Drawing stroke smoothing', () => {
  it('creates a stroke session and smooths pointer transitions', () => {
    const session = startStrokeSession(
      'brush',
      '#7148C9',
      {
        size: 16,
        opacity: 1,
        hardness: 0.8,
        flow: 1,
        smoothing: 0.5,
        pressureSize: true,
        pressureOpacity: false,
      },
      { x: 0, y: 0, pressure: 0.5 }
    );
    const smoothed = smoothStrokePoint(session.smoothedPoint, { x: 100, y: 40, pressure: 1 }, 0.5);
    expect(smoothed.x).toBe(50);
    expect(smoothed.y).toBe(20);
    expect(smoothed.pressure).toBe(0.75);
  });
});

describe('Image processing pixel pipeline', () => {
  it('applies brightness, grayscale, pixelate, and builds CSS filter strings', () => {
    const adj = { ...DEFAULT_ADJUSTMENTS, brightness: 50, grayscale: 100 };
    expect(hasActiveAdjustments(adj)).toBe(true);
    expect(adjustmentsToCssFilter(adj)).toContain('brightness(1.500)');
    expect(adjustmentsToCssFilter(adj)).toContain('grayscale(1.000)');

    // 2x2 test image: pure purple pixel (120, 40, 200, 255)
    const pixels = new Uint8ClampedArray([
      120, 40, 200, 255,
      120, 40, 200, 255,
      120, 40, 200, 255,
      120, 40, 200, 255,
    ]);
    const out = processPixels(pixels, 2, 2, { ...DEFAULT_ADJUSTMENTS, grayscale: 100 });
    expect(out[0]).toBe(out[1]);
    expect(out[1]).toBe(out[2]);
    expect(out[3]).toBe(255);
  });
});

describe('Document model, templates, serialization, SVG export & history', () => {
  it('clamps document dimensions, serializes/parses project files, and exports valid SVG', () => {
    const doc = createBlankDocument({ name: 'Test Doc', width: 1200, height: 900, dpi: 300 });
    expect(doc.width).toBe(1200);
    expect(doc.layers).toHaveLength(1);

    const tiny = createBlankDocument({ name: 'Clamp Test', width: 2, height: 99999 });
    expect(tiny.width).toBe(16);
    expect(tiny.height).toBe(8192);

    const tplDoc = STUDIO_TEMPLATES[0].build();
    const serialized = serializeProjectDocument(tplDoc, {});
    const restored = parseSerializedProject(JSON.stringify(serialized));
    expect(restored.document.name).toBe(tplDoc.name);
    expect(restored.document.layers.length).toBe(tplDoc.layers.length);

    const svg = exportDocumentToSvg(tplDoc, {}, true);
    expect(svg).toContain('<svg');
    expect(svg).toContain(`viewBox="0 0 ${tplDoc.width} ${tplDoc.height}"`);
    expect(buildPolygonPoints(100, 100, 6)).toHaveLength(6);
  });

  it('supports undo, redo, jump-to-state, and checkpoint preservation', () => {
    const doc1 = createBlankDocument({ name: 'State 1', width: 400, height: 400 });
    const doc2 = { ...doc1, name: 'State 2' };
    const doc3 = { ...doc1, name: 'State 3' };

    let hist = createInitialHistoryState(3);
    const s1 = createHistorySnapshot(doc1, {}, 'Initial', true);
    const s2 = createHistorySnapshot(doc2, {}, 'Rename to 2');
    const s3 = createHistorySnapshot(doc3, {}, 'Rename to 3');

    hist = pushHistorySnapshot(hist, s1);
    hist = pushHistorySnapshot(hist, s2);
    hist = pushHistorySnapshot(hist, s3);
    hist = markPresentAsCheckpoint(hist, 'Final Checkpoint');
    expect(hist.present?.isCheckpoint).toBe(true);

    hist = undoHistory(hist);
    expect(hist.present?.document.name).toBe('State 2');

    hist = redoHistory(hist);
    expect(hist.present?.document.name).toBe('State 3');

    hist = jumpToHistorySnapshot(hist, s1.id);
    expect(hist.present?.document.name).toBe('State 1');
    expect(hist.future).toHaveLength(2);
  });

  it('provides curated creative posts with vibrant palettes and categories', async () => {
    const { SEEDED_CREATIVE_POSTS } = await import('../documents/creativePosts');
    const { DEFAULT_SWATCH_PALETTES } = await import('../colors/colorUtils');
    expect(SEEDED_CREATIVE_POSTS.length).toBeGreaterThanOrEqual(8);
    expect(SEEDED_CREATIVE_POSTS.every((p) => p.palette.length >= 3)).toBe(true);
    expect(DEFAULT_SWATCH_PALETTES[0].id).toBe('vibrant-electric');
  });
});
