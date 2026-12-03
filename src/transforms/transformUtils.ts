import type { GuideLine, Point2D, Transform } from '../types/document';

export type TransformHandleId =
  | 'nw'
  | 'n'
  | 'ne'
  | 'e'
  | 'se'
  | 's'
  | 'sw'
  | 'w'
  | 'rotate';

export interface HandlePosition {
  id: TransformHandleId;
  x: number;
  y: number;
  cursor: string;
}

export function createDefaultTransform(width: number, height: number, x = 0, y = 0): Transform {
  return {
    x,
    y,
    width,
    height,
    rotation: 0,
    scaleX: 1,
    scaleY: 1,
    flipX: false,
    flipY: false,
  };
}

export function getEffectiveSize(t: Transform): { width: number; height: number } {
  return {
    width: Math.max(1, Math.abs(t.width * t.scaleX)),
    height: Math.max(1, Math.abs(t.height * t.scaleY)),
  };
}

export function getTransformCenter(t: Transform): Point2D {
  const { width, height } = getEffectiveSize(t);
  return {
    x: t.x + width / 2,
    y: t.y + height / 2,
  };
}

export function rotatePointAround(point: Point2D, center: Point2D, angleDeg: number): Point2D {
  const rad = (angleDeg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = point.x - center.x;
  const dy = point.y - center.y;
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  };
}

export function worldToLocalPoint(point: Point2D, t: Transform): Point2D {
  const center = getTransformCenter(t);
  const unrotated = rotatePointAround(point, center, -t.rotation);
  const { width, height } = getEffectiveSize(t);
  let lx = unrotated.x - (center.x - width / 2);
  let ly = unrotated.y - (center.y - height / 2);
  if (t.flipX) lx = width - lx;
  if (t.flipY) ly = height - ly;
  return { x: lx, y: ly };
}

export function isPointInTransform(point: Point2D, t: Transform, padding = 0): boolean {
  const local = worldToLocalPoint(point, t);
  const { width, height } = getEffectiveSize(t);
  return (
    local.x >= -padding &&
    local.x <= width + padding &&
    local.y >= -padding &&
    local.y <= height + padding
  );
}

export function getTransformHandles(t: Transform, zoom = 1): HandlePosition[] {
  const { width, height } = getEffectiveSize(t);
  const center = getTransformCenter(t);
  const rotateOffset = 26 / Math.max(zoom, 0.1);

  const raw: HandlePosition[] = [
    { id: 'nw', x: t.x, y: t.y, cursor: 'nwse-resize' },
    { id: 'n', x: t.x + width / 2, y: t.y, cursor: 'ns-resize' },
    { id: 'ne', x: t.x + width, y: t.y, cursor: 'nesw-resize' },
    { id: 'e', x: t.x + width, y: t.y + height / 2, cursor: 'ew-resize' },
    { id: 'se', x: t.x + width, y: t.y + height, cursor: 'nwse-resize' },
    { id: 's', x: t.x + width / 2, y: t.y + height, cursor: 'ns-resize' },
    { id: 'sw', x: t.x, y: t.y + height, cursor: 'nesw-resize' },
    { id: 'w', x: t.x, y: t.y + height / 2, cursor: 'ew-resize' },
    { id: 'rotate', x: t.x + width / 2, y: t.y - rotateOffset, cursor: 'grab' },
  ];

  if (t.rotation === 0) return raw;

  return raw.map((h) => {
    const p = rotatePointAround({ x: h.x, y: h.y }, center, t.rotation);
    return { ...h, x: p.x, y: p.y };
  });
}

export function hitTestTransformHandle(
  point: Point2D,
  t: Transform,
  zoom: number,
  radiusScreenPx = 9
): TransformHandleId | null {
  const threshold = radiusScreenPx / Math.max(zoom, 0.1);
  const handles = getTransformHandles(t, zoom);
  for (const h of handles) {
    if (Math.hypot(point.x - h.x, point.y - h.y) <= threshold) {
      return h.id;
    }
  }
  return null;
}

export function applyHandleResize(
  initial: Transform,
  handle: Exclude<TransformHandleId, 'rotate'>,
  worldPoint: Point2D,
  maintainAspect = false
): Transform {
  const center = getTransformCenter(initial);
  const localPt = rotatePointAround(worldPoint, center, -initial.rotation);
  const initW = Math.max(1, initial.width * initial.scaleX);
  const initH = Math.max(1, initial.height * initial.scaleY);

  let left = initial.x;
  let right = initial.x + initW;
