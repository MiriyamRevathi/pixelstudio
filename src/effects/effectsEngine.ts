import { hasActiveAdjustments, processPixels } from '../image-processing/filters';
import type { FilterWorkerRequest, FilterWorkerResponse } from '../image-processing/worker';
import type { ImageAdjustments } from '../types/document';

class FilterWorkerPool {
  private worker: Worker | null = null;
  private reqId = 0;
  private pending = new Map<number, (pixels: Uint8ClampedArray) => void>();

  private ensureWorker(): Worker | null {
    if (typeof Worker === 'undefined') return null;
    if (!this.worker) {
      try {
        this.worker = new Worker(new URL('../image-processing/worker.ts', import.meta.url), {
          type: 'module',
        });
        this.worker.onmessage = (event: MessageEvent<FilterWorkerResponse>) => {
          const { requestId, buffer } = event.data;
          const resolve = this.pending.get(requestId);
          if (resolve) {
            this.pending.delete(requestId);
            resolve(new Uint8ClampedArray(buffer));
          }
        };
        this.worker.onerror = () => {
          this.worker?.terminate();
          this.worker = null;
        };
      } catch {
        return null;
      }
    }
    return this.worker;
  }

  public async processImageData(
    imageData: ImageData,
    adjustments: ImageAdjustments
  ): Promise<ImageData> {
    if (!hasActiveAdjustments(adjustments)) {
      return new ImageData(new Uint8ClampedArray(imageData.data), imageData.width, imageData.height);
    }

    const worker = this.ensureWorker();
    if (!worker) {
      const processed = processPixels(imageData.data, imageData.width, imageData.height, adjustments);
      return new ImageData(new Uint8ClampedArray(processed), imageData.width, imageData.height);
    }

    const requestId = ++this.reqId;
    const copy = new Uint8ClampedArray(imageData.data);
    const buffer = copy.buffer as ArrayBuffer;

    const resultPixels = await new Promise<Uint8ClampedArray>((resolve) => {
      this.pending.set(requestId, resolve);
      const req: FilterWorkerRequest = {
        requestId,
        buffer,
        width: imageData.width,
        height: imageData.height,
        adjustments,
      };
      worker.postMessage(req, [buffer]);
    });

    return new ImageData(new Uint8ClampedArray(resultPixels), imageData.width, imageData.height);
  }
}

export const filterWorkerPool = new FilterWorkerPool();

export async function applyEffectsToCanvas(
  sourceCanvas: HTMLCanvasElement,
  adjustments: ImageAdjustments
): Promise<HTMLCanvasElement> {
  const out = document.createElement('canvas');
  out.width = sourceCanvas.width;
  out.height = sourceCanvas.height;
  const ctx = out.getContext('2d');
  if (!ctx) return out;

  const srcCtx = sourceCanvas.getContext('2d');
  if (!srcCtx) return out;

  const imgData = srcCtx.getImageData(0, 0, sourceCanvas.width, sourceCanvas.height);
  const processed = await filterWorkerPool.processImageData(imgData, adjustments);
  ctx.putImageData(processed, 0, 0);
  return out;
}
