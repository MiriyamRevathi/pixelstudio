import React, { useMemo, useRef, useState } from 'react';
import { Folder, Plus, Trash2, Upload, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

const DEFAULT_FOLDERS = ['All', 'General', 'Photos', 'Textures', 'Graphics'];

export const AssetLibraryModal: React.FC = () => {
  const assets = useStudioStore((s) => s.assets);
  const doc = useStudioStore((s) => s.document);
  const [folder, setFolder] = useState('All');
  const [uploadFolder, setUploadFolder] = useState('General');
  const [search, setSearch] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const folders = useMemo(() => {
    const custom = Array.from(new Set(assets.map((a) => a.folder))).filter(
      (f) => !DEFAULT_FOLDERS.includes(f)
    );
    return [...DEFAULT_FOLDERS, ...custom];
  }, [assets]);

  const filtered = useMemo(() => {
    return assets.filter((a) => {
      const fMatch = folder === 'All' || a.folder === folder;
      const sMatch = !search.trim() || a.name.toLowerCase().includes(search.toLowerCase());
      return fMatch && sMatch;
    });
  }, [assets, folder, search]);

  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = String(reader.result || '');
        const img = new Image();
        img.onload = () => {
          void useStudioStore.getState().addAsset({
            name: file.name.replace(/\.[^.]+$/, ''),
            folder: uploadFolder,
            mimeType: file.type || 'image/png',
            width: img.naturalWidth,
            height: img.naturalHeight,
            dataUrl,
          });
        };
        img.src = dataUrl;
      };
      reader.readAsDataURL(file);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <input
          ref={inputRef}
          type="file"
          multiple
          accept="image/png,image/jpeg,image/webp,image/svg+xml"
          className="hidden"
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = '';
          }}
        />

        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-[#29243A]">Local Asset Library</h2>
            <p className="text-[11px] text-[#81798F]">
              Import and organize reusable graphics locally in IndexedDB.
            </p>
          </div>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 overflow-hidden">
          {/* Folders Sidebar */}
          <aside className="w-44 shrink-0 border-r border-[#E8E1F0] bg-[#FAF8FF] p-3 space-y-1">
            {folders.map((f) => (
              <button
                key={f}
                type="button"
                onClick={() => setFolder(f)}
                className={`flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                  folder === f
                    ? 'bg-[#E9DEFF] text-[#7148C9]'
                    : 'text-[#473E5C] hover:bg-white'
                }`}
              >
                <Folder className="h-3.5 w-3.5" />
                <span className="truncate">{f}</span>
              </button>
            ))}
          </aside>

          {/* Main Grid */}
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E1F0] p-3">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search assets..."
                className="w-56 rounded-md border border-[#E8E1F0] bg-[#FAF8FF] px-2.5 py-1.5 text-xs"
              />
              <div className="flex items-center gap-2">
                <select
                  value={uploadFolder}
                  onChange={(e) => setUploadFolder(e.target.value)}
                  className="rounded-md border border-[#E8E1F0] bg-white px-2 py-1.5 text-xs"
                >
                  {DEFAULT_FOLDERS.filter((f) => f !== 'All').map((f) => (
                    <option key={f} value={f}>
                      Folder: {f}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  className="flex items-center gap-1.5 rounded-md bg-[#7148C9] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#5A35AA]"
                >
                  <Upload className="h-3.5 w-3.5" /> Import Assets
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-4">
              {filtered.length === 0 ? (
                <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CEEA] text-center">
                  <Upload className="h-7 w-7 text-[#A78BFA]" />
                  <p className="mt-2 text-xs font-medium text-[#29243A]">No assets in this folder</p>
                  <p className="mt-0.5 text-[11px] text-[#81798F]">
                    Import PNG, JPEG, WebP, or SVG graphics to reuse across projects.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
                  {filtered.map((asset) => (
                    <div
                      key={asset.id}
                      className="group overflow-hidden rounded-lg border border-[#E8E1F0] bg-white"
                    >
                      <div className="checkerboard-bg flex h-28 items-center justify-center p-2">
                        <img
                          src={asset.dataUrl}
                          alt={asset.name}
                          className="max-h-full max-w-full object-contain"
                        />
                      </div>
                      <div className="p-2">
                        <div className="truncate text-xs font-medium text-[#29243A]">
                          {asset.name}
                        </div>
                        <div className="font-mono text-[10px] text-[#81798F] tabular-nums">
                          {asset.width} × {asset.height} · {asset.folder}
                        </div>
                        <div className="mt-2 flex items-center gap-1">
                          {doc && (
                            <button
                              type="button"
                              onClick={() => void useStudioStore.getState().placeAssetOnCanvas(asset)}
                              className="flex flex-1 items-center justify-center gap-1 rounded bg-[#F3EEFF] py-1 text-[11px] font-medium text-[#7148C9] hover:bg-[#E9DEFF]"
                            >
                              <Plus className="h-3 w-3" /> Place
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void useStudioStore.getState().removeAsset(asset.id)}
                            title="Delete Asset"
                            className="rounded p-1 text-[#81798F] hover:bg-[#F8DDF0] hover:text-[#C83E6B]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
