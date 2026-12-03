import React, { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import {
  computeColorHarmonies,
  gradientToCss,
  hexToHsl,
  hexToRgb,
  hslToHex,
  normalizeHex,
  rgbToHex,
} from '../colors/colorUtils';
import { useStudioStore } from '../store/useStudioStore';
import type { GradientConfig } from '../types/document';

export const ColorStudioPanel: React.FC = () => {
  const primaryColor = useStudioStore((s) => s.primaryColor);
  const recentColors = useStudioStore((s) => s.recentColors);
  const palettes = useStudioStore((s) => s.palettes);
  const shapeSettings = useStudioStore((s) => s.shapeSettings);
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);

  const [hexDraft, setHexDraft] = useState(primaryColor);
  const [selectedPaletteId, setSelectedPaletteId] = useState(palettes[0]?.id ?? 'lavender-studio');
  const [newPaletteName, setNewPaletteName] = useState('');

  const rgb = useMemo(() => hexToRgb(primaryColor), [primaryColor]);
  const hsl = useMemo(() => hexToHsl(primaryColor), [primaryColor]);
  const harmonies = useMemo(() => computeColorHarmonies(primaryColor), [primaryColor]);

  const setColor = (hex: string) => {
    const norm = normalizeHex(hex);
    setHexDraft(norm);
    useStudioStore.getState().setPrimaryColor(norm);
  };

  const activeGradient: GradientConfig = shapeSettings.fillGradient;

  const updateGradient = (patch: Partial<GradientConfig>) => {
    useStudioStore.getState().updateShapeSettings({
      fillGradient: { ...activeGradient, ...patch },
    });
  };

  const applyGradientToActiveOrBg = (target: 'layer' | 'background') => {
    if (!doc) return;
    if (target === 'background') {
      useStudioStore.getState().updateDocumentBackground({
        type: 'gradient',
        color: primaryColor,
        gradient: structuredClone(activeGradient),
      });
      return;
    }
    const layer = doc.layers.find((l) => l.id === activeLayerId);
    if (layer && layer.type === 'vector') {
      useStudioStore.getState().updateLayer(
        layer.id,
        {
          vector: {
            ...layer.vector,
            fillType: 'gradient',
            fillGradient: structuredClone(activeGradient),
          },
        },
        'Apply Gradient Fill'
      );
    } else {
      useStudioStore.getState().setToast('Select a vector shape layer to apply a gradient fill.');
    }
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4 text-xs text-[#29243A]">
      {/* Primary Color Picker & Live Preview */}
      <div className="space-y-2.5 border-b border-[#E8E1F0] pb-3.5">
        <div className="flex items-center gap-2.5">
          <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-[#E8E1F0] shadow-xs">
            <input
              type="color"
              value={primaryColor}
              onChange={(e) => setColor(e.target.value)}
              className="absolute -inset-2 h-16 w-16 cursor-pointer border-0"
              aria-label="Color Picker"
            />
          </div>
          <div className="flex-1 space-y-1">
            <label className="block text-[10px] font-semibold text-[#81798F]">HEX</label>
            <input
              value={hexDraft}
              onChange={(e) => setHexDraft(e.target.value)}
              onBlur={() => setColor(hexDraft)}
              onKeyDown={(e) => e.key === 'Enter' && setColor(hexDraft)}
              className="w-full rounded border border-[#E8E1F0] bg-[#FAF8FF] px-2 py-1 font-mono text-xs uppercase text-[#29243A]"
            />
          </div>
        </div>

        {/* RGB Inputs */}
        <div>
          <div className="mb-1 text-[10px] font-semibold text-[#81798F]">RGB</div>
          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                ['R', rgb.r, (v: number) => setColor(rgbToHex(v, rgb.g, rgb.b))],
                ['G', rgb.g, (v: number) => setColor(rgbToHex(rgb.r, v, rgb.b))],
                ['B', rgb.b, (v: number) => setColor(rgbToHex(rgb.r, rgb.g, v))],
              ] as const
            ).map(([lbl, val, fn]) => (
              <label key={lbl} className="flex items-center justify-between rounded border border-[#E8E1F0] bg-white px-1.5 py-1">
                <span className="text-[10px] text-[#81798F]">{lbl}</span>
                <input
                  type="number"
                  min={0}
                  max={255}
                  value={val}
                  onChange={(e) => fn(Number(e.target.value))}
                  className="w-10 bg-transparent text-right font-mono text-[11px] tabular-nums outline-none"
