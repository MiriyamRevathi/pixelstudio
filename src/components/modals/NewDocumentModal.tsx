import React, { useState } from 'react';
import { ArrowLeftRight, X } from 'lucide-react';
import { DOCUMENT_PRESETS } from '../../documents/templates';
import { useStudioStore } from '../../store/useStudioStore';
import type { BackgroundType } from '../../types/document';

export const NewDocumentModal: React.FC = () => {
  const [name, setName] = useState('Untitled Design');
  const [width, setWidth] = useState(1080);
  const [height, setHeight] = useState(1080);
  const [dpi, setDpi] = useState(72);
  const [bgType, setBgType] = useState<BackgroundType>('solid');
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [aspectLock, setAspectLock] = useState<string>('free');

  const close = () => useStudioStore.getState().setActiveModal('none');

  const applyAspectRatio = (ratio: string) => {
    setAspectLock(ratio);
    if (ratio === '1:1') setHeight(width);
    else if (ratio === '4:3') setHeight(Math.round((width * 3) / 4));
    else if (ratio === '16:9') setHeight(Math.round((width * 9) / 16));
    else if (ratio === '3:4') setHeight(Math.round((width * 4) / 3));
    else if (ratio === '9:16') setHeight(Math.round((width * 16) / 9));
  };

  const swapOrientation = () => {
    setWidth(height);
    setHeight(width);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    useStudioStore.getState().createNewDocument({
      name,
      width,
      height,
      dpi,
      background: {
        type: bgType,
        color: bgColor,
        gradient:
          bgType === 'gradient'
            ? {
                type: 'linear',
                angle: 135,
                stops: [
                  { offset: 0, color: '#FAF8FF' },
                  { offset: 1, color: '#E9DEFF' },
                ],
              }
            : undefined,
      },
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#29243A]">Create New Document</h2>
          <button
            type="button"
            onClick={close}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF] hover:text-[#29243A]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleCreate} className="grid flex-1 grid-cols-1 md:grid-cols-5 overflow-y-auto">
          {/* Left Presets Column */}
          <div className="md:col-span-3 border-b md:border-b-0 md:border-r border-[#E8E1F0] bg-[#FAF8FF] p-4 space-y-2.5 overflow-y-auto">
            <div className="text-xs font-semibold text-[#81798F]">Canvas Presets</div>
            <div className="grid grid-cols-2 gap-2">
              {DOCUMENT_PRESETS.map((p) => {
                const selected = width === p.width && height === p.height;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => {
                      setName(p.name);
                      setWidth(p.width);
                      setHeight(p.height);
                      setDpi(p.dpi);
                      setAspectLock('free');
                    }}
                    className={`rounded-lg border p-2.5 text-left transition-colors ${
                      selected
                        ? 'border-[#7148C9] bg-[#F3EEFF]'
                        : 'border-[#E8E1F0] bg-white hover:border-[#A78BFA]'
                    }`}
                  >
                    <div className="text-xs font-semibold text-[#29243A] truncate">{p.name}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#7148C9] tabular-nums">
                      {p.width} × {p.height} px
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#81798F]">
                      {p.category} · {p.dpi} DPI
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Custom Dimensions Column */}
          <div className="md:col-span-2 p-4 space-y-4 text-xs">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#81798F]">Document Name</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-md border border-[#E8E1F0] bg-[#FAF8FF] px-2.5 py-1.5 text-xs text-[#29243A]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#81798F]">Dimensions (px)</span>
                <button
                  type="button"
                  onClick={swapOrientation}
                  className="flex items-center gap-1 text-[11px] font-medium text-[#7148C9] hover:underline"
                >
                  <ArrowLeftRight className="h-3 w-3" /> Swap Orientation
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label className="rounded-md border border-[#E8E1F0] bg-white px-2.5 py-1.5">
                  <span className="block text-[10px] text-[#81798F]">Width</span>
                  <input
                    type="number"
                    min={16}
                    max={8192}
                    value={width}
                    onChange={(e) => setWidth(Math.max(16, Number(e.target.value)))}
                    className="w-full bg-transparent font-mono text-xs tabular-nums outline-none"
                  />
                </label>
                <label className="rounded-md border border-[#E8E1F0] bg-white px-2.5 py-1.5">
                  <span className="block text-[10px] text-[#81798F]">Height</span>
                  <input
                    type="number"
                    min={16}
                    max={8192}
                    value={height}
                    onChange={(e) => setHeight(Math.max(16, Number(e.target.value)))}
                    className="w-full bg-transparent font-mono text-xs tabular-nums outline-none"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label>
                <span className="mb-1 block text-[11px] font-medium text-[#81798F]">Aspect Ratio</span>
                <select
                  value={aspectLock}
                  onChange={(e) => applyAspectRatio(e.target.value)}
                  className="w-full rounded-md border border-[#E8E1F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="free">Custom</option>
                  <option value="1:1">1:1 Square</option>
                  <option value="4:3">4:3 Landscape</option>
                  <option value="16:9">16:9 Wide</option>
                  <option value="3:4">3:4 Portrait</option>
                  <option value="9:16">9:16 Vertical</option>
                </select>
              </label>

              <label>
                <span className="mb-1 block text-[11px] font-medium text-[#81798F]">Resolution</span>
                <select
                  value={dpi}
                  onChange={(e) => setDpi(Number(e.target.value))}
                  className="w-full rounded-md border border-[#E8E1F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value={72}>72 DPI (Screen)</option>
                  <option value={144}>144 DPI (Retina)</option>
                  <option value={150}>150 DPI (Draft)</option>
                  <option value={300}>300 DPI (Print)</option>
                </select>
              </label>
            </div>

            <div className="space-y-2">
              <span className="block text-[11px] font-medium text-[#81798F]">Background</span>
              <div className="flex items-center gap-2">
                <select
                  value={bgType}
                  onChange={(e) => setBgType(e.target.value as BackgroundType)}
                  className="flex-1 rounded-md border border-[#E8E1F0] bg-white px-2 py-1.5 text-xs"
                >
                  <option value="solid">Solid Color</option>
                  <option value="transparent">Transparent</option>
                  <option value="gradient">Lavender Gradient</option>
                </select>
                {bgType === 'solid' && (
                  <input
                    type="color"
                    value={bgColor}
                    onChange={(e) => setBgColor(e.target.value)}
                    className="h-8 w-10 cursor-pointer rounded border border-[#E8E1F0]"
                  />
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E8E1F0]">
              <button
                type="button"
                onClick={close}
                className="rounded-md border border-[#E8E1F0] px-3.5 py-2 text-xs font-medium text-[#29243A] hover:bg-[#FAF8FF]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-md bg-[#7148C9] px-4 py-2 text-xs font-semibold text-white hover:bg-[#5A35AA]"
              >
                Create Canvas
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
