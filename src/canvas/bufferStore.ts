class CanvasBufferStore {
  private buffers = new Map<string, HTMLCanvasElement>();
  private cacheUrls = new Map<string, string>();

  public ensureBuffer(bitmapId: string, width: number, height: number): HTMLCanvasElement {
    let canvas = this.buffers.get(bitmapId);
    if (!canvas) {
      canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(width));
      canvas.height = Math.max(1, Math.round(height));
      this.buffers.set(bitmapId, canvas);
    }
    return canvas;
  }

  public getBuffer(bitmapId: string): HTMLCanvasElement | undefined {
    return this.buffers.get(bitmapId);
  }

  public setBuffer(bitmapId: string, canvas: HTMLCanvasElement): void {
    this.buffers.set(bitmapId, canvas);
    this.cacheUrls.delete(bitmapId);
  }

  public invalidateCache(bitmapId: string): void {
    this.cacheUrls.delete(bitmapId);
  }

  public deleteBuffer(bitmapId: string): void {
    this.buffers.delete(bitmapId);
    this.cacheUrls.delete(bitmapId);
  }

  public cloneBuffer(sourceId: string, targetId: string): HTMLCanvasElement | null {
    const src = this.buffers.get(sourceId);
    if (!src) return null;
    const copy = document.createElement('canvas');
    copy.width = src.width;
    copy.height = src.height;
    const ctx = copy.getContext('2d');
    if (ctx) {
      ctx.drawImage(src, 0, 0);
    }
    this.buffers.set(targetId, copy);
    this.cacheUrls.delete(targetId);
    return copy;
  }

  public toDataUrl(bitmapId: string): string | null {
    const cached = this.cacheUrls.get(bitmapId);
    if (cached) return cached;
    const canvas = this.buffers.get(bitmapId);
    if (!canvas) return null;
    const url = canvas.toDataURL('image/png');
    this.cacheUrls.set(bitmapId, url);
    return url;
  }

  public loadFromDataUrl(
    bitmapId: string,
    dataUrl: string,
    fallbackWidth?: number,
    fallbackHeight?: number
  ): Promise<HTMLCanvasElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || fallbackWidth || 1;
        canvas.height = img.naturalHeight || fallbackHeight || 1;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
        }
        this.buffers.set(bitmapId, canvas);
        this.cacheUrls.set(bitmapId, dataUrl);
        resolve(canvas);
      };
      img.onerror = (err) => reject(err);
      img.src = dataUrl;
    });
  }

  public resizeBuffer(bitmapId: string, newWidth: number, newHeight: number): void {
    const src = this.buffers.get(bitmapId);
    if (!src) return;
    const next = document.createElement('canvas');
    next.width = Math.max(1, Math.round(newWidth));
    next.height = Math.max(1, Math.round(newHeight));
    const ctx = next.getContext('2d');
    if (ctx) {
      ctx.drawImage(src, 0, 0, next.width, next.height);
    }
    this.buffers.set(bitmapId, next);
    this.cacheUrls.delete(bitmapId);
  }

  public cropBuffer(
    bitmapId: string,
    cropX: number,
    cropY: number,
    cropW: number,
    cropH: number
  ): void {
    const src = this.buffers.get(bitmapId);
    if (!src) return;
    const next = document.createElement('canvas');
    next.width = Math.max(1, Math.round(cropW));
    next.height = Math.max(1, Math.round(cropH));
    const ctx = next.getContext('2d');
    if (ctx) {
      ctx.drawImage(src, -cropX, -cropY);
    }
    this.buffers.set(bitmapId, next);
    this.cacheUrls.delete(bitmapId);
  }

  public collectDataUrls(bitmapIds: string[]): Record<string, string> {
    const out: Record<string, string> = {};
    for (const id of bitmapIds) {
      const url = this.toDataUrl(id);
      if (url) out[id] = url;
    }
    return out;
  }

  public clearAll(): void {
    this.buffers.clear();
    this.cacheUrls.clear();
  }
}

export const canvasBuffers = new CanvasBufferStore();
