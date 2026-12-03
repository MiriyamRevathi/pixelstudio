import { createCanvasGradient, hexToRgbaString } from '../colors/colorUtils';
import {
  adjustmentsToCssFilter,
  hasActiveAdjustments,
  processPixels,
} from '../image-processing/filters';
import { getEffectiveOpacity, isLayerEffectivelyVisible } from '../layers/layerUtils';
import { getEffectiveSize } from '../transforms/transformUtils';
import { renderTextObject } from '../typography/textUtils';
import { renderVectorObject } from '../vectors/vectorUtils';
import type { ImageAdjustments, Layer, StudioDocument } from '../types/document';
import { canvasBuffers } from './bufferStore';

export interface RenderOptions {
  drawCheckerboard?: boolean;
  includeBackground?: boolean;
  backgroundColorOverride?: string;
  previewLayerId?: string | null;
  previewAdjustments?: ImageAdjustments | null;
}

function drawCheckerboard(ctx: CanvasRenderingContext2D, w: number, h: number, cell = 16): void {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ECE7F5';
  for (let y = 0; y < h; y += cell) {
    for (let x = 0; x < w; x += cell) {
      if (((x / cell) + (y / cell)) % 2 === 1) {
        ctx.fillRect(x, y, Math.min(cell, w - x), Math.min(cell, h - y));
      }
    }
  }
}

function needsPixelPass(adj?: ImageAdjustments): boolean {
  if (!adj) return false;
  return adj.sharpen > 0 || adj.noise > 0 || adj.pixelate > 1 || adj.vignette > 0;
}

function applyLayerTransform(ctx: CanvasRenderingContext2D, layer: Layer): { width: number; height: number } {
  const t = layer.transform;
  const { width, height } = getEffectiveSize(t);
  const cx = t.x + width / 2;
  const cy = t.y + height / 2;

  ctx.translate(cx, cy);
  if (t.rotation !== 0) {
    ctx.rotate((t.rotation * Math.PI) / 180);
  }
  if (t.flipX || t.flipY) {
    ctx.scale(t.flipX ? -1 : 1, t.flipY ? -1 : 1);
  }
  ctx.translate(-width / 2, -height / 2);
  return { width, height };
}

function renderSingleLayerContent(
  ctx: CanvasRenderingContext2D,
  layer: Layer,
  width: number,
  height: number,
  effectiveAdjustments?: ImageAdjustments
): void {
  if (layer.type === 'raster' || layer.type === 'image') {
    const buffer = canvasBuffers.getBuffer(layer.bitmapId);
    if (!buffer) return;

    if (effectiveAdjustments && hasActiveAdjustments(effectiveAdjustments)) {
      if (needsPixelPass(effectiveAdjustments)) {
        const tmp = document.createElement('canvas');
        tmp.width = buffer.width;
        tmp.height = buffer.height;
        const tctx = tmp.getContext('2d');
        if (tctx) {
          tctx.drawImage(buffer, 0, 0);
          const imgData = tctx.getImageData(0, 0, tmp.width, tmp.height);
          const processed = processPixels(imgData.data, tmp.width, tmp.height, effectiveAdjustments);
          tctx.putImageData(new ImageData(new Uint8ClampedArray(processed), tmp.width, tmp.height), 0, 0);
          ctx.drawImage(tmp, 0, 0, width, height);
          return;
        }
      } else {
        ctx.filter = adjustmentsToCssFilter(effectiveAdjustments);
      }
    }
    ctx.drawImage(buffer, 0, 0, width, height);
    ctx.filter = 'none';
  } else if (layer.type === 'vector') {
    if (effectiveAdjustments && hasActiveAdjustments(effectiveAdjustments)) {
      ctx.filter = adjustmentsToCssFilter(effectiveAdjustments);
    }
    renderVectorObject(ctx, layer.vector, width, height);
    ctx.filter = 'none';
  } else if (layer.type === 'text') {
    if (effectiveAdjustments && hasActiveAdjustments(effectiveAdjustments)) {
      ctx.filter = adjustmentsToCssFilter(effectiveAdjustments);
    }
    renderTextObject(ctx, layer.text, width);
    ctx.filter = 'none';
  }
}

function applyAdjustmentLayerToComposite(
  targetCtx: CanvasRenderingContext2D,
  width: number,
  height: number,
  adjustments: ImageAdjustments,
  opacity: number
): void {
  if (!hasActiveAdjustments(adjustments)) return;

  const snap = document.createElement('canvas');
  snap.width = width;
  snap.height = height;
  const sctx = snap.getContext('2d');
  if (!sctx) return;

  if (needsPixelPass(adjustments)) {
    sctx.drawImage(targetCtx.canvas, 0, 0);
    const imgData = sctx.getImageData(0, 0, width, height);
    const processed = processPixels(imgData.data, width, height, adjustments);
    sctx.putImageData(new ImageData(new Uint8ClampedArray(processed), width, height), 0, 0);
  } else {
    sctx.filter = adjustmentsToCssFilter(adjustments);
    sctx.drawImage(targetCtx.canvas, 0, 0);
    sctx.filter = 'none';
  }

  targetCtx.save();
  targetCtx.globalAlpha = opacity;
  targetCtx.globalCompositeOperation = 'source-over';
  targetCtx.drawImage(snap, 0, 0);
