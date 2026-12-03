import type { Point2D, SelectionKind, SelectionState } from '../types/document';

export function createRectSelection(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  kind: Extract<SelectionKind, 'rect' | 'ellipse'> = 'rect'
): SelectionState {
  const x = Math.min(x1, x2);
  const y = Math.min(y1, y2);
  const width = Math.abs(x2 - x1);
  const height = Math.abs(y2 - y1);
  return {
    kind,
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height),
    inverted: false,
  };
}

export function createLassoSelection(points: Point2D[]): SelectionState | null {
  if (points.length < 3) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.x > maxX) maxX = p.x;
    if (p.y > maxY) maxY = p.y;
  }
  const width = Math.max(1, maxX - minX);
  const height = Math.max(1, maxY - minY);
  return {
    kind: 'lasso',
    x: Math.round(minX),
    y: Math.round(minY),
    width: Math.round(width),
    height: Math.round(height),
    points: points.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) })),
    inverted: false,
  };
}

export function invertSelection(sel: SelectionState): SelectionState {
  return { ...sel, inverted: !sel.inverted };
}

export function isPointInPolygon(pt: Point2D, polygon: Point2D[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i].x;
    const yi = polygon[i].y;
    const xj = polygon[j].x;
    const yj = polygon[j].y;

    const intersect =
      yi > pt.y !== yj > pt.y &&
      pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function isPointInSelection(pt: Point2D, sel: SelectionState): boolean {
  let inside = false;
  if (sel.kind === 'rect') {
    inside =
      pt.x >= sel.x &&
      pt.x <= sel.x + sel.width &&
      pt.y >= sel.y &&
      pt.y <= sel.y + sel.height;
  } else if (sel.kind === 'ellipse') {
    const rx = sel.width / 2;
    const ry = sel.height / 2;
    if (rx > 0 && ry > 0) {
      const cx = sel.x + rx;
      const cy = sel.y + ry;
      const nx = (pt.x - cx) / rx;
      const ny = (pt.y - cy) / ry;
      inside = nx * nx + ny * ny <= 1;
    }
  } else if (sel.kind === 'lasso' && sel.points && sel.points.length >= 3) {
    inside = isPointInPolygon(pt, sel.points);
  }
  return sel.inverted ? !inside : inside;
}

export function applySelectionClip(
  ctx: CanvasRenderingContext2D,
  sel: SelectionState,
  docWidth: number,
  docHeight: number
): void {
  ctx.beginPath();
  if (sel.inverted) {
    ctx.rect(0, 0, docWidth, docHeight);
  }
  traceSelectionPath(ctx, sel);
  ctx.clip(sel.inverted ? 'evenodd' : 'nonzero');
}

export function traceSelectionPath(ctx: CanvasRenderingContext2D, sel: SelectionState): void {
  if (sel.kind === 'rect') {
    ctx.rect(sel.x, sel.y, sel.width, sel.height);
  } else if (sel.kind === 'ellipse') {
    const rx = Math.max(0.5, sel.width / 2);
    const ry = Math.max(0.5, sel.height / 2);
    ctx.moveTo(sel.x + sel.width, sel.y + ry);
    ctx.ellipse(sel.x + rx, sel.y + ry, rx, ry, 0, 0, Math.PI * 2);
  } else if (sel.kind === 'lasso' && sel.points && sel.points.length >= 2) {
    ctx.moveTo(sel.points[0].x, sel.points[0].y);
    for (let i = 1; i < sel.points.length; i++) {
      ctx.lineTo(sel.points[i].x, sel.points[i].y);
    }
    ctx.closePath();
  }
}

export function clampSelectionToDocument(
  sel: SelectionState,
  docWidth: number,
  docHeight: number
): SelectionState {
  const x = Math.max(0, Math.min(docWidth, sel.x));
  const y = Math.max(0, Math.min(docHeight, sel.y));
  const right = Math.max(x, Math.min(docWidth, sel.x + sel.width));
  const bottom = Math.max(y, Math.min(docHeight, sel.y + sel.height));
  return {
    ...sel,
    x,
    y,
    width: Math.max(1, right - x),
    height: Math.max(1, bottom - y),
  };
}
