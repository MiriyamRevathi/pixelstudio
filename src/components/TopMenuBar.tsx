import React, { useEffect, useRef, useState } from 'react';
import {
  Download,
  FolderOpen,
  Home,
  Maximize2,
  Minimize2,
  Redo2,
  Save,
  Send,
  Undo2,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

type MenuKey = 'file' | 'edit' | 'layer' | 'view' | 'studio' | null;

export const TopMenuBar: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const isDirty = useStudioStore((s) => s.isDirty);
  const history = useStudioStore((s) => s.history);
  const preferences = useStudioStore((s) => s.preferences);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);
  const selection = useStudioStore((s) => s.selection);
  const isFullscreen = useStudioStore((s) => s.isFullscreen);

  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState('');
  const menuRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const svgInputRef = useRef<HTMLInputElement>(null);
  const projectInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    window.addEventListener('mousedown', close);
    return () => window.removeEventListener('mousedown', close);
  }, []);

  if (!doc) return null;

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  const handleImageFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        void useStudioStore
          .getState()
          .addImageLayerFromDataUrl(dataUrl, img.naturalWidth, img.naturalHeight, file.name.replace(/\.[^.]+$/, ''));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleSvgFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      useStudioStore.getState().importSvgToLayers(String(reader.result || ''));
    };
    reader.readAsText(file);
  };

  const handleProjectFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      void useStudioStore
        .getState()
        .importProjectJson(String(reader.result || ''))
        .catch(() => {
          useStudioStore.getState().setToast('Could not parse project file.');
        });
    };
    reader.readAsText(file);
  };

  const runAction = (fn: () => void) => {
    setOpenMenu(null);
    fn();
  };

  return (
    <header className="flex h-11 shrink-0 items-center justify-between gap-4 border-b border-[#E8E1F0] bg-white px-3">
      {/* Hidden File Inputs */}
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImageFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={svgInputRef}
        type="file"
        accept="image/svg+xml,.svg"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleSvgFile(f);
          e.target.value = '';
        }}
      />
      <input
        ref={projectInputRef}
        type="file"
        accept=".json,.pxstudio.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleProjectFile(f);
          e.target.value = '';
        }}
      />

      {/* Left Zone: Home + Brand + Application Menus */}
      <div className="flex items-center gap-2 min-w-0" ref={menuRef}>
        <button
          type="button"
          onClick={() =>
            useStudioStore
              .getState()
              .requestGuardedAction(
                'Return to Creative Home?',
                'You have unsaved changes in your current document. Save before leaving or discard changes.',
                () => useStudioStore.getState().setView('home')
              )
          }
          title="Creative Home"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#7148C9] hover:bg-[#F3EEFF] transition-colors shrink-0"
        >
          <Home className="h-4 w-4" />
        </button>

        <span className="text-sm font-extrabold tracking-tight bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A] bg-clip-text text-transparent whitespace-nowrap shrink-0 pr-2 border-r border-[#E8DDF5]">
          PixelStudio
        </span>

        {/* Compact Menu Bar */}
        <nav className="hidden md:flex items-center gap-0.5 text-xs font-medium text-[#29243A]">
          {(
            [
              ['file', 'File'],
              ['edit', 'Edit'],
              ['layer', 'Layer'],
              ['view', 'View'],
              ['studio', 'Studio'],
            ] as const
          ).map(([key, label]) => (
            <div key={key} className="relative">
              <button
                type="button"
                onClick={() => setOpenMenu(openMenu === key ? null : key)}
                className={`rounded px-2.5 py-1 transition-colors whitespace-nowrap ${
                  openMenu === key ? 'bg-[#E9DEFF] text-[#7148C9]' : 'hover:bg-[#FAF8FF]'
                }`}
              >
                {label}
              </button>

              {openMenu === key && (
                <div className="absolute left-0 top-full z-50 mt-1 w-56 rounded-lg border border-[#E8E1F0] bg-white py-1.5 shadow-lg">
                  {key === 'file' && (
                    <>
                      <MenuItem label="New Document..." shortcut="Ctrl+N" onClick={() => runAction(() => useStudioStore.getState().setActiveModal('new-doc'))} />
                      <MenuItem label="Browse Templates..." onClick={() => runAction(() => useStudioStore.getState().setActiveModal('templates'))} />
                      <MenuItem label="Save Project Locally" shortcut="Ctrl+S" onClick={() => runAction(() => void useStudioStore.getState().saveCurrentProject())} />
                      <MenuDivider />
                      <MenuItem label="Import Image Layer..." onClick={() => runAction(() => imageInputRef.current?.click())} />
                      <MenuItem label="Import SVG Vectors..." onClick={() => runAction(() => svgInputRef.current?.click())} />
                      <MenuItem label="Open .pxstudio.json..." onClick={() => runAction(() => projectInputRef.current?.click())} />
                      <MenuDivider />
                      <MenuItem label="Export Center..." shortcut="Ctrl+E" onClick={() => runAction(() => useStudioStore.getState().setActiveModal('export'))} />
                    </>
                  )}
                  {key === 'edit' && (
                    <>
                      <MenuItem label="Undo" shortcut="Ctrl+Z" disabled={!canUndo} onClick={() => runAction(() => void useStudioStore.getState().undo())} />
                      <MenuItem label="Redo" shortcut="Ctrl+Y" disabled={!canRedo} onClick={() => runAction(() => void useStudioStore.getState().redo())} />
                      <MenuDivider />
                      <MenuItem label="Fill Selection with Primary" onClick={() => runAction(() => useStudioStore.getState().fillSelectedPixels(useStudioStore.getState().primaryColor))} />
                      <MenuItem label="Clear Selection Pixels" disabled={!selection} onClick={() => runAction(() => useStudioStore.getState().clearSelectedPixels())} />
                      <MenuItem label="Invert Selection" disabled={!selection} onClick={() => runAction(() => useStudioStore.getState().invertActiveSelection())} />
                      <MenuItem label="Deselect" shortcut="Ctrl+D" disabled={!selection} onClick={() => runAction(() => useStudioStore.getState().clearSelection())} />
                      <MenuDivider />
                      <MenuItem label="Flip Layer Horizontal" onClick={() => runAction(() => useStudioStore.getState().flipActiveLayer('horizontal'))} />
                      <MenuItem label="Flip Layer Vertical" onClick={() => runAction(() => useStudioStore.getState().flipActiveLayer('vertical'))} />
                      <MenuItem label="Rotate Layer 90° CW" onClick={() => runAction(() => useStudioStore.getState().rotateActiveLayer(90))} />
                    </>
                  )}
                  {key === 'layer' && (
                    <>
                      <MenuItem label="New Paint Layer" onClick={() => runAction(() => useStudioStore.getState().addRasterLayer())} />
                      <MenuItem label="New Text Layer" onClick={() => runAction(() => useStudioStore.getState().addTextLayer(doc.width / 2 - 140, doc.height / 2 - 30, 'New Heading'))} />
                      <MenuItem label="New Adjustment Layer" onClick={() => runAction(() => useStudioStore.getState().addAdjustmentLayer('Color Adjustment'))} />
                      <MenuDivider />
                      <MenuItem label="Duplicate Active Layer" disabled={!activeLayerId} onClick={() => runAction(() => activeLayerId && useStudioStore.getState().duplicateLayer(activeLayerId))} />
                      <MenuItem label="Group Selected Layers" onClick={() => runAction(() => useStudioStore.getState().groupSelectedLayers())} />
                      <MenuItem label="Merge Down" disabled={!activeLayerId} onClick={() => runAction(() => activeLayerId && useStudioStore.getState().mergeLayerDown(activeLayerId))} />
                      <MenuDivider />
                      <MenuItem label="Delete Active Layer" disabled={!activeLayerId} onClick={() => runAction(() => activeLayerId && useStudioStore.getState().deleteLayer(activeLayerId))} />
                    </>
                  )}
                  {key === 'view' && (
                    <>
                      <MenuItem label="Zoom In" shortcut="+" onClick={() => runAction(() => useStudioStore.getState().setZoom(useStudioStore.getState().zoom * 1.25))} />
                      <MenuItem label="Zoom Out" shortcut="-" onClick={() => runAction(() => useStudioStore.getState().setZoom(useStudioStore.getState().zoom / 1.25))} />
                      <MenuItem label="Fit Canvas to Screen" shortcut="Ctrl+0" onClick={() => runAction(() => useStudioStore.getState().resetViewport())} />
                      <MenuItem label="Actual Size (100%)" shortcut="Ctrl+1" onClick={() => runAction(() => useStudioStore.getState().setZoom(1))} />
                      <MenuDivider />
                      <MenuItem label={preferences.showGrid ? 'Hide Grid' : 'Show Grid'} onClick={() => runAction(() => useStudioStore.getState().updatePreferences({ showGrid: !preferences.showGrid }))} />
                      <MenuItem label={preferences.showRulers ? 'Hide Rulers' : 'Show Rulers'} onClick={() => runAction(() => useStudioStore.getState().updatePreferences({ showRulers: !preferences.showRulers }))} />
                      <MenuItem label={preferences.showGuides ? 'Hide Guides' : 'Show Guides'} onClick={() => runAction(() => useStudioStore.getState().updatePreferences({ showGuides: !preferences.showGuides }))} />
                      <MenuItem label="Clear All Guides" onClick={() => runAction(() => useStudioStore.getState().clearGuides())} />
                    </>
                  )}
                  {key === 'studio' && (
                    <>
                      <MenuItem label="Effects & Adjustments Studio..." onClick={() => runAction(() => useStudioStore.getState().setActiveModal('effects'))} />
                      <MenuItem label="Resize Canvas / Dimensions..." onClick={() => runAction(() => useStudioStore.getState().setActiveModal('resize-canvas'))} />
                      <MenuItem label="Asset Library..." onClick={() => runAction(() => useStudioStore.getState().setActiveModal('assets'))} />
                      <MenuDivider />
                      <MenuItem label="Keyboard Shortcuts" onClick={() => runAction(() => useStudioStore.getState().setActiveModal('shortcuts'))} />
                      <MenuItem label="Workspace Preferences..." onClick={() => runAction(() => useStudioStore.getState().setActiveModal('settings'))} />
                    </>
                  )}
                </div>
              )}
            </div>
          ))}
        </nav>
      </div>

      {/* Center Zone: Editable Document Title + Clean Unboxed State */}
      <div className="flex items-center gap-2 min-w-0">
        {editingTitle ? (
          <input
            autoFocus
            value={titleDraft}
            onChange={(e) => setTitleDraft(e.target.value)}
            onBlur={() => {
              useStudioStore.getState().renameDocument(titleDraft);
              setEditingTitle(false);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                useStudioStore.getState().renameDocument(titleDraft);
                setEditingTitle(false);
              }
              if (e.key === 'Escape') setEditingTitle(false);
            }}
            className="w-48 rounded border border-[#A78BFA] bg-[#FAF8FF] px-2 py-0.5 text-center text-xs font-semibold text-[#29243A]"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setTitleDraft(doc.name);
              setEditingTitle(true);
            }}
            title="Click to rename document"
            className="truncate max-w-[220px] rounded px-2 py-1 text-xs font-semibold text-[#29243A] hover:bg-[#FAF8FF]"
          >
            {doc.name}
          </button>
        )}
        <span className="hidden sm:inline text-[11px] text-[#81798F] tabular-nums whitespace-nowrap">
          {doc.width} × {doc.height} · {isDirty ? 'Unsaved' : 'Saved'}
        </span>
      </div>

      {/* Right Zone: Undo/Redo, Save, Assets, Fullscreen, Export */}
      <div className="flex items-center gap-1.5 shrink-0">
        <button
          type="button"
          onClick={() => void useStudioStore.getState().undo()}
          disabled={!canUndo}
          title="Undo (Ctrl+Z)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#29243A] hover:bg-[#F3EEFF] disabled:opacity-35 transition-colors"
        >
          <Undo2 className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => void useStudioStore.getState().redo()}
          disabled={!canRedo}
          title="Redo (Ctrl+Y)"
          className="flex h-7 w-7 items-center justify-center rounded-md text-[#29243A] hover:bg-[#F3EEFF] disabled:opacity-35 transition-colors"
        >
          <Redo2 className="h-4 w-4" />
        </button>

        <div className="mx-1 h-4 w-px bg-[#E8E1F0]" />

        <button
          type="button"
          onClick={() => useStudioStore.getState().setActiveModal('assets')}
          title="Asset Library"
          className="hidden lg:flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#29243A] hover:bg-[#F3EEFF] transition-colors whitespace-nowrap"
        >
          <FolderOpen className="h-3.5 w-3.5 text-[#7148C9]" />
          Assets
        </button>

        <button
          type="button"
          onClick={() => void useStudioStore.getState().saveCurrentProject()}
          title="Save Project (Ctrl+S)"
          className="flex items-center gap-1.5 rounded-md border border-[#E8E1F0] bg-[#FAF8FF] px-2.5 py-1 text-xs font-medium text-[#29243A] hover:bg-[#F3EEFF] transition-colors whitespace-nowrap"
        >
          <Save className="h-3.5 w-3.5 text-[#7148C9]" />
          Save
        </button>

        <button
          type="button"
          onClick={() => useStudioStore.getState().toggleFullscreen()}
          title="Toggle Fullscreen"
          className="hidden sm:flex h-7 w-7 items-center justify-center rounded-md text-[#81798F] hover:bg-[#F3EEFF] hover:text-[#29243A] transition-colors"
        >
          {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={() => useStudioStore.getState().setActiveModal('publish-post')}
          title="Publish Canvas to Creative Showcase"
          className="hidden sm:flex items-center gap-1.5 rounded-md border border-[#FBCFE8] bg-[#FFF0F7] px-2.5 py-1 text-xs font-semibold text-[#E11D74] hover:bg-[#FCE0F1] transition-colors whitespace-nowrap"
        >
          <Send className="h-3.5 w-3.5" />
          Publish
        </button>

        <button
          type="button"
          onClick={() => useStudioStore.getState().setActiveModal('export')}
          className="flex items-center gap-1.5 rounded-md bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap"
        >
          <Download className="h-3.5 w-3.5" />
          Export
        </button>
      </div>
    </header>
  );
};

const MenuItem: React.FC<{
  label: string;
  shortcut?: string;
  disabled?: boolean;
  onClick: () => void;
}> = ({ label, shortcut, disabled, onClick }) => (
  <button
    type="button"
    disabled={disabled}
    onClick={onClick}
    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#29243A] hover:bg-[#F3EEFF] hover:text-[#7148C9] disabled:opacity-40 disabled:hover:bg-transparent"
  >
    <span>{label}</span>
    {shortcut && <span className="font-mono text-[10px] text-[#81798F]">{shortcut}</span>}
  </button>
);

const MenuDivider: React.FC = () => <div className="my-1 h-px bg-[#E8E1F0]" />;
