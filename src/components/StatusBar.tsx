import React from 'react';
import { Grid3X3, Magnet, Maximize, Minus, Plus, Ruler } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

export const StatusBar: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);
  const cursorPos = useStudioStore((s) => s.cursorPos);
  const zoom = useStudioStore((s) => s.zoom);
  const preferences = useStudioStore((s) => s.preferences);

  if (!doc) return null;

  const activeLayer = doc.layers.find((l) => l.id === activeLayerId);

  return (
    <footer className="flex h-7 shrink-0 items-center justify-between border-t border-[#E8E1F0] bg-white px-3 text-[11px] text-[#81798F]">
      <div className="flex items-center gap-3 min-w-0">
        <span className="font-mono tabular-nums text-[#29243A] whitespace-nowrap">
          {doc.width} × {doc.height} px · {doc.dpi} DPI
        </span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums whitespace-nowrap">
          {cursorPos ? `X ${cursorPos.x}, Y ${cursorPos.y}` : 'X —, Y —'}
        </span>
        {activeLayer && (
          <>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline truncate max-w-[180px] text-[#29243A]">
              Layer: {activeLayer.name}
            </span>
          </>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={() =>
            useStudioStore.getState().updatePreferences({ showGrid: !preferences.showGrid })
          }
          title="Toggle Grid"
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
            preferences.showGrid ? 'bg-[#E9DEFF] text-[#7148C9]' : 'hover:bg-[#FAF8FF]'
          }`}
        >
          <Grid3X3 className="h-3 w-3" />
          <span className="hidden md:inline">Grid</span>
        </button>

        <button
          type="button"
          onClick={() =>
            useStudioStore.getState().updatePreferences({ showRulers: !preferences.showRulers })
          }
          title="Toggle Rulers"
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
            preferences.showRulers ? 'bg-[#E9DEFF] text-[#7148C9]' : 'hover:bg-[#FAF8FF]'
          }`}
        >
          <Ruler className="h-3 w-3" />
          <span className="hidden md:inline">Rulers</span>
        </button>

        <button
          type="button"
          onClick={() =>
            useStudioStore.getState().updatePreferences({ snapToEdges: !preferences.snapToEdges })
          }
          title="Toggle Smart Snapping"
          className={`flex items-center gap-1 rounded px-1.5 py-0.5 transition-colors ${
            preferences.snapToEdges ? 'bg-[#E9DEFF] text-[#7148C9]' : 'hover:bg-[#FAF8FF]'
          }`}
        >
          <Magnet className="h-3 w-3" />
          <span className="hidden md:inline">Snap</span>
        </button>

        <div className="mx-1 h-3.5 w-px bg-[#E8E1F0]" />

        <button
          type="button"
          onClick={() => useStudioStore.getState().setZoom(zoom / 1.2)}
          title="Zoom Out"
          className="rounded p-0.5 hover:bg-[#F3EEFF] hover:text-[#7148C9]"
        >
          <Minus className="h-3 w-3" />
        </button>
        <input
          type="range"
          min={15}
          max={400}
          value={Math.round(zoom * 100)}
          onChange={(e) => useStudioStore.getState().setZoom(Number(e.target.value) / 100)}
          className="studio-slider w-20"
        />
        <button
          type="button"
          onClick={() => useStudioStore.getState().setZoom(zoom * 1.2)}
          title="Zoom In"
          className="rounded p-0.5 hover:bg-[#F3EEFF] hover:text-[#7148C9]"
        >
          <Plus className="h-3 w-3" />
        </button>
        <span className="w-10 text-right font-mono tabular-nums text-[#29243A]">
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          onClick={() => useStudioStore.getState().resetViewport()}
          title="Fit Canvas to Viewport"
          className="rounded p-0.5 hover:bg-[#F3EEFF] hover:text-[#7148C9]"
        >
          <Maximize className="h-3 w-3" />
        </button>
      </div>
    </footer>
  );
};
