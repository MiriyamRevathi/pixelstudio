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
