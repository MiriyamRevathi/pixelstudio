import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Compass,
  Copy,
  FilePlus2,
  FolderOpen,
  ImagePlus,
  LayoutGrid,
  LogOut,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { renderDocumentThumbnail } from '../canvas/renderer';
import { DOCUMENT_PRESETS, STUDIO_TEMPLATES, type StudioTemplate } from '../documents/templates';
import { useStudioStore } from '../store/useStudioStore';

const TEMPLATE_CATEGORIES = [
  'All',
  'Social Media',
  'Posters',
  'Flyers',
  'Banners',
  'Logos',
  'Wallpapers',
  'Profile Graphics',
  'Illustrations',
  'Icons',
] as const;

export const CreativeHome: React.FC = () => {
  const recentProjects = useStudioStore((s) => s.recentProjects);
  const activeDoc = useStudioStore((s) => s.document);
  const currentUser = useStudioStore((s) => s.currentUser);
  const [section, setSection] = useState<'overview' | 'projects' | 'templates'>('overview');
  const [templateCat, setTemplateCat] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [templateThumbs, setTemplateThumbs] = useState<Record<string, string>>({});

  const projectInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  // Render authentic miniature previews of the editable vector/text templates once
  useEffect(() => {
    const generated: Record<string, string> = {};
    for (const tpl of STUDIO_TEMPLATES) {
      try {
        const previewDoc = tpl.build();
        generated[tpl.id] = renderDocumentThumbnail(previewDoc, 320);
      } catch {
        // Fallback handled gracefully
      }
    }
    setTemplateThumbs(generated);
  }, []);

  const filteredTemplates = useMemo(() => {
    return STUDIO_TEMPLATES.filter((t) => {
      const catMatch = templateCat === 'All' || t.category === templateCat;
      const queryMatch =
        !searchQuery.trim() ||
        t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        t.category.toLowerCase().includes(searchQuery.toLowerCase());
      return catMatch && queryMatch;
    });
  }, [templateCat, searchQuery]);

  const handleOpenImageAsDoc = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = async () => {
        const store = useStudioStore.getState();
        store.createNewDocument({
          name: file.name.replace(/\.[^.]+$/, ''),
          width: Math.min(4096, Math.max(64, img.naturalWidth)),
          height: Math.min(4096, Math.max(64, img.naturalHeight)),
          dpi: 72,
          background: { type: 'transparent', color: '#FFFFFF' },
        });
        await store.addImageLayerFromDataUrl(
          dataUrl,
          img.naturalWidth,
          img.naturalHeight,
          file.name.replace(/\.[^.]+$/, '')
        );
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleImportProject = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      void useStudioStore
        .getState()
        .importProjectJson(String(reader.result || ''))
        .catch(() => useStudioStore.getState().setToast('Invalid project JSON file.'));
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#FAF8FF] text-[#29243A] overflow-hidden">
      <input
        ref={projectInputRef}
        type="file"
        accept=".json,.pxstudio.json"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleImportProject(f);
          e.target.value = '';
        }}
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) handleOpenImageAsDoc(f);
          e.target.value = '';
        }}
      />

      {/* Clean 3-Zone Top Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-8 border-b border-[#EDE4F8] bg-white px-6">
        <button
          type="button"
          onClick={() => useStudioStore.getState().setView('landing')}
          className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A] bg-clip-text text-transparent whitespace-nowrap shrink-0"
        >
          PixelStudio
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#76698D]">
          <button
            type="button"
            onClick={() => useStudioStore.getState().setView('landing')}
            className="flex items-center gap-1.5 hover:text-[#E11D74] transition-colors whitespace-nowrap shrink-0"
          >
            <Compass className="h-3.5 w-3.5" />
            Showcase Feed
          </button>
          <button
            type="button"
            onClick={() => setSection('overview')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              section === 'overview' ? 'text-[#7C3AED] font-semibold' : 'hover:text-[#1E1533]'
            }`}
          >
            Studio Home
          </button>
          <button
            type="button"
            onClick={() => setSection('projects')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              section === 'projects' ? 'text-[#7C3AED] font-semibold' : 'hover:text-[#1E1533]'
            }`}
          >
            Saved Projects
          </button>
