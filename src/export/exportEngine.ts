import { canvasBuffers } from '../canvas/bufferStore';
import { renderDocumentToCanvas } from '../canvas/renderer';
import { serializeProjectDocument } from '../documents/persistence';
import type { StudioDocument } from '../types/document';
import { exportDocumentToSvg } from '../vectors/vectorUtils';

export type ExportFormat = 'png' | 'jpeg' | 'webp' | 'svg' | 'pxstudio';

export interface ExportOptions {
  format: ExportFormat;
  filename: string;
  width: number;
  height: number;
  quality: number; // 0.1..1 for jpeg/webp
  transparentBackground: boolean;
  backgroundColor: string;
}

export function collectDocumentBitmaps(doc: StudioDocument): Record<string, string> {
  const ids: string[] = [];
  for (const layer of doc.layers) {
    if (layer.type === 'raster' || layer.type === 'image') {
      ids.push(layer.bitmapId);
    }
  }
  return canvasBuffers.collectDataUrls(ids);
}

export async function generateExportBlob(
  doc: StudioDocument,
  options: ExportOptions
): Promise<{ blob: Blob; mimeType: string; extension: string }> {
  if (options.format === 'pxstudio') {
    const bitmaps = collectDocumentBitmaps(doc);
    const payload = serializeProjectDocument(doc, bitmaps);
    const json = JSON.stringify(payload, null, 2);
    return {
      blob: new Blob([json], { type: 'application/json' }),
      mimeType: 'application/json',
      extension: 'pxstudio.json',
    };
  }

  if (options.format === 'svg') {
    const bitmaps = collectDocumentBitmaps(doc);
    const svg = exportDocumentToSvg(doc, bitmaps, !options.transparentBackground);
    return {
      blob: new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      mimeType: 'image/svg+xml',
      extension: 'svg',
    };
  }

  // Render full resolution document first
  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = doc.width;
  fullCanvas.height = doc.height;

  const isJpeg = options.format === 'jpeg';
  const transparent = !isJpeg && options.transparentBackground;

  renderDocumentToCanvas(fullCanvas, doc, {
    drawCheckerboard: false,
    includeBackground: !transparent,
    backgroundColorOverride:
      isJpeg && doc.background.type === 'transparent' ? options.backgroundColor : undefined,
  });

  // Scale to requested output dimensions if different
  const outWidth = Math.max(1, Math.round(options.width));
  const outHeight = Math.max(1, Math.round(options.height));
  let targetCanvas = fullCanvas;
  if (outWidth !== doc.width || outHeight !== doc.height) {
    targetCanvas = document.createElement('canvas');
    targetCanvas.width = outWidth;
    targetCanvas.height = outHeight;
    const tctx = targetCanvas.getContext('2d');
    if (tctx) {
      tctx.imageSmoothingEnabled = true;
      tctx.imageSmoothingQuality = 'high';
      tctx.drawImage(fullCanvas, 0, 0, outWidth, outHeight);
    }
  }

  const mimeMap: Record<'png' | 'jpeg' | 'webp', string> = {
    png: 'image/png',
    jpeg: 'image/jpeg',
    webp: 'image/webp',
  };
  const mimeType = mimeMap[options.format];

  const blob = await new Promise<Blob>((resolve, reject) => {
    targetCanvas.toBlob(
      (b) => {
        if (b) resolve(b);
        else reject(new Error(`Failed to encode ${options.format.toUpperCase()} export.`));
      },
      mimeType,
      isJpeg || options.format === 'webp' ? options.quality : undefined
    );
  });

  return {
    blob,
    mimeType,
    extension: options.format === 'jpeg' ? 'jpg' : options.format,
  };
}

export function triggerBlobDownload(blob: Blob, filename: string, extension: string): void {
  const safeBase = (filename.trim() || 'pixelstudio-export').replace(/[^a-zA-Z0-9-_ ]/g, '_');
  const fullName = safeBase.endsWith(`.${extension}`) ? safeBase : `${safeBase}.${extension}`;
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fullName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
