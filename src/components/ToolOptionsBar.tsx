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

        {activeTool === 'move' && (
          <div className="flex items-center gap-1">
            <span className="mr-1 text-[#81798F] whitespace-nowrap">Transform</span>
            <SmallIconBtn title="Flip Horizontal" onClick={() => useStudioStore.getState().flipActiveLayer('horizontal')}>
              <FlipHorizontal2 className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Flip Vertical" onClick={() => useStudioStore.getState().flipActiveLayer('vertical')}>
              <FlipVertical2 className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Rotate 90° Clockwise" onClick={() => useStudioStore.getState().rotateActiveLayer(90)}>
              <RotateCw className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <div className="mx-1.5 h-4 w-px bg-[#E8E1F0]" />
            <span className="mr-1 text-[#81798F] whitespace-nowrap">Align</span>
            <SmallIconBtn title="Align Left" onClick={() => useStudioStore.getState().alignActiveLayer('left')}>
              <AlignStartVertical className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Center Horizontal" onClick={() => useStudioStore.getState().alignActiveLayer('center-h')}>
              <AlignCenterVertical className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Align Right" onClick={() => useStudioStore.getState().alignActiveLayer('right')}>
              <AlignEndVertical className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Align Top" onClick={() => useStudioStore.getState().alignActiveLayer('top')}>
              <AlignStartHorizontal className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Center Vertical" onClick={() => useStudioStore.getState().alignActiveLayer('center-v')}>
              <AlignCenterHorizontal className="h-3.5 w-3.5" />
            </SmallIconBtn>
            <SmallIconBtn title="Align Bottom" onClick={() => useStudioStore.getState().alignActiveLayer('bottom')}>
              <AlignEndHorizontal className="h-3.5 w-3.5" />
            </SmallIconBtn>
          </div>
        )}

        {isSelect && (
          <div className="flex items-center gap-2">
            <span className="text-[#81798F] whitespace-nowrap">
              {selection
                ? `${selection.width} × ${selection.height} px${selection.inverted ? ' (Inverted)' : ''}`
                : 'Drag on canvas to create selection'}
            </span>
            {selection && (
              <>
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().invertActiveSelection()}
                  className="rounded border border-[#E8E1F0] bg-white px-2 py-0.5 text-xs hover:bg-[#F3EEFF] whitespace-nowrap"
                >
                  Invert
                </button>
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().fillSelectedPixels(primaryColor)}
                  className="rounded border border-[#E8E1F0] bg-white px-2 py-0.5 text-xs hover:bg-[#F3EEFF] whitespace-nowrap"
                >
                  Fill
                </button>
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().clearSelectedPixels()}
                  className="rounded border border-[#E8E1F0] bg-white px-2 py-0.5 text-xs hover:bg-[#F3EEFF] whitespace-nowrap"
                >
                  Clear Pixels
                </button>
                <button
                  type="button"
                  onClick={() => useStudioStore.getState().clearSelection()}
                  className="rounded bg-[#E9DEFF] px-2 py-0.5 text-xs font-medium text-[#7148C9] hover:bg-[#DDD0FE] whitespace-nowrap"
                >
                  Deselect
                </button>
              </>
            )}
          </div>
        )}

        {activeTool === 'node-edit' && (
          <span className="text-[#81798F] whitespace-nowrap">
            Drag white anchor circles on any active Vector Polygon, Path, or Line layer to reshape geometry.
          </span>
        )}
        {activeTool === 'eyedropper' && (
          <span className="text-[#81798F] whitespace-nowrap">
            Click anywhere on the canvas to sample a color into your primary swatch.
          </span>
        )}
        {activeTool === 'hand' && (
          <span className="text-[#81798F] whitespace-nowrap">
            Drag to pan around the workspace. Hold Spacebar with any tool to pan temporarily.
          </span>
        )}
        {activeTool === 'zoom' && (
          <span className="text-[#81798F] whitespace-nowrap">
            Click to zoom in, Alt+Click to zoom out, or use Ctrl/Cmd + Scroll wheel.
          </span>
        )}
        {activeTool === 'crop' && (
          <span className="text-[#81798F] whitespace-nowrap">
            Drag handles to frame the crop area, then click Apply Crop below the canvas.
          </span>
        )}
      </div>

      {/* Right Shortcut to Effects Studio */}
      <button
        type="button"
        onClick={() => useStudioStore.getState().setActiveModal('effects')}
        className="flex items-center gap-1.5 rounded-md border border-[#E8E1F0] bg-white px-2.5 py-1 text-xs font-medium text-[#7148C9] hover:bg-[#F3EEFF] transition-colors shrink-0 whitespace-nowrap"
      >
        <Sliders className="h-3.5 w-3.5" />
        Effects Studio
      </button>
    </div>
  );
};

const SmallIconBtn: React.FC<{ title: string; onClick: () => void; children: React.ReactNode }> = ({
  title,
  onClick,
  children,
}) => (
  <button
    type="button"
    title={title}
    onClick={onClick}
    className="flex h-6 w-6 items-center justify-center rounded text-[#29243A] hover:bg-[#E9DEFF] hover:text-[#7148C9] transition-colors"
  >
    {children}
  </button>
);
