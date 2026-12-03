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
