import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Eye,
  EyeOff,
  Folder,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Lock,
  Merge,
  Paintbrush,
  Plus,
  Shapes,
  Sliders,
  Trash2,
  Type,
  Unlock,
} from 'lucide-react';
import { renderLayerThumbnail } from '../canvas/renderer';
import { BLEND_MODE_OPTIONS } from '../layers/layerUtils';
import { useStudioStore } from '../store/useStudioStore';
import type { BlendMode, Layer } from '../types/document';

export const LayersPanel: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const activeLayerId = useStudioStore((s) => s.activeLayerId);
  const selectedLayerIds = useStudioStore((s) => s.selectedLayerIds);
  const renderVersion = useStudioStore((s) => s.renderVersion);

  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [dragFromIdx, setDragFromIdx] = useState<number | null>(null);

  const thumbnails = useMemo(() => {
    if (!doc) return {} as Record<string, string>;
    // renderVersion triggers fresh thumbnails after painting or transforms
    void renderVersion;
    const map: Record<string, string> = {};
    for (const l of doc.layers) {
      if (l.type !== 'group' && l.type !== 'adjustment') {
        map[l.id] = renderLayerThumbnail(l, doc.width, doc.height);
      }
    }
    return map;
  }, [doc, renderVersion]);

  if (!doc) return null;

  const activeLayer = doc.layers.find((l) => l.id === activeLayerId) ?? null;

  // Display top-to-bottom (reverse of bottom-to-top render order)
  const displayRows = [...doc.layers]
    .map((layer, actualIndex) => ({ layer, actualIndex }))
    .reverse();

  const renderLayerIcon = (layer: Layer) => {
    switch (layer.type) {
      case 'raster':
        return <Paintbrush className="h-3.5 w-3.5 text-[#7148C9]" />;
      case 'vector':
        return <Shapes className="h-3.5 w-3.5 text-[#9333EA]" />;
      case 'text':
        return <Type className="h-3.5 w-3.5 text-[#B8336A]" />;
      case 'image':
        return <ImageIcon className="h-3.5 w-3.5 text-[#7148C9]" />;
      case 'adjustment':
        return <Sliders className="h-3.5 w-3.5 text-[#A78BFA]" />;
      case 'group':
        return <Folder className="h-3.5 w-3.5 text-[#7148C9]" />;
    }
  };

  return (
    <div className="flex h-full flex-col">
      {/* Active Layer Blend Mode & Opacity */}
      <div className="border-b border-[#E8E1F0] bg-[#FAF8FF] p-3 space-y-2.5">
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[#81798F] w-12 shrink-0">Blend</span>
          <select
            disabled={!activeLayer}
            value={activeLayer?.blendMode ?? 'source-over'}
            onChange={(e) =>
              activeLayer &&
              useStudioStore
                .getState()
                .updateLayer(activeLayer.id, { blendMode: e.target.value as BlendMode }, 'Change Blend Mode')
            }
            className="flex-1 rounded border border-[#E8E1F0] bg-white px-2 py-1 text-xs text-[#29243A] disabled:opacity-50"
          >
            {BLEND_MODE_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-medium text-[#81798F] w-12 shrink-0">Opacity</span>
          <input
            type="range"
            min={0}
            max={100}
            disabled={!activeLayer}
            value={Math.round((activeLayer?.opacity ?? 1) * 100)}
            onChange={(e) =>
              activeLayer &&
              useStudioStore
                .getState()
