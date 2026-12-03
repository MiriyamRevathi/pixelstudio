import { createCanvasGradient, hexToRgbaString } from '../colors/colorUtils';
import { createVectorLayer, createTextLayer } from '../layers/layerUtils';
import type {
  GradientConfig,
  Layer,
  PathNode,
  ShapeToolSettings,
  StudioDocument,
  TextLayer,
  VectorLayer,
  VectorObject,
} from '../types/document';

export function buildPolygonPoints(
  width: number,
  height: number,
  sides: number,
  starInnerRatio?: number
): PathNode[] {
  const n = Math.max(3, Math.min(24, Math.round(sides)));
  const cx = width / 2;
  const cy = height / 2;
  const rx = width / 2;
  const ry = height / 2;
  const pts: PathNode[] = [];

  if (starInnerRatio && starInnerRatio > 0 && starInnerRatio < 1) {
    const total = n * 2;
    for (let i = 0; i < total; i++) {
      const angle = (i * Math.PI) / n - Math.PI / 2;
      const mult = i % 2 === 0 ? 1 : starInnerRatio;
      pts.push({
        x: cx + Math.cos(angle) * rx * mult,
        y: cy + Math.sin(angle) * ry * mult,
      });
    }
    return pts;
  }

  for (let i = 0; i < n; i++) {
    const angle = (i * Math.PI * 2) / n - Math.PI / 2;
    pts.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }
  return pts;
}

export function createVectorFromTool(
  kind: VectorObject['kind'],
  settings: ShapeToolSettings,
  width: number,
  height: number,
  points?: PathNode[]
): VectorObject {
  const base: VectorObject = {
    kind,
    fillType: kind === 'line' ? 'none' : settings.fillType,
    fillColor: settings.fillColor,
    fillOpacity: 1,
    fillGradient:
      settings.fillType === 'gradient' ? structuredClone(settings.fillGradient) : undefined,
    strokeEnabled: kind === 'line' ? true : settings.strokeEnabled,
    strokeColor: settings.strokeColor,
    strokeWidth: Math.max(1, settings.strokeWidth),
    strokeOpacity: 1,
    strokeCap: 'round',
    strokeJoin: 'round',
    cornerRadius: settings.cornerRadius,
    sides: settings.polygonSides,
    closed: kind !== 'line',
  };

  if (kind === 'line') {
    base.points = points ?? [
      { x: 0, y: 0 },
      { x: width, y: height },
    ];
    base.closed = false;
  } else if (kind === 'path') {
    base.points = points ?? [
      { x: 0, y: height },
      { x: width * 0.5, y: 0 },
      { x: width, y: height },
    ];
    base.closed = true;
  } else if (kind === 'polygon') {
    base.points = buildPolygonPoints(width, height, settings.polygonSides);
    base.closed = true;
  }

  return base;
}

export function traceVectorShape(
  ctx: CanvasRenderingContext2D,
  vector: VectorObject,
  width: number,
  height: number
): void {
  ctx.beginPath();
  if (vector.kind === 'rect') {
    const r = Math.min(vector.cornerRadius ?? 0, width / 2, height / 2);
    if (r > 0) {
      ctx.moveTo(r, 0);
      ctx.lineTo(width - r, 0);
      ctx.quadraticCurveTo(width, 0, width, r);
      ctx.lineTo(width, height - r);
      ctx.quadraticCurveTo(width, height, width - r, height);
      ctx.lineTo(r, height);
      ctx.quadraticCurveTo(0, height, 0, height - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
    } else {
      ctx.rect(0, 0, width, height);
    }
  } else if (vector.kind === 'ellipse') {
    ctx.ellipse(width / 2, height / 2, Math.max(0.5, width / 2), Math.max(0.5, height / 2), 0, 0, Math.PI * 2);
  } else if (vector.kind === 'line') {
    const pts = vector.points && vector.points.length >= 2 ? vector.points : [{ x: 0, y: 0 }, { x: width, y: height }];
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
  } else if (vector.kind === 'polygon' || vector.kind === 'path') {
    const pts =
      vector.points && vector.points.length >= 2
        ? vector.points
        : buildPolygonPoints(width, height, vector.sides ?? 6, vector.starInnerRatio);
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      if (
        prev.cp2x !== undefined &&
        prev.cp2y !== undefined &&
        cur.cp1x !== undefined &&
        cur.cp1y !== undefined
      ) {
        ctx.bezierCurveTo(prev.cp2x, prev.cp2y, cur.cp1x, cur.cp1y, cur.x, cur.y);
      } else {
        ctx.lineTo(cur.x, cur.y);
      }
    }
    if (vector.closed !== false) {
      ctx.closePath();
    }
  }
}

export function renderVectorObject(
  ctx: CanvasRenderingContext2D,
  vector: VectorObject,
  width: number,
  height: number
): void {
  traceVectorShape(ctx, vector, width, height);

  if (vector.fillType !== 'none' && vector.kind !== 'line') {
    ctx.save();
    ctx.globalAlpha *= vector.fillOpacity;
    if (vector.fillType === 'gradient' && vector.fillGradient) {
      ctx.fillStyle = createCanvasGradient(ctx, vector.fillGradient, 0, 0, width, height);
    } else {
      ctx.fillStyle = vector.fillColor;
    }
    ctx.fill();
    ctx.restore();
  }

  if (vector.strokeEnabled && vector.strokeWidth > 0) {
    ctx.save();
