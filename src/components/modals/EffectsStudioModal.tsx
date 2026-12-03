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
