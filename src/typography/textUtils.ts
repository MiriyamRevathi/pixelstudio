import type { TextObject, TextTransformMode } from '../types/document';

export const LOCAL_FONT_FAMILIES: { label: string; value: string; category: string }[] = [
  { label: 'Studio Sans', value: '"Plus Jakarta Sans", "Avenir Next", "Segoe UI", sans-serif', category: 'Sans' },
  { label: 'Helvetica Neue', value: '"Helvetica Neue", Helvetica, Arial, sans-serif', category: 'Sans' },
  { label: 'Avenir / Trebuchet', value: 'Avenir, "Trebuchet MS", sans-serif', category: 'Sans' },
  { label: 'Futura / Century', value: 'Futura, "Century Gothic", sans-serif', category: 'Geometric' },
  { label: 'Optima / Candara', value: 'Optima, Candara, "Segoe UI", sans-serif', category: 'Humanist' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif', category: 'Sans' },
  { label: 'Georgia Editorial', value: 'Georgia, "Times New Roman", serif', category: 'Serif' },
  { label: 'Palatino Classic', value: '"Palatino Linotype", "Book Antiqua", Palatino, serif', category: 'Serif' },
  { label: 'Garamond', value: 'Garamond, Baskerville, "Times New Roman", serif', category: 'Serif' },
  { label: 'Impact Display', value: 'Impact, "Arial Black", sans-serif', category: 'Display' },
  { label: 'Copperplate', value: 'Copperplate, "Copperplate Gothic Light", serif', category: 'Display' },
  { label: 'Brush Script', value: '"Brush Script MT", "Segoe Script", cursive', category: 'Script' },
  { label: 'Studio Mono', value: '"JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace', category: 'Mono' },
  { label: 'Courier Classic', value: '"Courier New", Courier, monospace', category: 'Mono' },
];

export function applyTextTransform(content: string, mode: TextTransformMode): string {
  if (mode === 'uppercase') return content.toUpperCase();
  if (mode === 'lowercase') return content.toLowerCase();
  if (mode === 'capitalize') {
    return content.replace(/\b([a-z])/gi, (m) => m.toUpperCase());
  }
  return content;
}

function measureTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  letterSpacing: number
): number {
  if (!text) return 0;
  const baseWidth = ctx.measureText(text).width;
  if (letterSpacing === 0) return baseWidth;
  return baseWidth + letterSpacing * Math.max(0, text.length - 1);
}

function wrapParagraph(
  ctx: CanvasRenderingContext2D,
  paragraph: string,
  maxWidth: number,
  letterSpacing: number
): string[] {
  if (!paragraph) return [''];
  const words = paragraph.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (measureTrackedText(ctx, candidate, letterSpacing) <= maxWidth || !current) {
      current = candidate;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current || lines.length === 0) {
    lines.push(current);
  }
  return lines;
}

function drawTrackedLine(
  ctx: CanvasRenderingContext2D,
  line: string,
  x: number,
  y: number,
  letterSpacing: number,
  strokeOnly: boolean
): void {
  if (letterSpacing === 0) {
    if (strokeOnly) ctx.strokeText(line, x, y);
    else ctx.fillText(line, x, y);
    return;
  }
  let cursor = x;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (strokeOnly) ctx.strokeText(ch, cursor, y);
    else ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + letterSpacing;
  }
}

export function renderTextObject(
  ctx: CanvasRenderingContext2D,
  text: TextObject,
  boxWidth: number
): void {
  const transformed = applyTextTransform(text.content, text.textTransform);
  const paragraphs = transformed.split('\n');

  ctx.save();
  ctx.font = `${text.fontStyle} ${text.fontWeight} ${text.fontSize}px ${text.fontFamily}`;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';

  const lines: string[] = [];
  for (const p of paragraphs) {
    lines.push(...wrapParagraph(ctx, p, Math.max(24, boxWidth), text.letterSpacing));
  }

  const lineStep = text.fontSize * text.lineHeight;
  lines.forEach((line, idx) => {
    const lineWidth = measureTrackedText(ctx, line, text.letterSpacing);
    let drawX = 0;
    if (text.align === 'center') drawX = (boxWidth - lineWidth) / 2;
    else if (text.align === 'right') drawX = boxWidth - lineWidth;
    const drawY = idx * lineStep;

    if (text.outlineEnabled && text.outlineWidth > 0) {
      ctx.strokeStyle = text.outlineColor;
      ctx.lineWidth = text.outlineWidth * 2;
      ctx.lineJoin = 'round';
      drawTrackedLine(ctx, line, drawX, drawY, text.letterSpacing, true);
    }

    ctx.fillStyle = text.color;
    drawTrackedLine(ctx, line, drawX, drawY, text.letterSpacing, false);
  });

  ctx.restore();
}
