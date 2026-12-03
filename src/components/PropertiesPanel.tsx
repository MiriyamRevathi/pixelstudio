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
                    {(
                      [
                        ['left', <AlignLeft key="l" className="h-3.5 w-3.5" />],
                        ['center', <AlignCenter key="c" className="h-3.5 w-3.5" />],
                        ['right', <AlignRight key="r" className="h-3.5 w-3.5" />],
                      ] as const
                    ).map(([align, icon]) => (
                      <button
                        key={align}
                        type="button"
                        onClick={() =>
                          useStudioStore.getState().updateLayer(
                            layer.id,
                            { text: { ...layer.text, align } },
                            'Text Alignment'
                          )
                        }
                        className={`rounded p-1 ${
                          layer.text.align === align
                            ? 'bg-white text-[#7148C9] shadow-xs'
                            : 'text-[#81798F]'
                        }`}
                      >
                        {icon}
                      </button>
                    ))}
                  </div>

                  <select
                    value={layer.text.textTransform}
                    onChange={(e) =>
                      useStudioStore.getState().updateLayer(
                        layer.id,
                        { text: { ...layer.text, textTransform: e.target.value as TextTransformMode } },
                        'Text Case'
                      )
                    }
                    className="rounded border border-[#E8E1F0] bg-white px-2 py-1 text-[11px]"
                  >
                    <option value="none">As Typed</option>
                    <option value="uppercase">UPPERCASE</option>
                    <option value="lowercase">lowercase</option>
                    <option value="capitalize">Title Case</option>
                  </select>

                  <input
                    type="color"
                    value={layer.text.color}
                    onChange={(e) =>
                      useStudioStore.getState().updateLayer(
                        layer.id,
                        { text: { ...layer.text, color: e.target.value } },
                        'Text Color'
                      )
                    }
                    title="Text Color"
                    className="h-7 w-8 cursor-pointer rounded border border-[#E8E1F0] bg-white"
                  />
                </div>

                {/* Text Outline */}
                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layer.text.outlineEnabled}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(
                          layer.id,
                          { text: { ...layer.text, outlineEnabled: e.target.checked } },
                          'Toggle Text Outline'
                        )
                      }
                      className="accent-[#7148C9]"
                    />
                    <span>Text Outline</span>
                  </label>
                  {layer.text.outlineEnabled && (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={layer.text.outlineColor}
                        onChange={(e) =>
                          useStudioStore.getState().updateLayer(layer.id, {
                            text: { ...layer.text, outlineColor: e.target.value },
                          })
                        }
                        className="h-5 w-6 rounded border border-[#E8E1F0]"
                      />
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={layer.text.outlineWidth}
                        onChange={(e) =>
                          useStudioStore.getState().updateLayer(layer.id, {
                            text: { ...layer.text, outlineWidth: Math.max(1, Number(e.target.value)) },
                          })
                        }
                        className="w-12 rounded border border-[#E8E1F0] px-1 py-0.5 font-mono text-[11px]"
                      />
                    </div>
                  )}
                </div>
              </div>
            </Section>
          )}

          {/* Vector Appearance Controls */}
          {layer.type === 'vector' && (
            <Section title="Vector Appearance">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#81798F]">Fill</span>
                  <select
                    value={layer.vector.fillType}
                    onChange={(e) => {
                      const fillType = e.target.value as 'none' | 'solid' | 'gradient';
                      useStudioStore.getState().updateLayer(
                        layer.id,
                        {
                          vector: {
                            ...layer.vector,
                            fillType,
                            fillGradient:
                              fillType === 'gradient'
                                ? layer.vector.fillGradient ?? {
                                    type: 'linear',
                                    angle: 135,
                                    stops: [
                                      { offset: 0, color: '#A78BFA' },
                                      { offset: 1, color: '#7148C9' },
                                    ],
                                  }
                                : layer.vector.fillGradient,
                          },
                        },
                        'Change Vector Fill'
                      );
                    }}
                    className="rounded border border-[#E8E1F0] bg-white px-2 py-1 text-xs"
                  >
                    <option value="solid">Solid</option>
                    <option value="gradient">Gradient</option>
                    <option value="none">None</option>
                  </select>
                  {layer.vector.fillType === 'solid' && (
                    <input
                      type="color"
                      value={layer.vector.fillColor}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          vector: { ...layer.vector, fillColor: e.target.value },
                        })
                      }
                      className="h-6 w-8 cursor-pointer rounded border border-[#E8E1F0]"
                    />
                  )}
                </div>

                {layer.vector.fillType === 'gradient' && layer.vector.fillGradient && (
                  <div className="space-y-1.5 rounded border border-[#E8E1F0] bg-[#FAF8FF] p-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#81798F]">Stops</span>
                      <div className="flex items-center gap-1.5">
                        {layer.vector.fillGradient.stops.map((stop, idx) => (
                          <input
                            key={idx}
                            type="color"
                            value={stop.color}
                            onChange={(e) => {
                              const stops = layer.vector.fillGradient!.stops.map((s, i) =>
                                i === idx ? { ...s, color: e.target.value } : s
                              );
                              useStudioStore.getState().updateLayer(layer.id, {
                                vector: {
                                  ...layer.vector,
                                  fillGradient: { ...layer.vector.fillGradient!, stops },
                                },
                              });
                            }}
                            className="h-5 w-7 cursor-pointer rounded border border-[#E8E1F0]"
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#81798F]">Angle</span>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={layer.vector.fillGradient.angle}
                        onChange={(e) =>
                          useStudioStore.getState().updateLayer(layer.id, {
                            vector: {
                              ...layer.vector,
                              fillGradient: {
                                ...layer.vector.fillGradient!,
                                angle: Number(e.target.value),
                              },
                            },
                          })
                        }
                        className="studio-slider flex-1"
                      />
                      <span className="font-mono text-[10px] tabular-nums">
                        {layer.vector.fillGradient.angle}°
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={layer.vector.strokeEnabled}
