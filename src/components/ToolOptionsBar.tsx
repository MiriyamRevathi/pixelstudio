import React from 'react';
import {
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignStartVertical,
  FlipHorizontal2,
  FlipVertical2,
  RotateCw,
  Sliders,
} from 'lucide-react';
import { isDrawingTool } from '../drawing/brushEngine';
import { useStudioStore } from '../store/useStudioStore';
import { LOCAL_FONT_FAMILIES } from '../typography/textUtils';

export const ToolOptionsBar: React.FC = () => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const brush = useStudioStore((s) => s.brushSettings);
  const shape = useStudioStore((s) => s.shapeSettings);
  const text = useStudioStore((s) => s.textSettings);
  const selection = useStudioStore((s) => s.selection);
  const primaryColor = useStudioStore((s) => s.primaryColor);

  const isShape =
    activeTool === 'rect' ||
    activeTool === 'ellipse' ||
    activeTool === 'polygon' ||
    activeTool === 'line' ||
    activeTool === 'pen';

  const isSelect =
    activeTool === 'select-rect' ||
    activeTool === 'select-ellipse' ||
    activeTool === 'select-lasso';

  return (
    <div className="flex h-10 shrink-0 items-center justify-between gap-4 border-b border-[#E8E1F0] bg-[#FAF8FF] px-3 overflow-x-auto">
      <div className="flex items-center gap-4 text-xs text-[#29243A]">
        {isDrawingTool(activeTool) && (
          <>
            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#81798F]">Size</span>
              <input
                type="range"
                min={1}
                max={200}
                value={brush.size}
                onChange={(e) => useStudioStore.getState().updateBrushSettings({ size: Number(e.target.value) })}
                className="studio-slider w-24"
              />
              <span className="w-8 font-mono text-[11px] tabular-nums">{brush.size}px</span>
            </label>

            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#81798F]">Opacity</span>
              <input
                type="range"
                min={5}
                max={100}
                value={Math.round(brush.opacity * 100)}
                onChange={(e) =>
                  useStudioStore.getState().updateBrushSettings({ opacity: Number(e.target.value) / 100 })
                }
                className="studio-slider w-20"
              />
              <span className="w-8 font-mono text-[11px] tabular-nums">{Math.round(brush.opacity * 100)}%</span>
            </label>

            <label className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#81798F]">Hardness</span>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(brush.hardness * 100)}
                onChange={(e) =>
                  useStudioStore.getState().updateBrushSettings({ hardness: Number(e.target.value) / 100 })
                }
                className="studio-slider w-20"
              />
              <span className="w-8 font-mono text-[11px] tabular-nums">{Math.round(brush.hardness * 100)}%</span>
            </label>

            <label className="hidden xl:flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#81798F]">Flow</span>
              <input
                type="range"
                min={10}
                max={100}
                value={Math.round(brush.flow * 100)}
                onChange={(e) =>
                  useStudioStore.getState().updateBrushSettings({ flow: Number(e.target.value) / 100 })
                }
                className="studio-slider w-16"
              />
              <span className="w-8 font-mono text-[11px] tabular-nums">{Math.round(brush.flow * 100)}%</span>
            </label>

            <label className="hidden lg:flex items-center gap-2 whitespace-nowrap">
              <span className="text-[#81798F]">Smoothing</span>
              <input
                type="range"
                min={0}
                max={85}
                value={Math.round(brush.smoothing * 100)}
                onChange={(e) =>
                  useStudioStore.getState().updateBrushSettings({ smoothing: Number(e.target.value) / 100 })
                }
                className="studio-slider w-16"
              />
              <span className="w-7 font-mono text-[11px] tabular-nums">{Math.round(brush.smoothing * 100)}%</span>
            </label>

            <label className="hidden 2xl:flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
              <input
                type="checkbox"
                checked={brush.pressureSize}
                onChange={(e) =>
                  useStudioStore.getState().updateBrushSettings({ pressureSize: e.target.checked })
                }
                className="accent-[#7148C9]"
              />
              <span className="text-[#81798F]">Stylus Pressure</span>
            </label>
          </>
        )}

        {isShape && (
          <>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#81798F]">Fill</span>
              <select
                value={shape.fillType}
                onChange={(e) =>
                  useStudioStore
                    .getState()
                    .updateShapeSettings({ fillType: e.target.value as 'none' | 'solid' | 'gradient' })
                }
                className="rounded border border-[#E8E1F0] bg-white px-2 py-0.5 text-xs"
              >
                <option value="solid">Solid</option>
                <option value="gradient">Gradient</option>
                <option value="none">None</option>
              </select>
              {shape.fillType === 'solid' && (
                <input
                  type="color"
                  value={shape.fillColor}
                  onChange={(e) => useStudioStore.getState().updateShapeSettings({ fillColor: e.target.value })}
                  className="h-5 w-6 cursor-pointer rounded border border-[#E8E1F0] bg-white"
                />
              )}
            </label>

            <label className="flex items-center gap-1.5 whitespace-nowrap cursor-pointer">
              <input
                type="checkbox"
                checked={shape.strokeEnabled}
                onChange={(e) =>
                  useStudioStore.getState().updateShapeSettings({ strokeEnabled: e.target.checked })
                }
                className="accent-[#7148C9]"
              />
              <span className="text-[#81798F]">Stroke</span>
              <input
                type="color"
                value={shape.strokeColor}
                onChange={(e) => useStudioStore.getState().updateShapeSettings({ strokeColor: e.target.value })}
                className="h-5 w-6 cursor-pointer rounded border border-[#E8E1F0] bg-white"
              />
              <input
                type="number"
                min={1}
                max={80}
                value={shape.strokeWidth}
                onChange={(e) =>
                  useStudioStore.getState().updateShapeSettings({ strokeWidth: Math.max(1, Number(e.target.value)) })
                }
                className="w-12 rounded border border-[#E8E1F0] bg-white px-1.5 py-0.5 font-mono text-xs tabular-nums"
              />
            </label>

            {activeTool === 'rect' && (
              <label className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-[#81798F]">Radius</span>
                <input
                  type="number"
                  min={0}
                  max={240}
                  value={shape.cornerRadius}
                  onChange={(e) =>
                    useStudioStore
                      .getState()
                      .updateShapeSettings({ cornerRadius: Math.max(0, Number(e.target.value)) })
                  }
                  className="w-14 rounded border border-[#E8E1F0] bg-white px-1.5 py-0.5 font-mono text-xs tabular-nums"
                />
              </label>
            )}

            {activeTool === 'polygon' && (
              <label className="flex items-center gap-1.5 whitespace-nowrap">
                <span className="text-[#81798F]">Sides</span>
                <input
                  type="number"
                  min={3}
                  max={16}
                  value={shape.polygonSides}
                  onChange={(e) =>
                    useStudioStore
                      .getState()
                      .updateShapeSettings({ polygonSides: Math.max(3, Math.min(16, Number(e.target.value))) })
                  }
                  className="w-12 rounded border border-[#E8E1F0] bg-white px-1.5 py-0.5 font-mono text-xs tabular-nums"
                />
              </label>
            )}
          </>
        )}

        {activeTool === 'text' && (
          <>
            <select
              value={text.fontFamily}
              onChange={(e) => useStudioStore.getState().updateTextSettings({ fontFamily: e.target.value })}
              className="rounded border border-[#E8E1F0] bg-white px-2 py-1 text-xs"
            >
              {LOCAL_FONT_FAMILIES.map((f) => (
                <option key={f.label} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              <span className="text-[#81798F]">Size</span>
              <input
                type="number"
                min={8}
                max={360}
                value={text.fontSize}
                onChange={(e) =>
                  useStudioStore.getState().updateTextSettings({ fontSize: Math.max(8, Number(e.target.value)) })
                }
                className="w-14 rounded border border-[#E8E1F0] bg-white px-1.5 py-0.5 font-mono text-xs tabular-nums"
              />
            </label>
            <select
              value={text.fontWeight}
              onChange={(e) => useStudioStore.getState().updateTextSettings({ fontWeight: Number(e.target.value) })}
              className="rounded border border-[#E8E1F0] bg-white px-2 py-0.5 text-xs"
            >
              <option value={400}>Regular</option>
              <option value={500}>Medium</option>
              <option value={600}>SemiBold</option>
              <option value={700}>Bold</option>
              <option value={800}>ExtraBold</option>
            </select>
            <span className="text-[#81798F] whitespace-nowrap">Click canvas to add text</span>
          </>
        )}
