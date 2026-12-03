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
    ctx.fillRect(px, py, sz, sz);
    ctx.restore();
    return;
  }

  if (tool === 'airbrush') {
    const particleCount = Math.max(8, Math.round(diameter * 1.4 * settings.flow));
    ctx.fillStyle = hexToRgbaString(color, Math.max(0.04, alpha * 0.35));
    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.pow(Math.random(), 0.75) * radius;
      const px = x + Math.cos(angle) * dist;
      const py = y + Math.sin(angle) * dist;
      const rDot = Math.max(0.6, Math.random() * 1.6);
      ctx.beginPath();
      ctx.arc(px, py, rDot, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (hardness >= 0.94 || radius <= 1.5) {
    ctx.fillStyle = tool === 'eraser' ? `rgba(0,0,0,${alpha})` : hexToRgbaString(color, alpha);
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0.5, radius), 0, Math.PI * 2);
    ctx.fill();
  } else {
    const grad = ctx.createRadialGradient(x, y, radius * hardness * 0.75, x, y, radius);
    const solid = tool === 'eraser' ? `rgba(0,0,0,${alpha})` : hexToRgbaString(color, alpha);
    const transparent = tool === 'eraser' ? 'rgba(0,0,0,0)' : hexToRgbaString(color, 0);
    grad.addColorStop(0, solid);
    grad.addColorStop(1, transparent);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStrokeSegment(
  ctx: CanvasRenderingContext2D,
  session: ActiveStrokeSession,
  rawNext: StrokePoint,
  selection: SelectionState | null,
  docWidth: number,
  docHeight: number
): void {
  const smoothed = smoothStrokePoint(session.smoothedPoint, rawNext, session.settings.smoothing);
  session.smoothedPoint = smoothed;
  session.points.push(smoothed);

  ctx.save();
  if (selection) {
    applySelectionClip(ctx, selection, docWidth, docHeight);
  }

  const from = session.lastStampPoint ?? smoothed;
  const dist = Math.hypot(smoothed.x - from.x, smoothed.y - from.y);
  const spacing =
    session.tool === 'airbrush'
      ? Math.max(2, session.settings.size * 0.25)
      : session.tool === 'pencil'
        ? 1
        : Math.max(1, session.settings.size * 0.14);

  if (session.lastStampPoint === null || dist < spacing) {
    if (session.lastStampPoint === null) {
      stampDab(
        ctx,
        smoothed.x,
        smoothed.y,
        smoothed.pressure,
        session.tool,
        session.color,
        session.settings
      );
      session.lastStampPoint = { ...smoothed };
    }
    ctx.restore();
    return;
  }

  const steps = Math.ceil(dist / spacing);
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const ix = from.x + (smoothed.x - from.x) * t;
    const iy = from.y + (smoothed.y - from.y) * t;
    const ip = from.pressure + (smoothed.pressure - from.pressure) * t;
    stampDab(ctx, ix, iy, ip, session.tool, session.color, session.settings);
  }
  session.lastStampPoint = { ...smoothed };
  ctx.restore();
}
