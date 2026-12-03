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
