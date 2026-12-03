import { createCanvasGradient, hexToRgbaString } from '../colors/colorUtils';
import { createVectorLayer, createTextLayer } from '../layers/layerUtils';
import type {
  GradientConfig,
  Layer,
  PathNode,
  ShapeToolSettings,
  StudioDocument,
  TextLayer,
  VectorLayer,
  VectorObject,
} from '../types/document';

export function buildPolygonPoints(
  width: number,
  height: number,
  sides: number,
  starInnerRatio?: number
): PathNode[] {
  const n = Math.max(3, Math.min(24, Math.round(sides)));
  const cx = width / 2;
  const cy = height / 2;
  const rx = width / 2;
  const ry = height / 2;
  const pts: PathNode[] = [];

  if (starInnerRatio && starInnerRatio > 0 && starInnerRatio < 1) {
    const total = n * 2;
    for (let i = 0; i < total; i++) {
      const angle = (i * Math.PI) / n - Math.PI / 2;
      const mult = i % 2 === 0 ? 1 : starInnerRatio;
      pts.push({
        x: cx + Math.cos(angle) * rx * mult,
        y: cy + Math.sin(angle) * ry * mult,
      });
    }
    return pts;
  }

  for (let i = 0; i < n; i++) {
    const angle = (i * Math.PI * 2) / n - Math.PI / 2;
    pts.push({
      x: cx + Math.cos(angle) * rx,
      y: cy + Math.sin(angle) * ry,
    });
  }
  return pts;
}

export function createVectorFromTool(
  kind: VectorObject['kind'],
  settings: ShapeToolSettings,
  width: number,
  height: number,
  points?: PathNode[]
): VectorObject {
  const base: VectorObject = {
    kind,
    fillType: kind === 'line' ? 'none' : settings.fillType,
    fillColor: settings.fillColor,
    fillOpacity: 1,
    fillGradient:
      settings.fillType === 'gradient' ? structuredClone(settings.fillGradient) : undefined,
    strokeEnabled: kind === 'line' ? true : settings.strokeEnabled,
    strokeColor: settings.strokeColor,
    strokeWidth: Math.max(1, settings.strokeWidth),
    strokeOpacity: 1,
    strokeCap: 'round',
    strokeJoin: 'round',
    cornerRadius: settings.cornerRadius,
    sides: settings.polygonSides,
    closed: kind !== 'line',
  };

  if (kind === 'line') {
    base.points = points ?? [
      { x: 0, y: 0 },
      { x: width, y: height },
    ];
    base.closed = false;
  } else if (kind === 'path') {
    base.points = points ?? [
      { x: 0, y: height },
      { x: width * 0.5, y: 0 },
      { x: width, y: height },
    ];
    base.closed = true;
  } else if (kind === 'polygon') {
    base.points = buildPolygonPoints(width, height, settings.polygonSides);
    base.closed = true;
  }

  return base;
}

export function traceVectorShape(
  ctx: CanvasRenderingContext2D,
  vector: VectorObject,
  width: number,
  height: number
): void {
  ctx.beginPath();
  if (vector.kind === 'rect') {
    const r = Math.min(vector.cornerRadius ?? 0, width / 2, height / 2);
    if (r > 0) {
      ctx.moveTo(r, 0);
      ctx.lineTo(width - r, 0);
      ctx.quadraticCurveTo(width, 0, width, r);
      ctx.lineTo(width, height - r);
      ctx.quadraticCurveTo(width, height, width - r, height);
      ctx.lineTo(r, height);
      ctx.quadraticCurveTo(0, height, 0, height - r);
      ctx.lineTo(0, r);
      ctx.quadraticCurveTo(0, 0, r, 0);
      ctx.closePath();
    } else {
      ctx.rect(0, 0, width, height);
    }
  } else if (vector.kind === 'ellipse') {
    ctx.ellipse(width / 2, height / 2, Math.max(0.5, width / 2), Math.max(0.5, height / 2), 0, 0, Math.PI * 2);
  } else if (vector.kind === 'line') {
    const pts = vector.points && vector.points.length >= 2 ? vector.points : [{ x: 0, y: 0 }, { x: width, y: height }];
    ctx.moveTo(pts[0].x, pts[0].y);
    ctx.lineTo(pts[1].x, pts[1].y);
  } else if (vector.kind === 'polygon' || vector.kind === 'path') {
    const pts =
      vector.points && vector.points.length >= 2
        ? vector.points
        : buildPolygonPoints(width, height, vector.sides ?? 6, vector.starInnerRatio);
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      if (
        prev.cp2x !== undefined &&
        prev.cp2y !== undefined &&
        cur.cp1x !== undefined &&
        cur.cp1y !== undefined
      ) {
        ctx.bezierCurveTo(prev.cp2x, prev.cp2y, cur.cp1x, cur.cp1y, cur.x, cur.y);
      } else {
        ctx.lineTo(cur.x, cur.y);
      }
    }
    if (vector.closed !== false) {
      ctx.closePath();
    }
  }
}

export function renderVectorObject(
  ctx: CanvasRenderingContext2D,
  vector: VectorObject,
  width: number,
  height: number
): void {
  traceVectorShape(ctx, vector, width, height);

  if (vector.fillType !== 'none' && vector.kind !== 'line') {
    ctx.save();
    ctx.globalAlpha *= vector.fillOpacity;
    if (vector.fillType === 'gradient' && vector.fillGradient) {
      ctx.fillStyle = createCanvasGradient(ctx, vector.fillGradient, 0, 0, width, height);
    } else {
      ctx.fillStyle = vector.fillColor;
    }
    ctx.fill();
    ctx.restore();
  }

  if (vector.strokeEnabled && vector.strokeWidth > 0) {
    ctx.save();
    ctx.globalAlpha *= vector.strokeOpacity;
    ctx.strokeStyle = vector.strokeColor;
    ctx.lineWidth = vector.strokeWidth;
    ctx.lineCap = vector.strokeCap;
    ctx.lineJoin = vector.strokeJoin;
    if (vector.strokeDash && vector.strokeDash.length > 0) {
      ctx.setLineDash(vector.strokeDash);
    }
    ctx.stroke();
    ctx.restore();
  }
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function gradientToSvgDef(id: string, grad: GradientConfig): string {
  const stops = [...grad.stops]
    .sort((a, b) => a.offset - b.offset)
    .map(
      (s) =>
        `<stop offset="${Math.round(s.offset * 100)}%" stop-color="${s.color}" stop-opacity="${s.opacity ?? 1}" />`
    )
    .join('');

  if (grad.type === 'radial') {
    return `<radialGradient id="${id}" cx="50%" cy="50%" r="70%">${stops}</radialGradient>`;
  }
  const rad = ((grad.angle - 90) * Math.PI) / 180;
  const x1 = (50 - Math.cos(rad) * 50).toFixed(1);
  const y1 = (50 - Math.sin(rad) * 50).toFixed(1);
  const x2 = (50 + Math.cos(rad) * 50).toFixed(1);
  const y2 = (50 + Math.sin(rad) * 50).toFixed(1);
  return `<linearGradient id="${id}" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">${stops}</linearGradient>`;
}

export function exportDocumentToSvg(
  doc: StudioDocument,
  bitmapDataUrls: Record<string, string>,
  includeBackground = true
): string {
  const defs: string[] = [];
  const body: string[] = [];

  if (includeBackground && doc.background.type !== 'transparent') {
    if (doc.background.type === 'gradient' && doc.background.gradient) {
      defs.push(gradientToSvgDef('bg_grad', doc.background.gradient));
      body.push(`<rect width="${doc.width}" height="${doc.height}" fill="url(#bg_grad)" />`);
    } else {
      body.push(`<rect width="${doc.width}" height="${doc.height}" fill="${doc.background.color}" />`);
    }
  }

  for (const layer of doc.layers) {
    if (!layer.visible || layer.type === 'group' || layer.type === 'adjustment') continue;
    const t = layer.transform;
    const w = Math.max(1, t.width * t.scaleX);
    const h = Math.max(1, t.height * t.scaleY);
    const cx = t.x + w / 2;
    const cy = t.y + h / 2;

    const transforms: string[] = [];
    if (t.rotation !== 0) transforms.push(`rotate(${t.rotation} ${cx} ${cy})`);
    transforms.push(`translate(${t.x} ${t.y})`);
    if (t.flipX || t.flipY) {
      transforms.push(
        `translate(${t.flipX ? w : 0} ${t.flipY ? h : 0}) scale(${t.flipX ? -1 : 1} ${t.flipY ? -1 : 1})`
      );
    }

    const groupAttr = `opacity="${layer.opacity.toFixed(3)}" transform="${transforms.join(' ')}"`;

    if (layer.type === 'vector') {
      const v = layer.vector;
      let fillAttr = 'none';
      if (v.fillType === 'solid') {
        fillAttr = hexToRgbaString(v.fillColor, v.fillOpacity);
      } else if (v.fillType === 'gradient' && v.fillGradient) {
        const gid = `grad_${layer.id}`;
        defs.push(gradientToSvgDef(gid, v.fillGradient));
        fillAttr = `url(#${gid})`;
      }
      const strokeAttr =
        v.strokeEnabled && v.strokeWidth > 0
          ? `stroke="${v.strokeColor}" stroke-width="${v.strokeWidth}" stroke-opacity="${v.strokeOpacity}" stroke-linecap="${v.strokeCap}" stroke-linejoin="${v.strokeJoin}"`
          : 'stroke="none"';

      let shapeEl = '';
      if (v.kind === 'rect') {
        const rx = v.cornerRadius ? ` rx="${v.cornerRadius}" ry="${v.cornerRadius}"` : '';
        shapeEl = `<rect width="${w}" height="${h}"${rx} fill="${fillAttr}" ${strokeAttr} />`;
      } else if (v.kind === 'ellipse') {
        shapeEl = `<ellipse cx="${w / 2}" cy="${h / 2}" rx="${w / 2}" ry="${h / 2}" fill="${fillAttr}" ${strokeAttr} />`;
      } else if (v.kind === 'line') {
        const pts = v.points ?? [{ x: 0, y: 0 }, { x: w, y: h }];
        shapeEl = `<line x1="${pts[0].x}" y1="${pts[0].y}" x2="${pts[1].x}" y2="${pts[1].y}" ${strokeAttr} />`;
      } else {
        const pts =
          v.points && v.points.length >= 2
            ? v.points
            : buildPolygonPoints(w, h, v.sides ?? 6, v.starInnerRatio);
        const dParts = [`M ${pts[0].x} ${pts[0].y}`];
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i - 1];
          const cur = pts[i];
          if (
            prev.cp2x !== undefined &&
            prev.cp2y !== undefined &&
            cur.cp1x !== undefined &&
            cur.cp1y !== undefined
          ) {
            dParts.push(`C ${prev.cp2x} ${prev.cp2y}, ${cur.cp1x} ${cur.cp1y}, ${cur.x} ${cur.y}`);
          } else {
            dParts.push(`L ${cur.x} ${cur.y}`);
          }
        }
        if (v.closed !== false) dParts.push('Z');
        shapeEl = `<path d="${dParts.join(' ')}" fill="${fillAttr}" ${strokeAttr} />`;
      }
      body.push(`<g id="${escapeXml(layer.id)}" ${groupAttr}>${shapeEl}</g>`);
    } else if (layer.type === 'text') {
      const tx = layer.text;
      const lines = tx.content.split('\n');
      const anchor = tx.align === 'center' ? 'middle' : tx.align === 'right' ? 'end' : 'start';
      const xPos = tx.align === 'center' ? w / 2 : tx.align === 'right' ? w : 0;
      const stroke = tx.outlineEnabled
        ? `stroke="${tx.outlineColor}" stroke-width="${tx.outlineWidth}" paint-order="stroke"`
        : '';
      const tspans = lines
        .map(
          (line, idx) =>
            `<tspan x="${xPos}" dy="${idx === 0 ? tx.fontSize : tx.fontSize * tx.lineHeight}">${escapeXml(line)}</tspan>`
        )
        .join('');
      body.push(
        `<g id="${escapeXml(layer.id)}" ${groupAttr}><text font-family="${escapeXml(tx.fontFamily)}" font-size="${tx.fontSize}" font-weight="${tx.fontWeight}" font-style="${tx.fontStyle}" letter-spacing="${tx.letterSpacing}" text-anchor="${anchor}" fill="${tx.color}" ${stroke}>${tspans}</text></g>`
      );
    } else if (layer.type === 'raster' || layer.type === 'image') {
      const href =
        bitmapDataUrls[layer.bitmapId] ??
        (layer.type === 'image' ? layer.sourceDataUrl : layer.dataUrl);
      if (href) {
        body.push(
          `<g id="${escapeXml(layer.id)}" ${groupAttr}><image href="${href}" width="${w}" height="${h}" preserveAspectRatio="none" /></g>`
        );
      }
    }
  }

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${doc.width}" height="${doc.height}" viewBox="0 0 ${doc.width} ${doc.height}">
  <defs>${defs.join('\n  ')}</defs>
  ${body.join('\n  ')}
</svg>`;
}

export function parseSvgToLayers(svgString: string, docWidth: number, docHeight: number): Layer[] {
  if (typeof DOMParser === 'undefined') return [];
  const parser = new DOMParser();
  const parsed = parser.parseFromString(svgString, 'image/svg+xml');
  const svgEl = parsed.querySelector('svg');
  if (!svgEl) return [];

  const layers: Layer[] = [];
  const viewBox = svgEl.getAttribute('viewBox')?.split(/[\s,]+/).map(Number);
  const svgW = viewBox && viewBox.length === 4 ? viewBox[2] : Number(svgEl.getAttribute('width')) || docWidth;
  const svgH = viewBox && viewBox.length === 4 ? viewBox[3] : Number(svgEl.getAttribute('height')) || docHeight;
  const scale = Math.min(1, (docWidth * 0.8) / Math.max(1, svgW), (docHeight * 0.8) / Math.max(1, svgH));
  const offsetX = Math.round((docWidth - svgW * scale) / 2);
  const offsetY = Math.round((docHeight - svgH * scale) / 2);

  const elements = svgEl.querySelectorAll('rect, circle, ellipse, line, polygon, polyline, text');
  elements.forEach((el, index) => {
    const tag = el.tagName.toLowerCase();
    const fillRaw = el.getAttribute('fill') || '#7148C9';
    const strokeRaw = el.getAttribute('stroke') || 'none';
    const strokeWidth = Number(el.getAttribute('stroke-width')) || 2;
    const fillType: VectorObject['fillType'] =
      fillRaw === 'none' || fillRaw === 'transparent' ? 'none' : 'solid';
    const fillColor = fillRaw.startsWith('#') ? fillRaw : '#7148C9';
    const strokeEnabled = strokeRaw !== 'none' && strokeRaw !== '';
    const strokeColor = strokeRaw.startsWith('#') ? strokeRaw : '#29243A';

    if (tag === 'rect') {
      const x = (Number(el.getAttribute('x')) || 0) * scale + offsetX;
      const y = (Number(el.getAttribute('y')) || 0) * scale + offsetY;
      const w = (Number(el.getAttribute('width')) || 100) * scale;
      const h = (Number(el.getAttribute('height')) || 100) * scale;
      const rx = (Number(el.getAttribute('rx')) || 0) * scale;
      const vl: VectorLayer = createVectorLayer(
        {
          kind: 'rect',
          fillType,
          fillColor,
          fillOpacity: 1,
          strokeEnabled,
          strokeColor,
          strokeWidth,
          strokeOpacity: 1,
          strokeCap: 'round',
          strokeJoin: 'round',
          cornerRadius: rx,
          closed: true,
        },
        Math.round(x),
        Math.round(y),
        Math.round(w),
        Math.round(h),
        `SVG Rect ${index + 1}`
      );
      layers.push(vl);
    } else if (tag === 'circle' || tag === 'ellipse') {
      const cx = Number(el.getAttribute('cx')) || 0;
      const cy = Number(el.getAttribute('cy')) || 0;
      const rx = Number(el.getAttribute(tag === 'circle' ? 'r' : 'rx')) || 40;
      const ry = Number(el.getAttribute(tag === 'circle' ? 'r' : 'ry')) || 40;
      const vl = createVectorLayer(
        {
          kind: 'ellipse',
          fillType,
          fillColor,
          fillOpacity: 1,
          strokeEnabled,
          strokeColor,
          strokeWidth,
          strokeOpacity: 1,
          strokeCap: 'round',
          strokeJoin: 'round',
          closed: true,
        },
        Math.round((cx - rx) * scale + offsetX),
        Math.round((cy - ry) * scale + offsetY),
        Math.round(rx * 2 * scale),
        Math.round(ry * 2 * scale),
        `SVG Ellipse ${index + 1}`
      );
      layers.push(vl);
    } else if (tag === 'line') {
      const x1 = (Number(el.getAttribute('x1')) || 0) * scale + offsetX;
      const y1 = (Number(el.getAttribute('y1')) || 0) * scale + offsetY;
      const x2 = (Number(el.getAttribute('x2')) || 100) * scale + offsetX;
      const y2 = (Number(el.getAttribute('y2')) || 100) * scale + offsetY;
      const minX = Math.min(x1, x2);
      const minY = Math.min(y1, y2);
      const w = Math.max(4, Math.abs(x2 - x1));
      const h = Math.max(4, Math.abs(y2 - y1));
      const vl = createVectorLayer(
        {
          kind: 'line',
          fillType: 'none',
          fillColor: '#7148C9',
          fillOpacity: 1,
          strokeEnabled: true,
          strokeColor: strokeEnabled ? strokeColor : '#29243A',
          strokeWidth,
          strokeOpacity: 1,
          strokeCap: 'round',
          strokeJoin: 'round',
          points: [
            { x: x1 - minX, y: y1 - minY },
            { x: x2 - minX, y: y2 - minY },
          ],
          closed: false,
        },
        Math.round(minX),
        Math.round(minY),
        Math.round(w),
        Math.round(h),
        `SVG Line ${index + 1}`
      );
      layers.push(vl);
    } else if (tag === 'polygon' || tag === 'polyline') {
      const ptsRaw = (el.getAttribute('points') || '').trim().split(/[\s,]+/).map(Number);
      const pts: PathNode[] = [];
      for (let i = 0; i + 1 < ptsRaw.length; i += 2) {
        pts.push({ x: ptsRaw[i] * scale + offsetX, y: ptsRaw[i + 1] * scale + offsetY });
      }
      if (pts.length >= 2) {
        const minX = Math.min(...pts.map((p) => p.x));
        const minY = Math.min(...pts.map((p) => p.y));
        const maxX = Math.max(...pts.map((p) => p.x));
        const maxY = Math.max(...pts.map((p) => p.y));
        const normPts = pts.map((p) => ({ x: p.x - minX, y: p.y - minY }));
        const vl = createVectorLayer(
          {
            kind: 'path',
            fillType: tag === 'polyline' ? 'none' : fillType,
            fillColor,
            fillOpacity: 1,
            strokeEnabled: tag === 'polyline' ? true : strokeEnabled,
            strokeColor,
            strokeWidth,
            strokeOpacity: 1,
            strokeCap: 'round',
            strokeJoin: 'round',
            points: normPts,
            closed: tag === 'polygon',
          },
          Math.round(minX),
          Math.round(minY),
          Math.max(8, Math.round(maxX - minX)),
          Math.max(8, Math.round(maxY - minY)),
          `SVG Path ${index + 1}`
        );
        layers.push(vl);
      }
    } else if (tag === 'text') {
      const content = el.textContent?.trim();
      if (content) {
        const x = (Number(el.getAttribute('x')) || 40) * scale + offsetX;
        const y = (Number(el.getAttribute('y')) || 60) * scale + offsetY;
        const fontSize = Math.max(12, Math.round((Number(el.getAttribute('font-size')) || 32) * scale));
        const tl: TextLayer = createTextLayer(
          {
            content,
            fontFamily: el.getAttribute('font-family') || 'Plus Jakarta Sans, sans-serif',
            fontSize,
            fontWeight: Number(el.getAttribute('font-weight')) || 600,
            fontStyle: 'normal',
            letterSpacing: 0,
            lineHeight: 1.25,
            align: 'left',
            color: fillColor,
            textTransform: 'none',
            outlineEnabled: false,
            outlineColor: '#29243A',
            outlineWidth: 2,
          },
          Math.round(x),
          Math.round(Math.max(0, y - fontSize)),
          Math.max(180, Math.round(content.length * fontSize * 0.65)),
          Math.round(fontSize * 1.6),
          `SVG Text ${index + 1}`
        );
        layers.push(tl);
      }
    }
  });

  return layers;
}
