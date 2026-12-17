import React, { useEffect, useState } from 'react';
import { Upload, FileText, CheckCircle2, AlertTriangle, Loader2, Trash2 } from 'lucide-react';
import { resumesApi } from '../api/client';

export const AnalyzerPage: React.FC = () => {
  const [resumes, setResumes] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [title, setTitle] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadResumes = async () => {
    try {
      const list = await resumesApi.list();
      setResumes(list);
      if (list.length > 0 && !selected) {
        const full = await resumesApi.get(list[0].id);
        setSelected(full);
      }
    } catch (err: any) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadResumes();
  }, []);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const created = await resumesApi.upload(file, title);
      const full = await resumesApi.get(created.id);
      setSelected(full);
      setFile(null);
      setTitle('');
      await loadResumes();
    } catch (err: any) {
      setError(err.message || 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (e: React.MouseEvent, id: number) => {
    e.stopPropagation();
    setError('');
    try {
      await resumesApi.remove(id);
      const list = await resumesApi.list();
      setResumes(list);
      if (selected?.id === id) {
        if (list.length > 0) {
          setSelected(await resumesApi.get(list[0].id));
        } else {
          setSelected(null);
        }
      }
    } catch (err: any) {
      setError(err.message || 'Failed to delete resume');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">AI Resume Analyzer</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Upload a PDF, DOCX, or Image (PNG/JPG) resume to extract structured sections, skills, contact info, and experience.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">
          {error}
        </div>
      )}

      {/* Upload Form */}
      <form onSubmit={handleUpload} className="card-surface p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-4">
          <label className="block text-xs font-medium text-slate-400 mb-1">Resume Title (Optional)</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Software Engineer Resume v2"
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400 mb-1">Select PDF, DOCX, or Image (Max 10 MB)</label>
          <input
            type="file"
            accept=".pdf,.docx,.png,.jpg,.jpeg,.webp"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-600 file:text-white file:font-medium hover:file:bg-emerald-500"
          />
        </div>
        <div className="md:col-span-3">
          <button
            type="submit"
            disabled={uploading || !file}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            {uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
            {uploading ? 'Extracting...' : 'Upload & Analyze'}
          </button>
        </div>
      </form>

      {/* Selector + Parsed Details */}
      {resumes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4 card-surface p-4 space-y-2">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Uploaded Resumes
            </h3>
            {resumes.map((r) => (
              <div
                key={r.id}
                onClick={async () => setSelected(await resumesApi.get(r.id))}
                role="button"
                tabIndex={0}
                className={`w-full text-left p-3 rounded-lg border text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                  selected?.id === r.id
                    ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
                    : 'border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800/50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 font-semibold">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span className="truncate">{r.title}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {r.file_type.toUpperCase()} • {r.skills?.length || 0} skills detected
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, r.id)}
                  title="Remove CV"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/10 shrink-0"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {selected && (
            <div className="lg:col-span-8 space-y-4">
              <div className="card-surface p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {selected.title} — Extracted Verification
                  </h2>
                  <div className="flex items-center gap-2 text-xs">
                    {selected.is_scanned ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Scanned PDF ({selected.ocr_used ? 'OCR Used' : 'Limited Text'})
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Clean Text Extracted
                      </span>
                    )}
                  </div>
                </div>

                {/* Contact & Metadata */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120]">
                    <p className="text-slate-400">Email</p>
                    <p className="font-medium truncate">{selected.parsed_metadata?.contact?.email || 'Not detected'}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120]">
                    <p className="text-slate-400">Phone</p>
                    <p className="font-medium truncate">{selected.parsed_metadata?.contact?.phone || 'Not detected'}</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120]">
                    <p className="text-slate-400">Experience</p>
                    <p className="font-medium">{selected.parsed_metadata?.experience_years || 0} Years</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120]">
                    <p className="text-slate-400">Sections</p>
                    <p className="font-medium">{selected.sections?.length || 0} Detected</p>
                  </div>
                </div>

                {/* Extracted Skills */}
                <div>
                  <h4 className="text-xs font-semibold text-slate-400 mb-2">Extracted Skills</h4>
                  <div className="flex flex-wrap gap-1.5">
                    {(selected.skills || []).map((sk: any, i: number) => (
                      <span
                        key={i}
                        className="px-2.5 py-1 rounded-full text-xs bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      >
                        {sk.skill_name}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Sections */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold text-slate-400">Detected Sections</h4>
                  {(selected.sections || []).map((sec: any, idx: number) => (
                    <div key={idx} className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                      <p className="text-xs font-semibold uppercase text-emerald-400 mb-1">
                        {sec.section_name}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-line">
                        {sec.content}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
