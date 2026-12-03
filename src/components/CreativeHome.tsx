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
          <button
            type="button"
            onClick={() => setSection('templates')}
            className={`transition-colors whitespace-nowrap shrink-0 ${
              section === 'templates' ? 'text-[#7C3AED] font-semibold' : 'hover:text-[#1E1533]'
            }`}
          >
            Templates
          </button>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('assets')}
            className="hover:text-[#1E1533] transition-colors whitespace-nowrap shrink-0"
          >
            Asset Library
          </button>
          {activeDoc && (
            <button
              type="button"
              onClick={() => useStudioStore.getState().setView('editor')}
              className="text-[#E11D74] font-semibold hover:underline whitespace-nowrap shrink-0"
            >
              Resume Canvas
            </button>
          )}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('new-doc')}
            className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            New Design
          </button>
          {currentUser && (
            <button
              type="button"
              onClick={() => useStudioStore.getState().signOut()}
              title={`Signed in as ${currentUser.name} — Sign Out`}
              className="flex items-center gap-1.5 rounded-lg border border-[#E8DDF5] bg-[#FAF6FF] px-2.5 py-2 text-xs font-medium text-[#473E5C] hover:bg-[#FFF0F7] hover:text-[#E11D74] transition-colors"
            >
              <span
                style={{ backgroundColor: currentUser.avatarColor }}
                className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
              >
                {currentUser.name.slice(0, 1).toUpperCase()}
              </span>
              <LogOut className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto">
        <div className="mx-auto max-w-[1240px] px-6 py-8 space-y-10">
          {/* Quick-Start Creative Banner */}
          {section === 'overview' && (
            <section className="rounded-xl border border-[#E8E1F0] bg-white p-6 md:p-8">
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div className="max-w-2xl space-y-2">
                  {currentUser && (
                    <p className="text-xs font-semibold text-[#E11D74]">
                      Welcome back, {currentUser.name} · {currentUser.role}
                    </p>
                  )}
                  <h1 className="text-3xl font-bold tracking-tight text-[#1E1533] [text-wrap:balance]">
                    Digital design, illustration, and image editing — ready to create.
                  </h1>
                  <p className="text-sm leading-relaxed text-[#615578]">
                    Paint on pressure-aware raster layers, craft editable SVG vectors and typography,
                    apply non-destructive effects, and publish finished artwork straight to the showcase.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => useStudioStore.getState().setActiveModal('new-doc')}
                    className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2.5 text-xs font-semibold text-white hover:opacity-95 transition-opacity whitespace-nowrap"
                  >
                    <FilePlus2 className="h-4 w-4" />
                    Custom Canvas
                  </button>
                  <button
                    type="button"
                    onClick={() => imageInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-lg border border-[#E8E1F0] bg-[#FAF8FF] px-4 py-2.5 text-xs font-medium text-[#29243A] hover:bg-[#F3EEFF] transition-colors whitespace-nowrap"
                  >
                    <ImagePlus className="h-4 w-4 text-[#7148C9]" />
                    Edit Image
                  </button>
                  <button
                    type="button"
                    onClick={() => projectInputRef.current?.click()}
                    className="flex items-center gap-2 rounded-lg border border-[#E8E1F0] bg-white px-4 py-2.5 text-xs font-medium text-[#29243A] hover:bg-[#FAF8FF] transition-colors whitespace-nowrap"
                  >
                    <Upload className="h-4 w-4 text-[#7148C9]" />
                    Open Project File
                  </button>
                </div>
              </div>

              {/* Quick-Start Dimensions Row */}
              <div className="mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {DOCUMENT_PRESETS.slice(0, 6).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      useStudioStore.getState().createNewDocument({
                        name: preset.name,
                        width: preset.width,
                        height: preset.height,
                        dpi: preset.dpi,
                      })
                    }
                    className="group flex flex-col items-start rounded-lg border border-[#E8E1F0] bg-[#FAF8FF] p-3 text-left hover:border-[#A78BFA] hover:bg-[#F3EEFF] transition-colors"
                  >
                    <span className="text-xs font-semibold text-[#29243A] group-hover:text-[#7148C9] truncate w-full">
                      {preset.name}
                    </span>
                    <span className="mt-1 font-mono text-[11px] text-[#81798F] tabular-nums">
                      {preset.width} × {preset.height}
                    </span>
                    <span className="mt-0.5 text-[11px] text-[#81798F]">{preset.category}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Recent & Saved Projects */}
          {(section === 'overview' || section === 'projects') && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[#29243A]">Recent Projects</h2>
                  <p className="text-xs text-[#81798F]">
                    Stored locally in IndexedDB with full layer structure preserved.
                  </p>
                </div>
                {recentProjects.length > 0 && section === 'overview' && (
                  <button
                    type="button"
                    onClick={() => setSection('projects')}
                    className="text-xs font-medium text-[#7148C9] hover:underline"
                  >
                    View All ({recentProjects.length})
                  </button>
                )}
              </div>

              {recentProjects.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#D8CEEA] bg-white py-10 px-6 text-center">
                  <FolderOpen className="h-8 w-8 text-[#A78BFA]" />
                  <p className="mt-3 text-sm font-medium text-[#29243A]">No saved projects yet</p>
                  <p className="mt-1 text-xs text-[#81798F] max-w-sm">
                    Start with a blank canvas or open an editable template below. Your saved designs
                    will appear here for instant restoration.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(section === 'overview' ? recentProjects.slice(0, 4) : recentProjects).map(
                    (proj) => (
                      <div
                        key={proj.id}
                        className="group overflow-hidden rounded-xl border border-[#E8E1F0] bg-white transition-colors hover:border-[#A78BFA]"
                      >
                        <button
                          type="button"
                          onClick={() => void useStudioStore.getState().openProjectById(proj.id)}
                          className="block w-full text-left"
                        >
                          <div className="checkerboard-bg flex h-40 w-full items-center justify-center overflow-hidden border-b border-[#E8E1F0] p-3">
                            {proj.thumbnailDataUrl ? (
                              <img
                                src={proj.thumbnailDataUrl}
                                alt={proj.name}
                                className="max-h-full max-w-full rounded shadow-xs object-contain"
                              />
                            ) : (
                              <LayoutGrid className="h-8 w-8 text-[#A78BFA]" />
                            )}
                          </div>
                        </button>
                        <div className="flex items-center justify-between gap-2 p-3">
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => void useStudioStore.getState().openProjectById(proj.id)}
                              className="block truncate text-xs font-semibold text-[#29243A] hover:text-[#7148C9]"
                            >
                              {proj.name}
                            </button>
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#81798F] tabular-nums">
                              <span>
                                {proj.width}×{proj.height}
                              </span>
                              <span>·</span>
                              <span>{proj.layerCount} layers</span>
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              title="Duplicate Project"
                              onClick={() =>
                                void useStudioStore.getState().duplicateSavedProject(proj.id)
                              }
                              className="rounded p-1.5 text-[#81798F] hover:bg-[#F3EEFF] hover:text-[#7148C9]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              title="Delete Project"
                              onClick={() =>
                                void useStudioStore.getState().deleteSavedProject(proj.id)
                              }
                              className="rounded p-1.5 text-[#81798F] hover:bg-[#F8DDF0] hover:text-[#C83E6B]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </section>
          )}

          {/* Editable Templates Library */}
          {(section === 'overview' || section === 'templates') && (
            <section className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-semibold text-[#29243A]">Editable Design Templates</h2>
                  <p className="text-xs text-[#81798F]">
                    Every template opens with live vector shapes, text layers, and customizable backgrounds.
                  </p>
                </div>

                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates..."
                  className="w-full sm:w-56 rounded-lg border border-[#E8E1F0] bg-white px-3 py-1.5 text-xs text-[#29243A] placeholder:text-[#81798F]"
                />
              </div>

              {/* Interactive Filter Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                {TEMPLATE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setTemplateCat(cat)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                      templateCat === cat
                        ? 'bg-[#7148C9] text-white'
                        : 'border border-[#E8E1F0] bg-white text-[#473E5C] hover:bg-[#F3EEFF]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {filteredTemplates.map((tpl) => (
                  <TemplateCard
                    key={tpl.id}
                    template={tpl}
                    thumb={templateThumbs[tpl.id]}
                    onOpen={() => useStudioStore.getState().openTemplate(tpl.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      </main>
    </div>
  );
};

const TemplateCard: React.FC<{
  template: StudioTemplate;
  thumb?: string;
  onOpen: () => void;
}> = ({ template, thumb, onOpen }) => (
  <button
    type="button"
    onClick={onOpen}
    className="group flex flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white text-left transition-colors hover:border-[#A78BFA]"
  >
    <div className="flex h-44 w-full items-center justify-center overflow-hidden border-b border-[#E8E1F0] bg-[#F1EDF8] p-4">
      {thumb ? (
        <img
          src={thumb}
          alt={template.name}
          className="max-h-full max-w-full rounded shadow-sm object-contain transition-transform duration-200 group-hover:scale-[1.03]"
        />
      ) : (
        <div
          style={{
            background: `linear-gradient(135deg, ${template.accentColor}, ${template.secondaryColor})`,
          }}
          className="h-24 w-24 rounded-lg"
        />
      )}
    </div>
    <div className="p-4">
      <div className="text-sm font-semibold text-[#29243A] group-hover:text-[#7148C9]">
        {template.name}
      </div>
      <div className="mt-1 flex items-center gap-2 text-xs text-[#81798F] tabular-nums">
        <span>{template.category}</span>
        <span aria-hidden="true">·</span>
        <span>
          {template.width} × {template.height} px
        </span>
      </div>
      <p className="mt-1.5 text-xs text-[#81798F] line-clamp-2">{template.description}</p>
    </div>
  </button>
);
