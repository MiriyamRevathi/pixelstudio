import { processPixels } from './filters';
import type { ImageAdjustments } from '../types/document';

export interface FilterWorkerRequest {
  requestId: number;
  buffer: ArrayBuffer;
  width: number;
  height: number;
  adjustments: ImageAdjustments;
}

export interface FilterWorkerResponse {
  requestId: number;
  buffer: ArrayBuffer;
  width: number;
  height: number;
}

self.onmessage = (event: MessageEvent<FilterWorkerRequest>) => {
  const { requestId, buffer, width, height, adjustments } = event.data;
  const pixels = new Uint8ClampedArray(buffer);
  const processed = processPixels(pixels, width, height, adjustments);
  const outBuffer = processed.buffer as ArrayBuffer;
  const response: FilterWorkerResponse = {
    requestId,
    buffer: outBuffer,
    width,
    height,
  };
  (self as unknown as Worker).postMessage(response, [outBuffer]);
};
