import React from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  FlipHorizontal2,
  FlipVertical2,
  RotateCcw,
  Sliders,
  Spline,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import { LOCAL_FONT_FAMILIES } from '../typography/textUtils';
import {
  DEFAULT_ADJUSTMENTS,
  type ImageAdjustments,
  type Layer,
  type TextTransformMode,
} from '../types/document';
import { buildPolygonPoints } from '../vectors/vectorUtils';

export const PropertiesPanel: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);

  if (!doc) return null;
  const layer = doc.layers.find((l) => l.id === activeLayerId) ?? null;

  const updateAdj = (patch: Partial<ImageAdjustments>) => {
    if (!layer) return;
    const current = layer.adjustments ?? { ...DEFAULT_ADJUSTMENTS };
    useStudioStore
      .getState()
      .updateLayer(layer.id, { adjustments: { ...current, ...patch } } as Partial<Layer>);
  };

  return (
    <div className="h-full overflow-y-auto p-3 space-y-4 text-xs text-[#29243A]">
      {!layer ? (
        <p className="text-[#81798F]">Select a layer to inspect and edit its properties.</p>
      ) : (
        <>
          {/* Transform Section */}
          {layer.type !== 'group' && layer.type !== 'adjustment' && (
            <Section title="Transform">
              <div className="grid grid-cols-2 gap-2">
                <NumField
                  label="X"
                  value={Math.round(layer.transform.x)}
                  onChange={(v) => useStudioStore.getState().updateLayerTransform(layer.id, { x: v })}
                  onCommit={() => useStudioStore.getState().commitHistory('Move Layer')}
                />
                <NumField
                  label="Y"
                  value={Math.round(layer.transform.y)}
                  onChange={(v) => useStudioStore.getState().updateLayerTransform(layer.id, { y: v })}
                  onCommit={() => useStudioStore.getState().commitHistory('Move Layer')}
                />
                <NumField
                  label="W"
                  value={Math.round(layer.transform.width)}
                  min={4}
                  onChange={(v) =>
                    useStudioStore.getState().updateLayerTransform(layer.id, { width: Math.max(4, v) })
                  }
                  onCommit={() => useStudioStore.getState().commitHistory('Resize Layer')}
                />
                <NumField
                  label="H"
                  value={Math.round(layer.transform.height)}
                  min={4}
                  onChange={(v) =>
                    useStudioStore.getState().updateLayerTransform(layer.id, { height: Math.max(4, v) })
                  }
                  onCommit={() => useStudioStore.getState().commitHistory('Resize Layer')}
                />
              </div>

              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] text-[#81798F] w-14">Rotate</span>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  value={Math.round(layer.transform.rotation)}
                  onChange={(e) =>
                    useStudioStore
                      .getState()
                      .updateLayerTransform(layer.id, { rotation: Number(e.target.value) })
                  }
                  onPointerUp={() => useStudioStore.getState().commitHistory('Rotate Layer')}
                  className="studio-slider flex-1"
                />
                <span className="w-10 text-right font-mono tabular-nums">
                  {Math.round(layer.transform.rotation)}°
                </span>
              </div>

              <div className="mt-2 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().flipActiveLayer('horizontal')}
                  className="flex flex-1 items-center justify-center gap-1 rounded border border-[#E8E1F0] bg-[#FAF8FF] py-1 text-[11px] hover:bg-[#F3EEFF]"
                >
                  <FlipHorizontal2 className="h-3.5 w-3.5 text-[#7148C9]" /> Flip H
                </button>
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().flipActiveLayer('vertical')}
                  className="flex flex-1 items-center justify-center gap-1 rounded border border-[#E8E1F0] bg-[#FAF8FF] py-1 text-[11px] hover:bg-[#F3EEFF]"
                >
                  <FlipVertical2 className="h-3.5 w-3.5 text-[#7148C9]" /> Flip V
                </button>
              </div>
            </Section>
          )}

          {/* Typography Studio Controls */}
          {layer.type === 'text' && (
            <Section title="Typography Studio">
              <textarea
                rows={3}
                value={layer.text.content}
                onChange={(e) =>
                  useStudioStore.getState().updateLayer(layer.id, {
                    text: { ...layer.text, content: e.target.value },
                  })
                }
                onBlur={() => useStudioStore.getState().commitHistory('Edit Text')}
                className="w-full rounded border border-[#E8E1F0] bg-[#FAF8FF] p-2 text-xs text-[#29243A]"
              />

              <div className="mt-2 space-y-2">
                <select
                  value={layer.text.fontFamily}
                  onChange={(e) =>
                    useStudioStore.getState().updateLayer(
                      layer.id,
                      { text: { ...layer.text, fontFamily: e.target.value } },
                      'Change Font'
                    )
                  }
                  className="w-full rounded border border-[#E8E1F0] bg-white px-2 py-1 text-xs"
                >
                  {LOCAL_FONT_FAMILIES.map((f) => (
                    <option key={f.label} value={f.value}>
                      {f.label} ({f.category})
                    </option>
                  ))}
                </select>

                <div className="grid grid-cols-2 gap-2">
                  <NumField
                    label="Size"
                    value={layer.text.fontSize}
                    min={8}
                    max={400}
                    onChange={(v) =>
                      useStudioStore.getState().updateLayer(layer.id, {
                        text: { ...layer.text, fontSize: Math.max(8, v) },
                      })
                    }
                    onCommit={() => useStudioStore.getState().commitHistory('Font Size')}
                  />
                  <label className="flex items-center justify-between rounded border border-[#E8E1F0] bg-white px-2 py-1">
                    <span className="text-[11px] text-[#81798F]">Wt</span>
                    <select
                      value={layer.text.fontWeight}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(
                          layer.id,
                          { text: { ...layer.text, fontWeight: Number(e.target.value) } },
                          'Font Weight'
                        )
                      }
                      className="bg-transparent text-xs outline-none"
                    >
                      <option value={300}>300</option>
                      <option value={400}>400</option>
                      <option value={500}>500</option>
                      <option value={600}>600</option>
                      <option value={700}>700</option>
                      <option value={800}>800</option>
                    </select>
                  </label>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <NumField
                    label="Track"
                    value={layer.text.letterSpacing}
                    min={-10}
                    max={40}
                    onChange={(v) =>
                      useStudioStore.getState().updateLayer(layer.id, {
                        text: { ...layer.text, letterSpacing: v },
                      })
                    }
                    onCommit={() => useStudioStore.getState().commitHistory('Letter Spacing')}
                  />
                  <NumField
                    label="Line"
                    value={Number(layer.text.lineHeight.toFixed(2))}
                    step={0.05}
                    min={0.7}
                    max={3}
                    onChange={(v) =>
                      useStudioStore.getState().updateLayer(layer.id, {
                        text: { ...layer.text, lineHeight: Math.max(0.7, v) },
                      })
                    }
                    onCommit={() => useStudioStore.getState().commitHistory('Line Height')}
                  />
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="flex rounded border border-[#E8E1F0] bg-[#FAF8FF] p-0.5">
