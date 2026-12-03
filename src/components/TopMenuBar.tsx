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
