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
  let top = initial.y;
  let bottom = initial.y + initH;

  if (handle.includes('w')) left = Math.min(right - 4, localPt.x);
  if (handle.includes('e')) right = Math.max(left + 4, localPt.x);
  if (handle.includes('n')) top = Math.min(bottom - 4, localPt.y);
  if (handle.includes('s')) bottom = Math.max(top + 4, localPt.y);

  let nextW = Math.max(4, right - left);
  let nextH = Math.max(4, bottom - top);

  if (maintainAspect && initH > 0) {
    const aspect = initW / initH;
    if (handle === 'n' || handle === 's') {
      nextW = nextH * aspect;
    } else if (handle === 'e' || handle === 'w') {
      nextH = nextW / aspect;
    } else {
      const scaleW = nextW / initW;
      const scaleH = nextH / initH;
      const uniform = Math.max(scaleW, scaleH);
      nextW = Math.max(4, initW * uniform);
      nextH = Math.max(4, initH * uniform);
      if (handle.includes('w')) left = right - nextW;
      if (handle.includes('n')) top = bottom - nextH;
    }
  }

  return {
    ...initial,
    x: Math.round(left),
    y: Math.round(top),
    width: Math.round(nextW),
    height: Math.round(nextH),
    scaleX: 1,
    scaleY: 1,
  };
}

export function computeRotationAngle(center: Point2D, pointer: Point2D, snap15 = false): number {
  const rad = Math.atan2(pointer.y - center.y, pointer.x - center.x);
  let deg = (rad * 180) / Math.PI + 90;
  if (deg > 180) deg -= 360;
  if (deg <= -180) deg += 360;
  if (snap15) {
    deg = Math.round(deg / 15) * 15;
  }
  return Math.round(deg);
}

export function flipTransformHorizontal(t: Transform): Transform {
  return { ...t, flipX: !t.flipX };
}

export function flipTransformVertical(t: Transform): Transform {
  return { ...t, flipY: !t.flipY };
}

export interface SnapResult {
  x: number;
  y: number;
  snappedX: number | null;
  snappedY: number | null;
}

export function snapTransformPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  docWidth: number,
  docHeight: number,
  options: {
    snapToGrid: boolean;
    gridSize: number;
    snapToGuides: boolean;
    guides: GuideLine[];
    snapToEdges: boolean;
    threshold?: number;
  }
): SnapResult {
  const threshold = options.threshold ?? 6;
  let outX = x;
  let outY = y;
  let snappedX: number | null = null;
  let snappedY: number | null = null;

  const xTargets: number[] = [];
  const yTargets: number[] = [];

  if (options.snapToEdges) {
    xTargets.push(0, docWidth / 2, docWidth);
    yTargets.push(0, docHeight / 2, docHeight);
  }
  if (options.snapToGuides) {
    for (const g of options.guides) {
      if (g.orientation === 'vertical') xTargets.push(g.position);
      else yTargets.push(g.position);
    }
  }

  // Check edges and center against targets
  const xOffsets = [0, width / 2, width];
  let bestDx = threshold + 1;
  for (const target of xTargets) {
    for (const offset of xOffsets) {
      const dist = Math.abs(x + offset - target);
      if (dist < bestDx) {
        bestDx = dist;
        outX = target - offset;
        snappedX = target;
      }
    }
  }

  const yOffsets = [0, height / 2, height];
  let bestDy = threshold + 1;
  for (const target of yTargets) {
    for (const offset of yOffsets) {
      const dist = Math.abs(y + offset - target);
      if (dist < bestDy) {
        bestDy = dist;
        outY = target - offset;
        snappedY = target;
      }
    }
  }

  if (snappedX === null && options.snapToGrid && options.gridSize > 1) {
    outX = Math.round(x / options.gridSize) * options.gridSize;
  }
  if (snappedY === null && options.snapToGrid && options.gridSize > 1) {
    outY = Math.round(y / options.gridSize) * options.gridSize;
  }

  return { x: Math.round(outX), y: Math.round(outY), snappedX, snappedY };
}
