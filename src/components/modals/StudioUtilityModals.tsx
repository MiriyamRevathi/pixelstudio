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
            </div>
            <div className="flex items-center justify-between">
              <span>Grid Spacing (px)</span>
              <input
                type="number"
                min={8}
                max={256}
                value={prefs.gridSize}
                onChange={(e) => update({ gridSize: Math.max(8, Number(e.target.value)) })}
                className="w-20 rounded border border-[#E8E1F0] px-2 py-1 text-right font-mono tabular-nums"
              />
            </div>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Snap to Grid</span>
              <input
                type="checkbox"
                checked={prefs.snapToGrid}
                onChange={(e) => update({ snapToGrid: e.target.checked })}
                className="accent-[#7148C9]"
              />
            </label>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Snap to Guides & Edges</span>
              <input
                type="checkbox"
                checked={prefs.snapToGuides}
                onChange={(e) => update({ snapToGuides: e.target.checked, snapToEdges: e.target.checked })}
                className="accent-[#7148C9]"
              />
            </label>
          </div>

          <div className="space-y-2 border-t border-[#E8E1F0] pt-3">
            <div className="text-[11px] font-semibold text-[#81798F]">Autosave & Memory</div>
            <label className="flex items-center justify-between cursor-pointer">
              <span>Enable Local Autosave (IndexedDB)</span>
              <input
                type="checkbox"
                checked={prefs.autosaveEnabled}
                onChange={(e) => update({ autosaveEnabled: e.target.checked })}
                className="accent-[#7148C9]"
              />
            </label>
            <div className="flex items-center justify-between">
              <span>Autosave Interval (seconds)</span>
              <input
                type="number"
                min={10}
                max={300}
                value={prefs.autosaveIntervalSec}
                onChange={(e) =>
                  update({ autosaveIntervalSec: Math.max(10, Number(e.target.value)) })
                }
                className="w-20 rounded border border-[#E8E1F0] px-2 py-1 text-right font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-2 border-t border-[#E8E1F0] pt-3">
            <div className="text-[11px] font-semibold text-[#81798F]">Local Storage Management</div>
            <div className="flex items-center justify-between rounded-md bg-[#FAF8FF] p-2.5 border border-[#E8E1F0]">
              <div className="tabular-nums">
                <div className="font-medium">
                  {usage.projectCount} projects · {usage.assetCount} assets
                </div>
                <div className="text-[11px] text-[#81798F]">
                  Est. storage: {(usage.estimatedBytes / (1024 * 1024)).toFixed(2)} MB
                </div>
              </div>
              <button
                type="button"
                onClick={async () => {
                  await clearAllStorageDb();
                  await useStudioStore.getState().initFromStorage();
                  setUsage({ projectCount: 0, assetCount: 0, estimatedBytes: 0 });
                  useStudioStore.getState().setToast('Local storage cleared');
                }}
                className="flex items-center gap-1 rounded border border-[#F8DDF0] bg-white px-2.5 py-1.5 text-[11px] font-medium text-[#C83E6B] hover:bg-[#F8DDF0]"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear Data
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const ShortcutsModal: React.FC = () => {
  const shortcuts: [string, string][] = [
    ['V', 'Move & Transform Tool'],
    ['B', 'Round Brush Tool'],
    ['N', 'Crisp Pencil Tool'],
    ['E', 'Eraser Tool'],
    ['M / L', 'Rectangle Select / Freehand Lasso'],
    ['C', 'Crop Canvas'],
    ['R / O', 'Rectangle / Ellipse Vector Shape'],
    ['P / A', 'Pen Path Tool / Edit Vector Nodes'],
    ['T', 'Typography Tool'],
    ['I', 'Eyedropper Color Sampler'],
    ['H / Space', 'Hand Pan Tool (Hold Space anytime)'],
    ['Z', 'Zoom Tool'],
    ['[ / ]', 'Decrease / Increase Brush Size'],
    ['X', 'Swap Primary & Secondary Colors'],
    ['Ctrl/Cmd + Z', 'Undo'],
    ['Ctrl/Cmd + Shift + Z', 'Redo'],
    ['Ctrl/Cmd + S', 'Save Project Locally'],
    ['Ctrl/Cmd + E', 'Open Export Center'],
    ['Ctrl/Cmd + D', 'Deselect Selection'],
    ['Ctrl/Cmd + 0 / 1', 'Fit Canvas / Actual Size (100%)'],
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4">
      <div className="flex max-h-[82vh] w-full max-w-md flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#29243A]">Keyboard Shortcuts</h2>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto divide-y divide-[#F1EDF8] px-5 py-2 text-xs">
          {shortcuts.map(([key, desc]) => (
            <div key={key} className="flex items-center justify-between py-2">
              <span className="text-[#473E5C]">{desc}</span>
              <kbd className="rounded border border-[#E8E1F0] bg-[#FAF8FF] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#7148C9]">
                {key}
              </kbd>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const UnsavedGuardModal: React.FC = () => {
  const guard = useStudioStore((s) => s.pendingGuard);
  if (!guard) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/45 p-4">
      <div className="w-full max-w-sm rounded-xl border border-[#E8E1F0] bg-white p-5 shadow-xl space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-[#29243A]">{guard.title}</h3>
          <p className="mt-1 text-xs text-[#81798F]">{guard.message}</p>
        </div>
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => useStudioStore.getState().clearPendingGuard()}
            className="rounded-md border border-[#E8E1F0] px-3 py-1.5 text-xs font-medium text-[#29243A] hover:bg-[#FAF8FF]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={guard.onDiscard}
            className="rounded-md border border-[#F8DDF0] bg-[#FAF8FF] px-3 py-1.5 text-xs font-medium text-[#C83E6B] hover:bg-[#F8DDF0]"
          >
            Discard
          </button>
          <button
            type="button"
            onClick={async () => {
              await useStudioStore.getState().saveCurrentProject();
              guard.onDiscard();
            }}
            className="rounded-md bg-[#7148C9] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#5A35AA]"
          >
            Save & Continue
          </button>
        </div>
      </div>
    </div>
  );
};
