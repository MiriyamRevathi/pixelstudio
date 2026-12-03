import React, { useEffect, useState } from 'react';
import { Send, X } from 'lucide-react';
import { renderDocumentThumbnail } from '../../canvas/renderer';
import type { CreativePostCategory } from '../../documents/creativePosts';
import { useStudioStore } from '../../store/useStudioStore';

const POST_CATEGORIES: CreativePostCategory[] = [
  'Posters',
  'Illustration',
  'Branding',
  'Typography',
  'Wallpapers',
  'Social Media',
  'Icons',
];

export const PublishPostModal: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const [title, setTitle] = useState(doc?.name ?? 'Untitled Studio Piece');
  const [category, setCategory] = useState<CreativePostCategory>('Illustration');
  const [description, setDescription] = useState(
    'Created inside PixelStudio using live layers, custom brushes, and vibrant color palettes.'
  );
  const [previewUrl, setPreviewUrl] = useState('');

  useEffect(() => {
    if (!doc) return;
    setPreviewUrl(renderDocumentThumbnail(doc, 480));
  }, [doc]);

  if (!doc) return null;

  const close = () => useStudioStore.getState().setActiveModal('none');

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    useStudioStore.getState().publishCurrentCanvasAsPost({
      title: title.trim() || doc.name,
      category,
      description: description.trim(),
      previewDataUrl: previewUrl,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1533]/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-[#EDE4F8] bg-white shadow-2xl">
        <div className="h-1.5 w-full bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A]" />
        <div className="flex items-center justify-between border-b border-[#EDE4F8] px-5 py-3.5">
          <h2 className="text-sm font-bold text-[#1E1533]">Publish to Creative Showcase</h2>
          <button
            type="button"
            onClick={close}
            className="rounded p-1 text-[#81798F] hover:bg-[#F5F0FF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handlePublish} className="p-5 space-y-4 text-xs">
          <div className="checkerboard-bg flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-[#EDE4F8] p-3">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Post preview"
                className="max-h-full max-w-full rounded object-contain shadow-xs"
              />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block font-semibold text-[#3D3354]">Post Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] px-3 py-2 text-xs"
              />
            </div>

            <div>
              <label className="mb-1 block font-semibold text-[#3D3354]">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CreativePostCategory)}
                className="w-full rounded-lg border border-[#E5DAF3] bg-white px-3 py-2 text-xs"
              >
                {POST_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1 block font-semibold text-[#3D3354]">Creative Notes</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-lg border border-[#E5DAF3] bg-[#FCF9FF] p-2.5 text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EDE4F8]">
            <button
              type="button"
              onClick={close}
              className="rounded-lg border border-[#E5DAF3] px-3.5 py-2 font-medium text-[#3D3354] hover:bg-[#FAF6FF]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2 font-semibold text-white hover:opacity-95"
            >
              <Send className="h-3.5 w-3.5" />
              Publish Post
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
