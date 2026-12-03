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
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(
                          layer.id,
                          { vector: { ...layer.vector, strokeEnabled: e.target.checked } },
                          'Toggle Stroke'
                        )
                      }
                      className="accent-[#7148C9]"
                    />
                    <span>Stroke</span>
                  </label>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      value={layer.vector.strokeColor}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          vector: { ...layer.vector, strokeColor: e.target.value },
                        })
                      }
                      className="h-6 w-7 cursor-pointer rounded border border-[#E8E1F0]"
                    />
                    <input
                      type="number"
                      min={1}
                      max={80}
                      value={layer.vector.strokeWidth}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          vector: { ...layer.vector, strokeWidth: Math.max(1, Number(e.target.value)) },
                        })
                      }
                      className="w-12 rounded border border-[#E8E1F0] px-1.5 py-0.5 font-mono text-xs tabular-nums"
                    />
                  </div>
                </div>

                {layer.vector.kind === 'rect' && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#81798F] w-14">Radius</span>
                    <input
                      type="range"
                      min={0}
                      max={160}
                      value={layer.vector.cornerRadius ?? 0}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          vector: { ...layer.vector, cornerRadius: Number(e.target.value) },
                        })
                      }
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] tabular-nums">
                      {layer.vector.cornerRadius ?? 0}
                    </span>
                  </div>
                )}

                {layer.vector.kind === 'polygon' && (
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-[#81798F] w-14">Sides</span>
                    <input
                      type="range"
                      min={3}
                      max={12}
                      value={layer.vector.sides ?? 6}
                      onChange={(e) => {
                        const sides = Number(e.target.value);
                        const pts = buildPolygonPoints(
                          layer.transform.width,
                          layer.transform.height,
                          sides,
                          layer.vector.starInnerRatio
                        );
                        useStudioStore.getState().updateLayer(layer.id, {
                          vector: { ...layer.vector, sides, points: pts },
                        });
                      }}
                      className="studio-slider flex-1"
                    />
                    <span className="font-mono text-[11px] tabular-nums">{layer.vector.sides ?? 6}</span>
                  </div>
                )}

                {layer.vector.points && layer.vector.points.length > 0 && (
                  <button
                    type="button"
                    onClick={() => useStudioStore.getState().setActiveTool('node-edit')}
                    className="flex w-full items-center justify-center gap-1.5 rounded border border-[#E8E1F0] bg-[#FAF8FF] py-1.5 text-xs font-medium text-[#7148C9] hover:bg-[#F3EEFF]"
                  >
                    <Spline className="h-3.5 w-3.5" /> Edit Vector Nodes on Canvas
                  </button>
                )}
              </div>
            </Section>
          )}

          {/* Non-Destructive Layer Adjustments */}
          {(layer.type === 'adjustment' || layer.type === 'image' || layer.type === 'raster') && (
            <Section
              title={layer.type === 'adjustment' ? 'Adjustment Stack' : 'Image Adjustments'}
              rightAction={
                <button
                  type="button"
                  onClick={() =>
                    useStudioStore
                      .getState()
                      .updateLayer(layer.id, { adjustments: { ...DEFAULT_ADJUSTMENTS } } as Partial<Layer>, 'Reset Adjustments')
                  }
                  title="Reset Adjustments"
                  className="text-[10px] text-[#7148C9] hover:underline flex items-center gap-0.5"
                >
                  <RotateCcw className="h-3 w-3" /> Reset
                </button>
              }
            >
              <div className="space-y-2">
                <SliderRow
                  label="Brightness"
                  min={-100}
                  max={100}
                  value={layer.adjustments?.brightness ?? 0}
                  onChange={(v) => updateAdj({ brightness: v })}
                />
                <SliderRow
                  label="Contrast"
                  min={-100}
                  max={100}
                  value={layer.adjustments?.contrast ?? 0}
                  onChange={(v) => updateAdj({ contrast: v })}
                />
                <SliderRow
                  label="Saturation"
                  min={-100}
                  max={100}
                  value={layer.adjustments?.saturation ?? 0}
                  onChange={(v) => updateAdj({ saturation: v })}
                />
                <SliderRow
                  label="Hue"
                  min={-180}
                  max={180}
                  value={layer.adjustments?.hue ?? 0}
                  suffix="°"
                  onChange={(v) => updateAdj({ hue: v })}
                />
                <SliderRow
                  label="Blur"
                  min={0}
                  max={30}
                  value={layer.adjustments?.blur ?? 0}
                  suffix="px"
                  onChange={(v) => updateAdj({ blur: v })}
                />
                <SliderRow
                  label="Grayscale"
                  min={0}
                  max={100}
                  value={layer.adjustments?.grayscale ?? 0}
                  suffix="%"
                  onChange={(v) => updateAdj({ grayscale: v })}
                />
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().setActiveModal('effects')}
                  className="mt-1 flex w-full items-center justify-center gap-1.5 rounded bg-[#F3EEFF] py-1.5 text-xs font-medium text-[#7148C9] hover:bg-[#E9DEFF]"
                >
                  <Sliders className="h-3.5 w-3.5" /> Open Full Effects Studio
                </button>
              </div>
            </Section>
          )}

          {/* Layer Styles: Drop Shadow & Glow */}
          {layer.type !== 'group' && layer.type !== 'adjustment' && (
            <Section title="Layer Styles">
              <div className="space-y-2.5">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(layer.effects.dropShadow?.enabled)}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(
                          layer.id,
                          {
                            effects: {
                              ...layer.effects,
                              dropShadow: {
                                color: layer.effects.dropShadow?.color ?? '#29243A',
                                opacity: layer.effects.dropShadow?.opacity ?? 0.28,
                                blur: layer.effects.dropShadow?.blur ?? 18,
                                offsetX: layer.effects.dropShadow?.offsetX ?? 0,
                                offsetY: layer.effects.dropShadow?.offsetY ?? 10,
                                enabled: e.target.checked,
                              },
                            },
                          },
                          'Toggle Drop Shadow'
                        )
                      }
                      className="accent-[#7148C9]"
                    />
                    <span>Drop Shadow</span>
                  </span>
                  {layer.effects.dropShadow?.enabled && (
                    <input
                      type="color"
                      value={layer.effects.dropShadow.color}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          effects: {
                            ...layer.effects,
                            dropShadow: { ...layer.effects.dropShadow!, color: e.target.value },
                          },
                        })
                      }
                      className="h-5 w-6 rounded border border-[#E8E1F0]"
                    />
                  )}
                </label>

                {layer.effects.dropShadow?.enabled && (
                  <div className="space-y-1.5 pl-4">
                    <SliderRow
                      label="Blur"
                      min={0}
                      max={60}
                      value={layer.effects.dropShadow.blur}
                      onChange={(v) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          effects: {
                            ...layer.effects,
                            dropShadow: { ...layer.effects.dropShadow!, blur: v },
                          },
                        })
                      }
                    />
                    <SliderRow
                      label="Offset Y"
                      min={-40}
                      max={60}
                      value={layer.effects.dropShadow.offsetY}
                      onChange={(v) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          effects: {
                            ...layer.effects,
                            dropShadow: { ...layer.effects.dropShadow!, offsetY: v },
                          },
                        })
                      }
                    />
                  </div>
                )}

                <label className="flex items-center justify-between cursor-pointer">
                  <span className="flex items-center gap-1.5">
                    <input
                      type="checkbox"
                      checked={Boolean(layer.effects.glow?.enabled)}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(
                          layer.id,
                          {
                            effects: {
                              ...layer.effects,
                              glow: {
                                color: layer.effects.glow?.color ?? '#A78BFA',
                                opacity: layer.effects.glow?.opacity ?? 0.65,
                                blur: layer.effects.glow?.blur ?? 24,
                                enabled: e.target.checked,
                              },
                            },
                          },
                          'Toggle Outer Glow'
                        )
                      }
                      className="accent-[#7148C9]"
                    />
                    <span>Outer Glow</span>
                  </span>
                  {layer.effects.glow?.enabled && (
                    <input
                      type="color"
                      value={layer.effects.glow.color}
                      onChange={(e) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          effects: {
                            ...layer.effects,
                            glow: { ...layer.effects.glow!, color: e.target.value },
                          },
                        })
                      }
                      className="h-5 w-6 rounded border border-[#E8E1F0]"
                    />
                  )}
                </label>

                {layer.effects.glow?.enabled && (
                  <div className="pl-4">
                    <SliderRow
                      label="Radius"
                      min={4}
                      max={72}
                      value={layer.effects.glow.blur}
                      onChange={(v) =>
                        useStudioStore.getState().updateLayer(layer.id, {
                          effects: {
                            ...layer.effects,
                            glow: { ...layer.effects.glow!, blur: v },
                          },
                        })
                      }
                    />
                  </div>
                )}
              </div>
            </Section>
          )}
        </>
      )}

      {/* Document Background */}
      <Section title="Canvas Background">
        <div className="flex items-center justify-between gap-2">
          <select
            value={doc.background.type}
            onChange={(e) => {
              const type = e.target.value as 'solid' | 'transparent' | 'gradient';
              useStudioStore.getState().updateDocumentBackground({
                type,
                color: doc.background.color,
                gradient:
                  type === 'gradient'
                    ? doc.background.gradient ?? {
                        type: 'linear',
                        angle: 135,
                        stops: [
                          { offset: 0, color: '#FAF8FF' },
                          { offset: 1, color: '#E9DEFF' },
                        ],
                      }
                    : doc.background.gradient,
              });
            }}
            className="flex-1 rounded border border-[#E8E1F0] bg-white px-2 py-1 text-xs"
          >
            <option value="solid">Solid Color</option>
            <option value="transparent">Transparent</option>
            <option value="gradient">Gradient</option>
          </select>

          {doc.background.type === 'solid' && (
            <input
              type="color"
              value={doc.background.color}
              onChange={(e) =>
                useStudioStore
                  .getState()
                  .updateDocumentBackground({ ...doc.background, color: e.target.value })
              }
              className="h-7 w-9 cursor-pointer rounded border border-[#E8E1F0]"
            />
          )}
        </div>
      </Section>
    </div>
  );
};

const Section: React.FC<{
  title: string;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}> = ({ title, rightAction, children }) => (
  <div className="border-b border-[#E8E1F0] pb-3.5 last:border-b-0">
    <div className="mb-2 flex items-center justify-between">
      <h3 className="text-[11px] font-semibold text-[#81798F]">{title}</h3>
      {rightAction}
    </div>
    {children}
  </div>
);

const NumField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (v: number) => void;
  onCommit?: () => void;
}> = ({ label, value, min, max, step = 1, onChange, onCommit }) => (
  <label className="flex items-center justify-between rounded border border-[#E8E1F0] bg-white px-2 py-1">
    <span className="text-[11px] text-[#81798F]">{label}</span>
    <input
      type="number"
      value={value}
      min={min}
      max={max}
      step={step}
      onChange={(e) => {
        const num = Number(e.target.value);
        if (!Number.isNaN(num)) onChange(num);
      }}
      onBlur={onCommit}
      className="w-16 bg-transparent text-right font-mono text-xs tabular-nums outline-none"
    />
  </label>
);

const SliderRow: React.FC<{
  label: string;
  min: number;
  max: number;
  value: number;
  suffix?: string;
  onChange: (v: number) => void;
}> = ({ label, min, max, value, suffix = '', onChange }) => (
  <div className="flex items-center gap-2">
    <span className="w-16 text-[11px] text-[#81798F] shrink-0">{label}</span>
    <input
      type="range"
      min={min}
      max={max}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      onPointerUp={() => useStudioStore.getState().commitHistory(`Adjust ${label}`)}
      className="studio-slider flex-1"
    />
    <span className="w-9 text-right font-mono text-[11px] tabular-nums">
      {value}
      {suffix}
    </span>
  </div>
);
