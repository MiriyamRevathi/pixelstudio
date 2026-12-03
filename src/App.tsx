import React, { useEffect } from 'react';
import { CanvasWorkspace } from './components/CanvasWorkspace';
import { CreativeHome } from './components/CreativeHome';
import { LandingPage } from './components/LandingPage';
import { RightSidebar } from './components/RightSidebar';
import { StatusBar } from './components/StatusBar';
import { ToolOptionsBar } from './components/ToolOptionsBar';
import { ToolPalette } from './components/ToolPalette';
import { TopMenuBar } from './components/TopMenuBar';
import { AssetLibraryModal } from './components/modals/AssetLibraryModal';
import { AuthModal } from './components/modals/AuthModal';
import { EffectsStudioModal } from './components/modals/EffectsStudioModal';
import { ExportCenterModal } from './components/modals/ExportCenterModal';
import { NewDocumentModal } from './components/modals/NewDocumentModal';
import { PublishPostModal } from './components/modals/PublishPostModal';
import {
  ResizeCanvasModal,
  SettingsModal,
  ShortcutsModal,
  TemplatesModal,
  UnsavedGuardModal,
} from './components/modals/StudioUtilityModals';
import { useStudioStore } from './store/useStudioStore';
import type { ToolId } from './types/document';

const TOOL_SHORTCUT_MAP: Record<string, ToolId> = {
  v: 'move',
  m: 'select-rect',
  l: 'select-lasso',
  c: 'crop',
  b: 'brush',
  n: 'pencil',
  e: 'eraser',
  r: 'rect',
  o: 'ellipse',
  p: 'pen',
  a: 'node-edit',
  t: 'text',
  i: 'eyedropper',
  h: 'hand',
  z: 'zoom',
};

export default function App() {
  const view = useStudioStore((s) => s.view);
  const currentUser = useStudioStore((s) => s.currentUser);
  const doc = useStudioStore((s) => s.document);
  const activeModal = useStudioStore((s) => s.activeModal);
  const toastMessage = useStudioStore((s) => s.toastMessage);
  const isDirty = useStudioStore((s) => s.isDirty);
  const autosaveEnabled = useStudioStore((s) => s.preferences.autosaveEnabled);
  const autosaveIntervalSec = useStudioStore((s) => s.preferences.autosaveIntervalSec);

  // Hydrate IndexedDB projects, assets, preferences, and swatches on mount
  useEffect(() => {
    void useStudioStore.getState().initFromStorage();
  }, []);

  // Auto-dismiss transient toast notifications
  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => {
      useStudioStore.getState().setToast(null);
    }, 2800);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  // Local IndexedDB autosave interval
  useEffect(() => {
    if (!autosaveEnabled || view !== 'editor' || !doc) return;
    const interval = window.setInterval(() => {
      const state = useStudioStore.getState();
      if (state.isDirty && state.document) {
        void state.saveCurrentProject(true);
      }
    }, Math.max(10, autosaveIntervalSec) * 1000);
    return () => window.clearInterval(interval);
  }, [autosaveEnabled, autosaveIntervalSec, view, doc]);

  // Warn before tab close when unsaved changes exist
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [isDirty]);

  // Global keyboard shortcuts inside Editor
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLSelectElement ||
        target?.isContentEditable;

      const store = useStudioStore.getState();
      const mod = e.ctrlKey || e.metaKey;

      if (mod && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (store.document) void store.saveCurrentProject();
        return;
      }

      if (isTyping || store.view !== 'editor' || store.activeModal !== 'none') return;

      if (mod && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) void store.redo();
        else void store.undo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        void store.redo();
        return;
      }
      if (mod && e.key.toLowerCase() === 'e') {
        e.preventDefault();
        store.setActiveModal('export');
        return;
      }
      if (mod && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        store.setActiveModal('new-doc');
        return;
      }
      if (mod && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        store.clearSelection();
        return;
      }
      if (mod && e.key === '0') {
        e.preventDefault();
        store.resetViewport();
        return;
      }
      if (mod && e.key === '1') {
        e.preventDefault();
        store.setZoom(1);
        return;
      }

      if (!mod && !e.altKey) {
        const lower = e.key.toLowerCase();
        if (TOOL_SHORTCUT_MAP[lower]) {
          store.setActiveTool(TOOL_SHORTCUT_MAP[lower]);
          return;
        }
        if (lower === 'x') {
          store.swapColors();
          return;
        }
        if (e.key === '[') {
          store.updateBrushSettings({ size: Math.max(1, store.brushSettings.size - 4) });
          return;
        }
        if (e.key === ']') {
          store.updateBrushSettings({ size: Math.min(200, store.brushSettings.size + 4) });
          return;
        }
        if (e.key === '+' || e.key === '=') {
          store.setZoom(store.zoom * 1.2);
          return;
        }
        if (e.key === '-') {
          store.setZoom(store.zoom / 1.2);
          return;
        }
        if ((e.key === 'Delete' || e.key === 'Backspace') && store.selection) {
          e.preventDefault();
          store.clearSelectedPixels();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className="relative flex h-screen w-screen flex-col overflow-hidden bg-[#FCF9FF] text-[#1E1533]">
      {view === 'landing' || !currentUser ? (
        <LandingPage />
      ) : view === 'home' || !doc ? (
        <CreativeHome />
      ) : (
        <>
          <TopMenuBar />
          <ToolOptionsBar />
          <div className="flex min-h-0 flex-1 overflow-hidden">
            <ToolPalette />
            <CanvasWorkspace />
            <RightSidebar />
          </div>
          <StatusBar />
        </>
      )}

      {/* Active Modals */}
      {activeModal === 'new-doc' && <NewDocumentModal />}
      {activeModal === 'export' && <ExportCenterModal />}
      {activeModal === 'effects' && <EffectsStudioModal />}
      {activeModal === 'assets' && <AssetLibraryModal />}
      {activeModal === 'templates' && <TemplatesModal />}
      {activeModal === 'resize-canvas' && <ResizeCanvasModal />}
      {activeModal === 'settings' && <SettingsModal />}
      {activeModal === 'shortcuts' && <ShortcutsModal />}
      {activeModal === 'publish-post' && <PublishPostModal />}
      <AuthModal />
      <UnsavedGuardModal />

      {/* Transient Feedback Toast */}
      {toastMessage && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-10 left-1/2 z-[80] -translate-x-1/2 rounded-xl border border-[#C084FC] bg-gradient-to-r from-[#1E1533] to-[#4C1D95] px-4 py-2 text-xs font-semibold text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
