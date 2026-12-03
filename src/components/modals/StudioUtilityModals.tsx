import React, { useEffect, useState } from 'react';
import { Trash2, X } from 'lucide-react';
import { clearAllStorageDb, getStorageUsageSummary } from '../../documents/persistence';
import { STUDIO_TEMPLATES } from '../../documents/templates';
import { useStudioStore } from '../../store/useStudioStore';

export const TemplatesModal: React.FC = () => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#29243A]">Editable Templates Library</h2>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 overflow-y-auto p-4">
          {STUDIO_TEMPLATES.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() =>
                useStudioStore
                  .getState()
                  .requestGuardedAction(
                    'Open Template?',
                    'You have unsaved changes in your current document.',
                    () => useStudioStore.getState().openTemplate(tpl.id)
                  )
              }
              className="flex flex-col rounded-lg border border-[#E8E1F0] bg-[#FAF8FF] p-3 text-left hover:border-[#A78BFA] hover:bg-[#F3EEFF] transition-colors"
            >
              <div
                style={{
                  background: `linear-gradient(135deg, ${tpl.accentColor}, ${tpl.secondaryColor})`,
                }}
                className="mb-2.5 h-16 w-full rounded-md"
              />
              <div className="text-xs font-semibold text-[#29243A]">{tpl.name}</div>
              <div className="mt-0.5 font-mono text-[10px] text-[#81798F] tabular-nums">
                {tpl.category} · {tpl.width}×{tpl.height}
              </div>
              <p className="mt-1 text-[11px] text-[#81798F] line-clamp-2">{tpl.description}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export const ResizeCanvasModal: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const [w, setW] = useState(doc?.width ?? 1080);
  const [h, setH] = useState(doc?.height ?? 1080);
  const [scaleContent, setScaleContent] = useState(true);

  if (!doc) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4">
      <div className="w-full max-w-sm rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-4 py-3">
          <h2 className="text-sm font-semibold text-[#29243A]">Resize Canvas</h2>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            useStudioStore.getState().resizeDocument(w, h, scaleContent);
          }}
          className="p-4 space-y-4 text-xs"
        >
          <div className="grid grid-cols-2 gap-2.5">
            <label className="rounded-md border border-[#E8E1F0] px-2.5 py-1.5">
              <span className="block text-[10px] text-[#81798F]">Width (px)</span>
              <input
                type="number"
                min={16}
                max={8192}
                value={w}
                onChange={(e) => setW(Math.max(16, Number(e.target.value)))}
                className="w-full font-mono tabular-nums outline-none"
              />
            </label>
            <label className="rounded-md border border-[#E8E1F0] px-2.5 py-1.5">
              <span className="block text-[10px] text-[#81798F]">Height (px)</span>
              <input
                type="number"
                min={16}
                max={8192}
                value={h}
                onChange={(e) => setH(Math.max(16, Number(e.target.value)))}
                className="w-full font-mono tabular-nums outline-none"
              />
            </label>
          </div>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={scaleContent}
              onChange={(e) => setScaleContent(e.target.checked)}
              className="accent-[#7148C9]"
            />
            <span>Scale existing layers proportionally</span>
          </label>

          <div className="flex justify-end gap-2 pt-2 border-t border-[#E8E1F0]">
            <button
              type="button"
              onClick={() => useStudioStore.getState().setActiveModal('none')}
              className="rounded-md border border-[#E8E1F0] px-3 py-1.5 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-md bg-[#7148C9] px-4 py-1.5 font-semibold text-white hover:bg-[#5A35AA]"
            >
              Apply Size
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const SettingsModal: React.FC = () => {
  const prefs = useStudioStore((s) => s.preferences);
  const [usage, setUsage] = useState({ projectCount: 0, assetCount: 0, estimatedBytes: 0 });

  useEffect(() => {
    void getStorageUsageSummary().then(setUsage);
  }, []);

  const update = useStudioStore.getState().updatePreferences;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4">
      <div className="w-full max-w-md rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#29243A]">Workspace Preferences</h2>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs text-[#29243A]">
          <div className="space-y-2">
            <div className="text-[11px] font-semibold text-[#81798F]">Canvas & Guides</div>
            <div className="flex items-center justify-between">
              <span>Canvas Surroundings</span>
              <select
                value={prefs.canvasBackdrop}
                onChange={(e) =>
                  update({ canvasBackdrop: e.target.value as 'lavender' | 'light' | 'plum-dark' })
                }
                className="rounded border border-[#E8E1F0] bg-white px-2 py-1"
              >
                <option value="lavender">Lavender Studio (#F1EDF8)</option>
                <option value="light">Soft Lilac (#FAF8FF)</option>
                <option value="plum-dark">Deep Plum (#29243A)</option>
              </select>
