import React, { useRef, useState } from 'react';
import { History, Layers, Palette, SlidersHorizontal } from 'lucide-react';
import { useStudioStore, type RightPanelTab } from '../store/useStudioStore';
import { ColorStudioPanel } from './ColorStudioPanel';
import { HistoryPanel } from './HistoryPanel';
import { LayersPanel } from './LayersPanel';
import { PropertiesPanel } from './PropertiesPanel';

export const RightSidebar: React.FC = () => {
  const rightTab = useStudioStore((s) => s.rightTab);
  const [width, setWidth] = useState(288);
  const draggingRef = useRef(false);

  const startResize = (e: React.PointerEvent) => {
    e.preventDefault();
    draggingRef.current = true;
    const startX = e.clientX;
    const startW = width;

    const onMove = (ev: PointerEvent) => {
      if (!draggingRef.current) return;
      const delta = startX - ev.clientX;
      setWidth(Math.max(240, Math.min(440, startW + delta)));
    };
    const onUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const tabs: { id: RightPanelTab; label: string; icon: React.ReactNode }[] = [
    { id: 'layers', label: 'Layers', icon: <Layers className="h-3.5 w-3.5" /> },
    { id: 'properties', label: 'Inspect', icon: <SlidersHorizontal className="h-3.5 w-3.5" /> },
    { id: 'color', label: 'Color', icon: <Palette className="h-3.5 w-3.5" /> },
    { id: 'history', label: 'History', icon: <History className="h-3.5 w-3.5" /> },
  ];

  return (
    <aside
      style={{ width: `${width}px` }}
      className="relative flex shrink-0 flex-col border-l border-[#E8E1F0] bg-white"
    >
      {/* Left Resizable Drag Handle */}
      <div
        onPointerDown={startResize}
        title="Drag to resize panel"
        className="absolute -left-1 top-0 bottom-0 z-20 w-2 cursor-col-resize hover:bg-[#A78BFA]/30 transition-colors"
      />

      {/* Segmented Panel Tabs */}
      <div className="grid grid-cols-4 border-b border-[#E8E1F0] bg-[#FAF8FF] p-1 gap-1 shrink-0">
        {tabs.map((tab) => {
          const active = rightTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => useStudioStore.getState().setRightTab(tab.id)}
              className={`flex items-center justify-center gap-1 rounded py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-white text-[#7148C9] shadow-xs'
                  : 'text-[#81798F] hover:text-[#29243A]'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Panel Body */}
      <div className="min-h-0 flex-1 overflow-hidden">
        {rightTab === 'layers' && <LayersPanel />}
        {rightTab === 'properties' && <PropertiesPanel />}
        {rightTab === 'color' && <ColorStudioPanel />}
        {rightTab === 'history' && <HistoryPanel />}
      </div>
    </aside>
  );
};
