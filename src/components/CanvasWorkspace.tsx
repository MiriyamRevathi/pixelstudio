import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { canvasBuffers } from '../canvas/bufferStore';
import { renderDocumentToCanvas } from '../canvas/renderer';
import { rgbToHex } from '../colors/colorUtils';
import {
  drawStrokeSegment,
  isDrawingTool,
  startStrokeSession,
  type ActiveStrokeSession,
} from '../drawing/brushEngine';
import { isLayerEffectivelyLocked } from '../layers/layerUtils';
import {
  createLassoSelection,
  createRectSelection,
  traceSelectionPath,
} from '../selection/selectionUtils';
import { useStudioStore, type CropRect } from '../store/useStudioStore';
import {
  applyHandleResize,
  computeRotationAngle,
  getEffectiveSize,
  getTransformCenter,
  getTransformHandles,
  hitTestTransformHandle,
  isPointInTransform,
  snapTransformPosition,
  worldToLocalPoint,
  type TransformHandleId,
} from '../transforms/transformUtils';
import type { PathNode, Point2D, Transform, VectorLayer } from '../types/document';
import { createVectorFromTool, renderVectorObject } from '../vectors/vectorUtils';

interface DragState {
  mode:
    | 'none'
    | 'pan'
    | 'draw'
    | 'move-layer'
    | 'resize-layer'
    | 'rotate-layer'
    | 'select-rect'
    | 'select-ellipse'
    | 'select-lasso'
    | 'draw-shape'
    | 'node-drag'
    | 'crop-drag'
    | 'ruler-guide';
  startDoc: Point2D;
  startClient: Point2D;
  startPan: Point2D;
  initialTransform?: Transform;
  handle?: TransformHandleId;
  nodeIndex?: number;
  lassoPoints?: Point2D[];
  currentDoc?: Point2D;
  strokeSession?: ActiveStrokeSession;
  strokeLayerBitmapId?: string;
  initialCrop?: CropRect;
  cropEdge?: 'move' | 'nw' | 'ne' | 'sw' | 'se';
  guideOrientation?: 'horizontal' | 'vertical';
}

export const CanvasWorkspace: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);
  const activeTool = useStudioStore((s) => s.activeTool);
  const primaryColor = useStudioStore((s) => s.primaryColor);
  const brushSettings = useStudioStore((s) => s.brushSettings);
  const shapeSettings = useStudioStore((s) => s.shapeSettings);
  const selection = useStudioStore((s) => s.selection);
  const cropRect = useStudioStore((s) => s.cropRect);
  const zoom = useStudioStore((s) => s.zoom);
  const panX = useStudioStore((s) => s.panX);
  const panY = useStudioStore((s) => s.panY);
  const preferences = useStudioStore((s) => s.preferences);
  const renderVersion = useStudioStore((s) => s.renderVersion);
  const previewEffect = useStudioStore((s) => s.previewEffect);

  const containerRef = useRef<HTMLDivElement>(null);
  const docCanvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState>({
    mode: 'none',
    startDoc: { x: 0, y: 0 },
    startClient: { x: 0, y: 0 },
    startPan: { x: 0, y: 0 },
  });

  const [spacePressed, setSpacePressed] = useState(false);
  const [penPoints, setPenPoints] = useState<PathNode[]>([]);
  const [hoverDoc, setHoverDoc] = useState<Point2D | null>(null);
  const [snapLines, setSnapLines] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });
  const [editingTextLayerId, setEditingTextLayerId] = useState<string | null>(null);
  const [viewportSize, setViewportSize] = useState({ width: 960, height: 640 });
  const [dashOffset, setDashOffset] = useState(0);

  const rulerSize = preferences.showRulers ? 22 : 0;

  // Track viewport resize
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const obs = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setViewportSize({ width: r.width, height: r.height });
    });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Animate marching ants when selection exists
  useEffect(() => {
    if (!selection) return;
    const timer = window.setInterval(() => {
      setDashOffset((d) => (d + 1) % 16);
    }, 90);
    return () => window.clearInterval(timer);
  }, [selection]);

  // Spacebar pan handling & Enter to finish pen path
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        setSpacePressed(true);
      }
      if (e.key === 'Enter' && penPoints.length >= 2) {
        finishPenPath(false);
      }
      if (e.key === 'Escape') {
        if (penPoints.length > 0) setPenPoints([]);
        if (editingTextLayerId) setEditingTextLayerId(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') setSpacePressed(false);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  });

  // Coordinate conversions between container client space and document pixel space
  const getDocOriginInViewport = useCallback(() => {
    if (!doc) return { ox: 0, oy: 0 };
    const availW = viewportSize.width - rulerSize;
    const availH = viewportSize.height - rulerSize;
    const ox = rulerSize + (availW - doc.width * zoom) / 2 + panX;
    const oy = rulerSize + (availH - doc.height * zoom) / 2 + panY;
    return { ox, oy };
  }, [doc, viewportSize, rulerSize, zoom, panX, panY]);

  const clientToDoc = useCallback(
    (clientX: number, clientY: number): Point2D => {
      const el = containerRef.current;
      if (!el) return { x: 0, y: 0 };
      const rect = el.getBoundingClientRect();
      const { ox, oy } = getDocOriginInViewport();
      return {
        x: (clientX - rect.left - ox) / zoom,
        y: (clientY - rect.top - oy) / zoom,
      };
    },
    [getDocOriginInViewport, zoom]
  );

  // Re-composite document canvas
  const compositeDocument = useCallback(() => {
    const canvas = docCanvasRef.current;
    if (!canvas || !doc) return;
    renderDocumentToCanvas(canvas, doc, {
      drawCheckerboard: true,
      includeBackground: true,
      previewLayerId: previewEffect?.layerId ?? null,
      previewAdjustments: previewEffect?.adjustments ?? null,
    });
  }, [doc, previewEffect]);

  useEffect(() => {
    compositeDocument();
  }, [compositeDocument, renderVersion]);

  const finishPenPath = useCallback(
    (closed: boolean) => {
      if (penPoints.length < 2) {
        setPenPoints([]);
        return;
      }
      const xs = penPoints.map((p) => p.x);
      const ys = penPoints.map((p) => p.y);
      const minX = Math.min(...xs);
      const minY = Math.min(...ys);
      const maxX = Math.max(...xs);
      const maxY = Math.max(...ys);
      const w = Math.max(8, Math.round(maxX - minX));
      const h = Math.max(8, Math.round(maxY - minY));
      const localPts: PathNode[] = penPoints.map((p) => ({
        x: Math.round(p.x - minX),
        y: Math.round(p.y - minY),
      }));
      const vec = createVectorFromTool('path', shapeSettings, w, h, localPts);
      vec.closed = closed;
      if (!closed) vec.fillType = 'none';
      useStudioStore.getState().addVectorLayer(vec, Math.round(minX), Math.round(minY), w, h, 'Vector Path');
      setPenPoints([]);
    },
    [penPoints, shapeSettings]
  );

  // Draw crisp overlay (grid, guides, selection, transform handles, vector nodes, shape preview, crop, brush cursor)
  useEffect(() => {
    const overlay = overlayCanvasRef.current;
    if (!overlay || !doc) return;
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.floor(viewportSize.width));
    const h = Math.max(1, Math.floor(viewportSize.height));
    if (overlay.width !== Math.floor(w * dpr) || overlay.height !== Math.floor(h * dpr)) {
      overlay.width = Math.floor(w * dpr);
      overlay.height = Math.floor(h * dpr);
    }

    const ctx = overlay.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const { ox, oy } = getDocOriginInViewport();

    // Document-space overlays
    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(zoom, zoom);

    // 1. Grid
    if (preferences.showGrid && preferences.gridSize >= 4) {
      const step = preferences.gridSize;
      ctx.strokeStyle = 'rgba(113, 72, 201, 0.16)';
      ctx.lineWidth = 1 / zoom;
      ctx.beginPath();
      for (let gx = step; gx < doc.width; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, doc.height);
      }
      for (let gy = step; gy < doc.height; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(doc.width, gy);
      }
      ctx.stroke();
    }

    // 2. Guides
    if (preferences.showGuides) {
      ctx.strokeStyle = '#C026D3';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([5 / zoom, 4 / zoom]);
      for (const g of doc.guides) {
        ctx.beginPath();
        if (g.orientation === 'vertical') {
          ctx.moveTo(g.position, -2000);
          ctx.lineTo(g.position, doc.height + 2000);
        } else {
          ctx.moveTo(-2000, g.position);
          ctx.lineTo(doc.width + 2000, g.position);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // 3. Snap Lines
    if (snapLines.x !== null || snapLines.y !== null) {
      ctx.strokeStyle = '#DB2777';
      ctx.lineWidth = 1.2 / zoom;
      if (snapLines.x !== null) {
        ctx.beginPath();
        ctx.moveTo(snapLines.x, 0);
        ctx.lineTo(snapLines.x, doc.height);
        ctx.stroke();
      }
      if (snapLines.y !== null) {
        ctx.beginPath();
        ctx.moveTo(0, snapLines.y);
        ctx.lineTo(doc.width, snapLines.y);
        ctx.stroke();
      }
    }

    // 4. Selection marching ants
    if (selection) {
      ctx.save();
      ctx.beginPath();
      traceSelectionPath(ctx, selection);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6 / zoom;
      ctx.stroke();
      ctx.strokeStyle = '#7148C9';
      ctx.setLineDash([6 / zoom, 6 / zoom]);
      ctx.lineDashOffset = -dashOffset / zoom;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Active drag previews (Lasso / Shape)
    const drag = dragRef.current;
    if (drag.mode === 'select-lasso' && drag.lassoPoints && drag.lassoPoints.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(drag.lassoPoints[0].x, drag.lassoPoints[0].y);
      for (let i = 1; i < drag.lassoPoints.length; i++) {
        ctx.lineTo(drag.lassoPoints[i].x, drag.lassoPoints[i].y);
      }
      ctx.strokeStyle = '#7148C9';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.stroke();
      ctx.restore();
    }

    if (drag.mode === 'draw-shape' && drag.currentDoc) {
      const x1 = drag.startDoc.x;
      const y1 = drag.startDoc.y;
      const x2 = drag.currentDoc.x;
      const y2 = drag.currentDoc.y;
      const minX = Math.min(x1, x2);
      const minY = Math.min(y1, y2);
      const sw = Math.max(2, Math.abs(x2 - x1));
      const sh = Math.max(2, Math.abs(y2 - y1));
      const kind =
        activeTool === 'rect'
          ? 'rect'
          : activeTool === 'ellipse'
            ? 'ellipse'
            : activeTool === 'polygon'
              ? 'polygon'
              : 'line';
      const pts =
        kind === 'line'
          ? [
              { x: x1 - minX, y: y1 - minY },
              { x: x2 - minX, y: y2 - minY },
            ]
          : undefined;
      const previewVec = createVectorFromTool(kind, shapeSettings, sw, sh, pts);
      ctx.save();
      ctx.translate(minX, minY);
      ctx.globalAlpha = 0.85;
      renderVectorObject(ctx, previewVec, sw, sh);
      ctx.strokeStyle = '#7148C9';
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.strokeRect(0, 0, sw, sh);
      ctx.restore();
    }

    // 6. Pen Path in progress
    if (penPoints.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(penPoints[0].x, penPoints[0].y);
      for (let i = 1; i < penPoints.length; i++) {
        ctx.lineTo(penPoints[i].x, penPoints[i].y);
      }
      if (hoverDoc) ctx.lineTo(hoverDoc.x, hoverDoc.y);
      ctx.strokeStyle = '#7148C9';
      ctx.lineWidth = 2 / zoom;
      ctx.stroke();

      penPoints.forEach((pt, idx) => {
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, (idx === 0 ? 5.5 : 4.5) / zoom, 0, Math.PI * 2);
        ctx.fillStyle = idx === 0 ? '#DB2777' : '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = '#7148C9';
        ctx.lineWidth = 1.5 / zoom;
        ctx.stroke();
      });
      ctx.restore();
    }

    // 7. Transform Handles on Active Layer (Move tool)
    const activeLayer = doc.layers.find((l) => l.id === activeLayerId);
    if (
      activeLayer &&
      activeLayer.visible &&
      activeLayer.type !== 'group' &&
      activeLayer.type !== 'adjustment' &&
      activeTool === 'move'
    ) {
      const t = activeLayer.transform;
      const { width: lw, height: lh } = getEffectiveSize(t);
      const center = getTransformCenter(t);

      ctx.save();
      ctx.translate(center.x, center.y);
      ctx.rotate((t.rotation * Math.PI) / 180);
      ctx.strokeStyle = '#7148C9';
      ctx.lineWidth = 1.5 / zoom;
      ctx.strokeRect(-lw / 2, -lh / 2, lw, lh);
      // Stem to rotate handle
      ctx.beginPath();
      ctx.moveTo(0, -lh / 2);
      ctx.lineTo(0, -lh / 2 - 26 / zoom);
      ctx.stroke();
      ctx.restore();

      const handles = getTransformHandles(t, zoom);
      const hs = 7 / zoom;
      for (const hnd of handles) {
        ctx.save();
        if (hnd.id === 'rotate') {
          ctx.beginPath();
          ctx.arc(hnd.x, hnd.y, 5 / zoom, 0, Math.PI * 2);
          ctx.fillStyle = '#A78BFA';
          ctx.fill();
          ctx.strokeStyle = '#7148C9';
          ctx.lineWidth = 1.5 / zoom;
          ctx.stroke();
        } else {
          ctx.fillStyle = '#FFFFFF';
          ctx.strokeStyle = '#7148C9';
          ctx.lineWidth = 1.5 / zoom;
          ctx.fillRect(hnd.x - hs / 2, hnd.y - hs / 2, hs, hs);
          ctx.strokeRect(hnd.x - hs / 2, hnd.y - hs / 2, hs, hs);
        }
        ctx.restore();
      }
    }

    // 8. Vector Node Editing Handles (node-edit tool)
    if (activeLayer && activeLayer.type === 'vector' && activeTool === 'node-edit') {
      const pts = activeLayer.vector.points;
      if (pts && pts.length > 0) {
        const t = activeLayer.transform;
        ctx.save();
        ctx.translate(t.x, t.y);
        ctx.strokeStyle = '#A78BFA';
        ctx.lineWidth = 1.2 / zoom;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
        if (activeLayer.vector.closed !== false) ctx.closePath();
        ctx.stroke();

        pts.forEach((pt) => {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 5.5 / zoom, 0, Math.PI * 2);
          ctx.fillStyle = '#FFFFFF';
          ctx.fill();
          ctx.strokeStyle = '#7148C9';
          ctx.lineWidth = 2 / zoom;
          ctx.stroke();
        });
        ctx.restore();
      }
    }

    // 9. Crop Frame Overlay
    if (activeTool === 'crop' && cropRect) {
      ctx.save();
      ctx.fillStyle = 'rgba(41, 36, 58, 0.45)';
      // Top, bottom, left, right dimmed regions
      ctx.fillRect(0, 0, doc.width, cropRect.y);
      ctx.fillRect(0, cropRect.y + cropRect.height, doc.width, doc.height - (cropRect.y + cropRect.height));
      ctx.fillRect(0, cropRect.y, cropRect.x, cropRect.height);
      ctx.fillRect(cropRect.x + cropRect.width, cropRect.y, doc.width - (cropRect.x + cropRect.width), cropRect.height);

      // Rule of thirds lines
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 1 / zoom;
      for (let i = 1; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(cropRect.x + (cropRect.width * i) / 3, cropRect.y);
        ctx.lineTo(cropRect.x + (cropRect.width * i) / 3, cropRect.y + cropRect.height);
        ctx.moveTo(cropRect.x, cropRect.y + (cropRect.height * i) / 3);
        ctx.lineTo(cropRect.x + cropRect.width, cropRect.y + (cropRect.height * i) / 3);
        ctx.stroke();
      }

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2 / zoom;
      ctx.strokeRect(cropRect.x, cropRect.y, cropRect.width, cropRect.height);

      const cs = 10 / zoom;
      const corners = [
        [cropRect.x, cropRect.y],
        [cropRect.x + cropRect.width, cropRect.y],
        [cropRect.x, cropRect.y + cropRect.height],
        [cropRect.x + cropRect.width, cropRect.y + cropRect.height],
      ];
      ctx.fillStyle = '#7148C9';
      for (const [cx, cy] of corners) {
        ctx.fillRect(cx - cs / 2, cy - cs / 2, cs, cs);
        ctx.strokeRect(cx - cs / 2, cy - cs / 2, cs, cs);
      }
      ctx.restore();
    }

    // 10. Brush Cursor Ring
    if (hoverDoc && isDrawingTool(activeTool) && !spacePressed) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(hoverDoc.x, hoverDoc.y, Math.max(1, brushSettings.size / 2), 0, Math.PI * 2);
      ctx.strokeStyle = activeTool === 'eraser' ? '#DB2777' : '#7148C9';
      ctx.lineWidth = 1.2 / zoom;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore(); // End document space

    // 11. Screen-space Rulers
    if (preferences.showRulers) {
      // Top ruler bar
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, rulerSize);
      ctx.fillRect(0, 0, rulerSize, h);

      ctx.strokeStyle = '#E8E1F0';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, rulerSize - 0.5);
      ctx.lineTo(w, rulerSize - 0.5);
      ctx.moveTo(rulerSize - 0.5, 0);
      ctx.lineTo(rulerSize - 0.5, h);
      ctx.stroke();

      const step = zoom < 0.35 ? 200 : zoom < 0.7 ? 100 : zoom < 1.6 ? 50 : 25;
      ctx.fillStyle = '#81798F';
      ctx.font = '10px "JetBrains Mono", monospace';

      // Horizontal ticks
      const startX = Math.floor(-ox / zoom / step) * step;
      const endX = Math.ceil((w - ox) / zoom / step) * step;
      for (let gx = startX; gx <= endX; gx += step) {
        const sx = ox + gx * zoom;
        if (sx < rulerSize) continue;
        ctx.strokeStyle = '#C9BFE0';
        ctx.beginPath();
        ctx.moveTo(sx, rulerSize - 8);
        ctx.lineTo(sx, rulerSize);
        ctx.stroke();
        ctx.fillText(String(gx), sx + 3, 12);
      }

      // Vertical ticks
      const startY = Math.floor(-oy / zoom / step) * step;
      const endY = Math.ceil((h - oy) / zoom / step) * step;
      for (let gy = startY; gy <= endY; gy += step) {
        const sy = oy + gy * zoom;
        if (sy < rulerSize) continue;
        ctx.strokeStyle = '#C9BFE0';
        ctx.beginPath();
        ctx.moveTo(rulerSize - 8, sy);
        ctx.lineTo(rulerSize, sy);
        ctx.stroke();
        ctx.save();
        ctx.translate(11, sy + 12);
        ctx.rotate(-Math.PI / 2);
        ctx.fillText(String(gy), 0, 0);
        ctx.restore();
      }

      // Cursor tracking marker on rulers
      if (hoverDoc) {
        const cx = ox + hoverDoc.x * zoom;
        const cy = oy + hoverDoc.y * zoom;
        ctx.strokeStyle = '#7148C9';
        ctx.lineWidth = 1.5;
        if (cx >= rulerSize) {
          ctx.beginPath();
          ctx.moveTo(cx, 0);
          ctx.lineTo(cx, rulerSize);
          ctx.stroke();
        }
        if (cy >= rulerSize) {
          ctx.beginPath();
          ctx.moveTo(0, cy);
          ctx.lineTo(rulerSize, cy);
          ctx.stroke();
        }
      }

      // Corner box
      ctx.fillStyle = '#FAF8FF';
      ctx.fillRect(0, 0, rulerSize - 1, rulerSize - 1);
    }

    ctx.restore();
  }, [
    doc,
    activeLayerId,
    activeTool,
    selection,
    cropRect,
    zoom,
    panX,
    panY,
    preferences,
    viewportSize,
    getDocOriginInViewport,
    rulerSize,
    dashOffset,
    penPoints,
    hoverDoc,
    snapLines,
    brushSettings.size,
    shapeSettings,
    spacePressed,
    renderVersion,
  ]);

  const handleWheel = (e: React.WheelEvent) => {
    if (!doc) return;
    if (e.ctrlKey || e.metaKey) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      useStudioStore.getState().setZoom(Number((zoom * factor).toFixed(3)));
    } else {
      useStudioStore.getState().setPan(panX - e.deltaX, panY - e.deltaY);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!doc) return;
    if (editingTextLayerId) setEditingTextLayerId(null);

    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const localClientX = e.clientX - rect.left;
    const localClientY = e.clientY - rect.top;
    const docPt = clientToDoc(e.clientX, e.clientY);

    // Drag from rulers to create guides
    if (preferences.showRulers && (localClientY < rulerSize || localClientX < rulerSize)) {
      if (localClientY < rulerSize && localClientX >= rulerSize) {
        dragRef.current = {
          mode: 'ruler-guide',
          startDoc: docPt,
          startClient: { x: e.clientX, y: e.clientY },
          startPan: { x: panX, y: panY },
          guideOrientation: 'horizontal',
        };
        e.currentTarget.setPointerCapture(e.pointerId);
        return;
      }
