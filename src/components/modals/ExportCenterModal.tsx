import React, { useEffect, useState } from 'react';
import { Download, Lock, Unlock, X } from 'lucide-react';
import { renderDocumentThumbnail } from '../../canvas/renderer';
import {
  generateExportBlob,
  triggerBlobDownload,
  type ExportFormat,
} from '../../export/exportEngine';
import { useStudioStore } from '../../store/useStudioStore';

export const ExportCenterModal: React.FC = () => {
  const doc = useStudioStore((s) => s.document);
  const [format, setFormat] = useState<ExportFormat>('png');
  const [filename, setFilename] = useState(doc?.name ?? 'pixelstudio-design');
  const [width, setWidth] = useState(doc?.width ?? 1080);
  const [height, setHeight] = useState(doc?.height ?? 1080);
  const [lockAspect, setLockAspect] = useState(true);
  const [quality, setQuality] = useState(92);
  const [transparentBg, setTransparentBg] = useState(doc?.background.type === 'transparent');
  const [bgFill, setBgFill] = useState(doc?.background.color ?? '#FFFFFF');
  const [previewUrl, setPreviewUrl] = useState('');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (!doc) return;
    setPreviewUrl(renderDocumentThumbnail(doc, 380));
  }, [doc]);

  if (!doc) return null;

  const aspect = doc.width / Math.max(1, doc.height);

  const handleWidthChange = (val: number) => {
    const w = Math.max(16, Math.min(8192, val));
    setWidth(w);
    if (lockAspect) setHeight(Math.max(16, Math.round(w / aspect)));
  };

  const handleHeightChange = (val: number) => {
    const h = Math.max(16, Math.min(8192, val));
    setHeight(h);
    if (lockAspect) setWidth(Math.max(16, Math.round(h * aspect)));
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const { blob, extension } = await generateExportBlob(doc, {
        format,
        filename,
        width,
        height,
        quality: quality / 100,
        transparentBackground: transparentBg,
        backgroundColor: bgFill,
      });
      triggerBlobDownload(blob, filename, extension);
      useStudioStore.getState().setToast(`Exported ${filename}.${extension}`);
      useStudioStore.getState().setActiveModal('none');
    } catch {
      useStudioStore.getState().setToast('Export failed. Try another format or dimensions.');
    } finally {
      setExporting(false);
    }
  };

  const formats: { id: ExportFormat; label: string; desc: string }[] = [
    { id: 'png', label: 'PNG', desc: 'Lossless raster, transparency supported' },
    { id: 'jpeg', label: 'JPEG', desc: 'Compressed photo format, solid backdrop' },
    { id: 'webp', label: 'WebP', desc: 'Modern compact web image format' },
    { id: 'svg', label: 'SVG', desc: 'Editable vector & typography markup' },
    { id: 'pxstudio', label: 'Project File', desc: 'Editable .pxstudio.json preserving all layers' },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#29243A]/40 p-4 backdrop-blur-[1px]">
      <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#E8E1F0] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E8E1F0] px-5 py-3.5">
          <h2 className="text-sm font-semibold text-[#29243A]">Export Center</h2>
          <button
            type="button"
            onClick={() => useStudioStore.getState().setActiveModal('none')}
            className="rounded p-1 text-[#81798F] hover:bg-[#F3EEFF]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 md:grid-cols-5 overflow-y-auto">
          {/* Preview Column */}
          <div className="md:col-span-2 flex flex-col items-center justify-center border-b md:border-b-0 md:border-r border-[#E8E1F0] bg-[#F1EDF8] p-5">
            <div className="checkerboard-bg flex max-h-64 w-full items-center justify-center overflow-hidden rounded-lg border border-[#E8E1F0] p-3">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Export preview"
                  className="max-h-56 max-w-full object-contain shadow-xs"
                />
              )}
            </div>
            <div className="mt-3 text-center font-mono text-[11px] text-[#81798F] tabular-nums">
              Output: {width} × {height} px · {format.toUpperCase()}
            </div>
          </div>

          {/* Options Column */}
          <div className="md:col-span-3 p-5 space-y-4 text-xs text-[#29243A]">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[#81798F]">Format</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                {formats.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFormat(f.id)}
                    className={`rounded-md border px-2 py-1.5 text-center text-xs font-medium transition-colors whitespace-nowrap ${
                      format === f.id
                        ? 'border-[#7148C9] bg-[#F3EEFF] text-[#7148C9]'
                        : 'border-[#E8E1F0] bg-white text-[#473E5C] hover:bg-[#FAF8FF]'
                    }`}
                  >
