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
                />
              </label>
            ))}
          </div>
        </div>

        {/* HSL Sliders */}
        <div className="space-y-1.5">
          <div className="text-[10px] font-semibold text-[#81798F]">HSL</div>
          <HslSlider
            label="H"
            min={0}
            max={359}
            value={hsl.h}
            suffix="°"
            onChange={(h) => setColor(hslToHex(h, hsl.s, hsl.l))}
          />
          <HslSlider
            label="S"
            min={0}
            max={100}
            value={hsl.s}
            suffix="%"
            onChange={(s) => setColor(hslToHex(hsl.h, s, hsl.l))}
          />
          <HslSlider
            label="L"
            min={0}
            max={100}
            value={hsl.l}
            suffix="%"
            onChange={(l) => setColor(hslToHex(hsl.h, hsl.s, l))}
          />
        </div>
      </div>

      {/* Local Color Harmonies */}
      <div className="space-y-2 border-b border-[#E8E1F0] pb-3.5">
        <div className="text-[11px] font-semibold text-[#81798F]">Color Harmonies</div>
        <HarmonyRow label="Complementary" colors={harmonies.complementary} onPick={setColor} />
        <HarmonyRow label="Analogous" colors={harmonies.analogous} onPick={setColor} />
        <HarmonyRow label="Triadic" colors={harmonies.triadic} onPick={setColor} />
        <HarmonyRow label="Tints & Shades" colors={harmonies.tintsAndShades} onPick={setColor} />
      </div>

      {/* Gradient Editor */}
      <div className="space-y-2 border-b border-[#E8E1F0] pb-3.5">
        <div className="text-[11px] font-semibold text-[#81798F]">Gradient Editor</div>
        <div
          style={{ background: gradientToCss(activeGradient) }}
          className="h-9 w-full rounded-md border border-[#E8E1F0]"
        />
        <div className="flex items-center justify-between gap-2">
          <select
            value={activeGradient.type}
            onChange={(e) => updateGradient({ type: e.target.value as 'linear' | 'radial' })}
            className="rounded border border-[#E8E1F0] bg-white px-2 py-1 text-[11px]"
          >
            <option value="linear">Linear</option>
            <option value="radial">Radial</option>
          </select>
          <div className="flex items-center gap-1.5">
            {activeGradient.stops.map((s, idx) => (
              <input
                key={idx}
                type="color"
                value={s.color}
                onChange={(e) => {
                  const stops = activeGradient.stops.map((st, i) =>
                    i === idx ? { ...st, color: e.target.value } : st
                  );
                  updateGradient({ stops });
                }}
                className="h-6 w-7 cursor-pointer rounded border border-[#E8E1F0]"
              />
            ))}
          </div>
        </div>
        {activeGradient.type === 'linear' && (
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-[#81798F]">Angle</span>
            <input
              type="range"
              min={0}
              max={360}
              value={activeGradient.angle}
              onChange={(e) => updateGradient({ angle: Number(e.target.value) })}
              className="studio-slider flex-1"
            />
            <span className="w-8 text-right font-mono text-[10px] tabular-nums">{activeGradient.angle}°</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-1.5 pt-1">
          <button
            type="button"
            onClick={() => applyGradientToActiveOrBg('layer')}
            className="rounded border border-[#E8E1F0] bg-[#FAF8FF] py-1 text-[11px] font-medium text-[#7148C9] hover:bg-[#F3EEFF]"
          >
            Fill Vector
          </button>
          <button
            type="button"
            onClick={() => applyGradientToActiveOrBg('background')}
            className="rounded border border-[#E8E1F0] bg-[#FAF8FF] py-1 text-[11px] font-medium text-[#29243A] hover:bg-[#F3EEFF]"
          >
            Set Canvas BG
          </button>
        </div>
      </div>

      {/* Recent Colors */}
      <div className="space-y-1.5 border-b border-[#E8E1F0] pb-3.5">
        <div className="text-[11px] font-semibold text-[#81798F]">Recent Colors</div>
        <div className="flex flex-wrap gap-1.5">
          {recentColors.map((c) => (
            <button
              key={c}
              type="button"
