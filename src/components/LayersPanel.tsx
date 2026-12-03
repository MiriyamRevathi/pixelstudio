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
                .updateLayer(activeLayer.id, { opacity: Number(e.target.value) / 100 })
            }
            onPointerUp={() => useStudioStore.getState().commitHistory('Adjust Opacity')}
            className="studio-slider flex-1"
          />
          <span className="w-9 text-right font-mono text-[11px] text-[#29243A] tabular-nums">
            {Math.round((activeLayer?.opacity ?? 1) * 100)}%
          </span>
        </div>
      </div>

      {/* Layer Stack List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {displayRows.map(({ layer, actualIndex }) => {
          const isSelected = selectedLayerIds.includes(layer.id);
          const isActive = activeLayerId === layer.id;
          const isChild = layer.parentId !== null;
          const thumb = thumbnails[layer.id];

          return (
            <div
              key={layer.id}
              draggable
              onDragStart={() => setDragFromIdx(actualIndex)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (dragFromIdx !== null && dragFromIdx !== actualIndex) {
                  useStudioStore.getState().reorderLayer(dragFromIdx, actualIndex);
                }
                setDragFromIdx(null);
              }}
              onClick={(e) =>
                useStudioStore.getState().selectLayer(layer.id, e.shiftKey || e.ctrlKey || e.metaKey)
              }
              className={`group flex items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors cursor-pointer ${
                isChild ? 'ml-4' : ''
              } ${
                isActive
                  ? 'border-[#A78BFA] bg-[#F3EEFF] text-[#29243A]'
                  : isSelected
                    ? 'border-[#E8E1F0] bg-[#FAF8FF] text-[#29243A]'
                    : 'border-transparent hover:border-[#E8E1F0] hover:bg-[#FAF8FF]'
              }`}
            >
              {/* Visibility toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  useStudioStore.getState().toggleLayerVisibility(layer.id);
                }}
                title={layer.visible ? 'Hide Layer' : 'Show Layer'}
                className={`p-0.5 rounded hover:bg-[#E9DEFF] ${
                  layer.visible ? 'text-[#473E5C]' : 'text-[#C2B8D4]'
                }`}
              >
                {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              </button>

              {/* Thumbnail or Type Badge */}
              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded border border-[#E8E1F0] bg-white">
                {thumb ? (
                  <img
                    src={thumb}
                    alt={`${layer.name} preview`}
                    className="h-full w-full object-contain"
                  />
                ) : (
                  renderLayerIcon(layer)
                )}
              </div>

              {/* Layer Name + Type metadata */}
              <div className="min-w-0 flex-1">
                {renamingId === layer.id ? (
                  <input
                    autoFocus
                    value={renameDraft}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => setRenameDraft(e.target.value)}
                    onBlur={() => {
                      useStudioStore.getState().renameLayer(layer.id, renameDraft);
                      setRenamingId(null);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        useStudioStore.getState().renameLayer(layer.id, renameDraft);
                        setRenamingId(null);
                      }
                      if (e.key === 'Escape') setRenamingId(null);
                    }}
                    className="w-full rounded border border-[#7148C9] bg-white px-1 py-0.5 text-xs"
                  />
                ) : (
                  <div
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setRenamingId(layer.id);
                      setRenameDraft(layer.name);
                    }}
                    className="truncate font-medium text-[#29243A]"
                  >
                    {layer.name}
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-[10px] text-[#81798F]">
                  <span className="capitalize">{layer.type}</span>
                  <span>·</span>
                  <span className="tabular-nums">{Math.round(layer.opacity * 100)}%</span>
                </div>
              </div>

              {/* Lock toggle */}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  useStudioStore.getState().toggleLayerLock(layer.id);
                }}
                title={layer.locked ? 'Unlock Layer' : 'Lock Layer'}
                className={`p-0.5 rounded hover:bg-[#E9DEFF] ${
                  layer.locked ? 'text-[#7148C9]' : 'text-[#C2B8D4] opacity-0 group-hover:opacity-100'
                }`}
              >
                {layer.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
              </button>
            </div>
          );
        })}
      </div>

      {/* Bottom Layer Operations Bar */}
      <div className="flex flex-wrap items-center justify-between gap-1 border-t border-[#E8E1F0] bg-[#FAF8FF] px-2 py-2">
        <div className="flex items-center gap-1">
          <LayerActionBtn
            title="New Paint Layer"
            onClick={() => useStudioStore.getState().addRasterLayer()}
          >
            <Plus className="h-3.5 w-3.5" />
          </LayerActionBtn>
          <LayerActionBtn
            title="New Adjustment Layer"
            onClick={() => useStudioStore.getState().addAdjustmentLayer()}
          >
            <Sliders className="h-3.5 w-3.5" />
          </LayerActionBtn>
          <LayerActionBtn
            title="Group Selected Layers"
            onClick={() => useStudioStore.getState().groupSelectedLayers()}
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </LayerActionBtn>
          {activeLayer?.type === 'group' && (
            <LayerActionBtn
              title="Ungroup"
              onClick={() => useStudioStore.getState().ungroupLayer(activeLayer.id)}
            >
              <Layers className="h-3.5 w-3.5" />
            </LayerActionBtn>
          )}
          <LayerActionBtn
            title="Duplicate Layer"
            disabled={!activeLayerId}
            onClick={() => activeLayerId && useStudioStore.getState().duplicateLayer(activeLayerId)}
          >
            <Copy className="h-3.5 w-3.5" />
          </LayerActionBtn>
          <LayerActionBtn
            title="Merge Layer Down"
            disabled={!activeLayerId}
            onClick={() => activeLayerId && useStudioStore.getState().mergeLayerDown(activeLayerId)}
          >
            <Merge className="h-3.5 w-3.5" />
          </LayerActionBtn>
        </div>

        <div className="flex items-center gap-1">
          <LayerActionBtn
            title="Move Layer Up"
            disabled={!activeLayerId}
            onClick={() => activeLayerId && useStudioStore.getState().moveLayer(activeLayerId, 'up')}
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </LayerActionBtn>
          <LayerActionBtn
            title="Move Layer Down"
            disabled={!activeLayerId}
            onClick={() => activeLayerId && useStudioStore.getState().moveLayer(activeLayerId, 'down')}
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </LayerActionBtn>
          <LayerActionBtn
            title="Delete Layer"
            disabled={!activeLayerId || doc.layers.length <= 1}
            danger
            onClick={() => activeLayerId && useStudioStore.getState().deleteLayer(activeLayerId)}
          >
            <Trash2 className="h-3.5 w-3.5" />
          </LayerActionBtn>
        </div>
      </div>
    </div>
  );
};

const LayerActionBtn: React.FC<{
  title: string;
  disabled?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ title, disabled, danger, onClick, children }) => (
  <button
    type="button"
    title={title}
    disabled={disabled}
    onClick={onClick}
    className={`flex h-7 w-7 items-center justify-center rounded transition-colors disabled:opacity-35 ${
      danger
        ? 'text-[#C83E6B] hover:bg-[#F8DDF0]'
        : 'text-[#473E5C] hover:bg-[#E9DEFF] hover:text-[#7148C9]'
    }`}
  >
    {children}
  </button>
);
