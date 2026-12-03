import React, { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { DEFAULT_ADJUSTMENTS, type ImageAdjustments } from '../../types/document';

const EFFECT_PRESETS: { name: string; values: Partial<ImageAdjustments> }[] = [
  { name: 'Vivid Studio', values: { contrast: 18, saturation: 24, sharpen: 25 } },
  { name: 'Editorial Mono', values: { grayscale: 100, contrast: 28, vignette: 30 } },
  { name: 'Warm Sepia Film', values: { sepia: 65, contrast: 12, noise: 18, vignette: 35 } },
  { name: 'Soft Dreamy Glow', values: { blur: 4, brightness: 12, saturation: 15 } },
  { name: 'Retro Pixel Art', values: { pixelate: 10, contrast: 15, saturation: 20 } },
];

export const EffectsStudioModal: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);
  const activeLayer = doc?.layers.find((l) => l.id === activeLayerId) ?? null;

  const [draft, setDraft] = useState<ImageAdjustments>(
    activeLayer?.adjustments ? { ...activeLayer.adjustments } : { ...DEFAULT_ADJUSTMENTS }
  );
  const [processing, setProcessing] = useState(false);

  // Live preview directly on the main canvas!
  useEffect(() => {
    if (!activeLayer) return;
    useStudioStore.getState().setPreviewEffect({ layerId: activeLayer.id, adjustments: draft });
    return () => {
      useStudioStore.getState().setPreviewEffect(null);
    };
  }, [activeLayer, draft]);

  if (!doc || !activeLayer) return null;

  const close = () => {
    useStudioStore.getState().setPreviewEffect(null);
    useStudioStore.getState().setActiveModal('none');
  };

  const isRasterCapable = activeLayer.type === 'raster' || activeLayer.type === 'image';

  const apply = async (mode: 'non-destructive' | 'bake') => {
    setProcessing(true);
    try {
      await useStudioStore.getState().applyEffectsToActiveLayer(draft, mode);
    } finally {
      setProcessing(false);
    }
  };

  const update = (patch: Partial<ImageAdjustments>) => setDraft((prev) => ({ ...prev, ...patch }));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-end bg-[#29243A]/20 p-4">
      <div className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-4 py-3">
          <div>
            <h2 className="text-sm font-semibold text-[#29243A]">Effects Studio</h2>
            <p className="text-[11px] text-[#81798F]">
              Live canvas preview on "{activeLayer.name}"
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setDraft({ ...DEFAULT_ADJUSTMENTS })}
              title="Reset All Effects"
              className="rounded p-1.5 text-[#81798F] hover:bg-[#F3EEFF] hover:text-[#7148C9]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={close}
              className="rounded p-1.5 text-[#81798F] hover:bg-[#F3EEFF]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
          {/* Quick Presets */}
          <div>
            <div className="mb-1.5 text-[11px] font-semibold text-[#81798F]">Quick Presets</div>
            <div className="flex flex-wrap gap-1.5">
              {EFFECT_PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => setDraft({ ...DEFAULT_ADJUSTMENTS, ...p.values })}
                  className="rounded-md border border-[#E8E1F0] bg-[#FAF8FF] px-2.5 py-1 text-[11px] font-medium text-[#29243A] hover:border-[#A78BFA] hover:bg-[#F3EEFF]"
                >
                  {p.name}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 border-t border-[#E8E1F0] pt-3">
            <div className="text-[11px] font-semibold text-[#81798F]">Color & Tone</div>
            <EffectSlider label="Brightness" min={-100} max={100} value={draft.brightness} onChange={(v) => update({ brightness: v })} />
            <EffectSlider label="Contrast" min={-100} max={100} value={draft.contrast} onChange={(v) => update({ contrast: v })} />
            <EffectSlider label="Saturation" min={-100} max={100} value={draft.saturation} onChange={(v) => update({ saturation: v })} />
            <EffectSlider label="Hue Rotation" min={-180} max={180} suffix="°" value={draft.hue} onChange={(v) => update({ hue: v })} />
            <EffectSlider label="Grayscale" min={0} max={100} suffix="%" value={draft.grayscale} onChange={(v) => update({ grayscale: v })} />
            <EffectSlider label="Sepia" min={0} max={100} suffix="%" value={draft.sepia} onChange={(v) => update({ sepia: v })} />
          </div>

          <div className="space-y-2.5 border-t border-[#E8E1F0] pt-3">
            <div className="text-[11px] font-semibold text-[#81798F]">Optical & Stylize</div>
            <EffectSlider label="Gaussian Blur" min={0} max={30} suffix="px" value={draft.blur} onChange={(v) => update({ blur: v })} />
            <EffectSlider label="Sharpen" min={0} max={100} suffix="%" value={draft.sharpen} onChange={(v) => update({ sharpen: v })} />
            <EffectSlider label="Film Noise" min={0} max={100} suffix="%" value={draft.noise} onChange={(v) => update({ noise: v })} />
            <EffectSlider label="Pixelate" min={1} max={36} suffix="px" value={draft.pixelate} onChange={(v) => update({ pixelate: v })} />
            <EffectSlider label="Vignette" min={0} max={100} suffix="%" value={draft.vignette} onChange={(v) => update({ vignette: v })} />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E1F0] bg-[#FAF8FF] px-4 py-3">
          <button
            type="button"
            onClick={close}
            className="rounded-md border border-[#E8E1F0] bg-white px-3 py-1.5 text-xs font-medium text-[#29243A] hover:bg-[#FAF8FF]"
          >
            Cancel
          </button>
          <div className="flex items-center gap-2">
            {isRasterCapable && (
              <button
                type="button"
                disabled={processing}
                onClick={() => void apply('bake')}
                className="rounded-md border border-[#A78BFA] bg-[#F3EEFF] px-3 py-1.5 text-xs font-medium text-[#7148C9] hover:bg-[#E9DEFF] disabled:opacity-50"
              >
                {processing ? 'Processing...' : 'Bake Pixels (Worker)'}
              </button>
            )}
            <button
              type="button"
              disabled={processing}
              onClick={() => void apply('non-destructive')}
              className="rounded-md bg-[#7148C9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5A35AA] disabled:opacity-50"
            >
              Apply Live Effect
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const EffectSlider: React.FC<{
  label: string;
  min: number;
  max: number;
  value: number;
  suffix?: string;
  onChange: (v: number) => void;
}> = ({ label, min, max, value, suffix = '', onChange }) => (
  <div className="flex items-center gap-2.5">
    <span className="w-24 text-[11px] text-[#473E5C] shrink-0">{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className="studio-slider flex-1"
    />
    <span className="w-11 text-right font-mono text-[11px] text-[#29243A] tabular-nums">
      {value}
      {suffix}
    </span>
  </div>
);
