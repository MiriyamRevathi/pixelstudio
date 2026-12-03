import { hexToRgbaString } from '../colors/colorUtils';
import type { BrushSettings, Point2D, SelectionState, ToolId } from '../types/document';
import { applySelectionClip } from '../selection/selectionUtils';

export interface StrokePoint extends Point2D {
  pressure: number; // 0.1..1
}

export interface ActiveStrokeSession {
  tool: ToolId;
  color: string;
  settings: BrushSettings;
  points: StrokePoint[];
  smoothedPoint: StrokePoint | null;
  lastStampPoint: StrokePoint | null;
}

export function isDrawingTool(tool: ToolId): boolean {
  return (
    tool === 'brush' ||
    tool === 'pencil' ||
    tool === 'soft-brush' ||
    tool === 'hard-brush' ||
    tool === 'airbrush' ||
    tool === 'eraser'
  );
}

export function startStrokeSession(
  tool: ToolId,
  color: string,
  settings: BrushSettings,
  startPoint: StrokePoint
): ActiveStrokeSession {
  return {
    tool,
    color,
    settings: { ...settings },
    points: [startPoint],
    smoothedPoint: { ...startPoint },
    lastStampPoint: null,
  };
}

export function smoothStrokePoint(
  prev: StrokePoint | null,
  next: StrokePoint,
  smoothing: number
): StrokePoint {
  if (!prev || smoothing <= 0.01) return next;
  const factor = Math.max(0.08, 1 - smoothing);
  return {
    x: prev.x + (next.x - prev.x) * factor,
    y: prev.y + (next.y - prev.y) * factor,
    pressure: prev.pressure + (next.pressure - prev.pressure) * factor,
  };
}

function getEffectiveHardness(tool: ToolId, settings: BrushSettings): number {
  if (tool === 'pencil' || tool === 'hard-brush') return 1;
  if (tool === 'soft-brush') return Math.min(0.25, settings.hardness);
  if (tool === 'airbrush') return 0.1;
  return settings.hardness;
}

export function stampDab(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  pressure: number,
  tool: ToolId,
  color: string,
  settings: BrushSettings
): void {
  const p = Math.max(0.15, Math.min(1, pressure || 0.7));
  const sizeScale = settings.pressureSize ? 0.35 + p * 0.65 : 1;
  const opacityScale = settings.pressureOpacity ? 0.3 + p * 0.7 : 1;

  const diameter = Math.max(1, settings.size * sizeScale);
  const radius = diameter / 2;
  const alpha = Math.max(0.01, Math.min(1, settings.opacity * settings.flow * opacityScale));
  const hardness = getEffectiveHardness(tool, settings);

  ctx.save();
  if (tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
  } else {
    ctx.globalCompositeOperation = 'source-over';
  }

  if (tool === 'pencil') {
    ctx.fillStyle = hexToRgbaString(color, alpha);
    const px = Math.round(x - radius);
    const py = Math.round(y - radius);
    const sz = Math.max(1, Math.round(diameter));
