import React from 'react';
import {
  ArrowUpDown,
  Circle,
  Crop,
  Eraser,
  Feather,
  Hand,
  Hexagon,
  Lasso,
  Minus,
  MousePointer2,
  Paintbrush,
  PenTool,
  Pencil,
  Pipette,
  Search,
  Sparkles,
  Spline,
  Square,
  SquareDashed,
  CircleDashed,
  Type,
  Wand2,
} from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';
import type { ToolId } from '../types/document';

interface ToolItem {
  id: ToolId;
  label: string;
  shortcut?: string;
  icon: React.ReactNode;
}

const TOOL_GROUPS: ToolItem[][] = [
  [
    { id: 'move', label: 'Move & Transform', shortcut: 'V', icon: <MousePointer2 className="h-4 w-4" /> },
    { id: 'select-rect', label: 'Rectangle Select', shortcut: 'M', icon: <SquareDashed className="h-4 w-4" /> },
    { id: 'select-ellipse', label: 'Ellipse Select', icon: <CircleDashed className="h-4 w-4" /> },
    { id: 'select-lasso', label: 'Freehand Lasso', shortcut: 'L', icon: <Lasso className="h-4 w-4" /> },
    { id: 'crop', label: 'Crop Canvas', shortcut: 'C', icon: <Crop className="h-4 w-4" /> },
  ],
  [
    { id: 'brush', label: 'Round Brush', shortcut: 'B', icon: <Paintbrush className="h-4 w-4" /> },
    { id: 'soft-brush', label: 'Soft Airy Brush', icon: <Feather className="h-4 w-4" /> },
    { id: 'hard-brush', label: 'Hard Ink Brush', icon: <Wand2 className="h-4 w-4" /> },
    { id: 'pencil', label: 'Crisp Pencil', shortcut: 'N', icon: <Pencil className="h-4 w-4" /> },
    { id: 'airbrush', label: 'Airbrush Spray', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'eraser', label: 'Eraser', shortcut: 'E', icon: <Eraser className="h-4 w-4" /> },
  ],
  [
    { id: 'rect', label: 'Rectangle Shape', shortcut: 'R', icon: <Square className="h-4 w-4" /> },
    { id: 'ellipse', label: 'Ellipse Shape', shortcut: 'O', icon: <Circle className="h-4 w-4" /> },
    { id: 'polygon', label: 'Polygon Shape', icon: <Hexagon className="h-4 w-4" /> },
    { id: 'line', label: 'Line Tool', icon: <Minus className="h-4 w-4" /> },
    { id: 'pen', label: 'Vector Path Pen', shortcut: 'P', icon: <PenTool className="h-4 w-4" /> },
    { id: 'node-edit', label: 'Edit Vector Nodes', shortcut: 'A', icon: <Spline className="h-4 w-4" /> },
    { id: 'text', label: 'Typography Tool', shortcut: 'T', icon: <Type className="h-4 w-4" /> },
  ],
  [
    { id: 'eyedropper', label: 'Color Eyedropper', shortcut: 'I', icon: <Pipette className="h-4 w-4" /> },
    { id: 'hand', label: 'Pan Canvas (Space)', shortcut: 'H', icon: <Hand className="h-4 w-4" /> },
    { id: 'zoom', label: 'Zoom Tool', shortcut: 'Z', icon: <Search className="h-4 w-4" /> },
  ],
];

export const ToolPalette: React.FC = () => {
  const activeTool = useStudioStore((s) => s.activeTool);
  const primaryColor = useStudioStore((s) => s.primaryColor);
  const secondaryColor = useStudioStore((s) => s.secondaryColor);

  return (
    <aside className="flex w-12 shrink-0 flex-col items-center justify-between border-r border-[#E8E1F0] bg-white py-2 overflow-y-auto">
      <div className="flex flex-col items-center gap-1">
        {TOOL_GROUPS.map((group, gIdx) => (
          <React.Fragment key={gIdx}>
            {gIdx > 0 && <div className="my-1 h-px w-6 bg-[#E8E1F0]" />}
            {group.map((tool) => {
              const active = activeTool === tool.id;
              return (
                <button
                  key={tool.id}
                  type="button"
                  onClick={() => useStudioStore.getState().setActiveTool(tool.id)}
                  title={tool.shortcut ? `${tool.label} (${tool.shortcut})` : tool.label}
                  aria-label={tool.label}
                  className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
                    active
                      ? 'bg-gradient-to-br from-[#7C3AED] to-[#E11D74] text-white shadow-xs'
                      : 'text-[#473E5C] hover:bg-[#F5F0FF] hover:text-[#7C3AED]'
                  }`}
                >
                  {tool.icon}
                </button>
              );
            })}
          </React.Fragment>
        ))}
      </div>

      {/* Primary / Secondary Swatch Control */}
      <div className="mt-3 flex flex-col items-center gap-1.5 pt-2 border-t border-[#E8E1F0]">
        <div className="relative h-8 w-8">
          <button
            type="button"
            onClick={() => useStudioStore.getState().setRightTab('color')}
            title={`Secondary Color: ${secondaryColor}`}
            style={{ backgroundColor: secondaryColor }}
            className="absolute bottom-0 right-0 h-5 w-5 rounded border border-[#E8E1F0] shadow-xs"
          />
          <button
            type="button"
            onClick={() => useStudioStore.getState().setRightTab('color')}
            title={`Primary Color: ${primaryColor}`}
            style={{ backgroundColor: primaryColor }}
            className="absolute left-0 top-0 h-5 w-5 rounded border-2 border-white ring-1 ring-[#7148C9] shadow-xs"
          />
        </div>
        <button
          type="button"
          onClick={() => useStudioStore.getState().swapColors()}
          title="Swap Primary & Secondary Colors (X)"
          className="flex h-5 w-7 items-center justify-center rounded text-[#81798F] hover:bg-[#F3EEFF] hover:text-[#7148C9]"
        >
          <ArrowUpDown className="h-3 w-3" />
        </button>
      </div>
    </aside>
  );
};
