import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Trash2, Download, ExternalLink } from 'lucide-react';
import { analysisApi, downloadBlob, resumesApi } from '../api/client';

export const MyResumesPage: React.FC = () => {
  const [resumes, setResumes] = useState<any[]>([]);

  const load = async () => setResumes(await resumesApi.list());
  useEffect(() => {
    load();
  }, []);

  const handleDelete = async (id: number) => {
    await resumesApi.remove(id);
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">My Resumes</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your uploaded and built resume versions securely.
        </p>
      </div>

      {resumes.length === 0 ? (
        <div className="card-surface p-8 text-center text-xs text-slate-400">
          No resumes found yet. Upload one in Resume Analyzer or create one in Resume Builder.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {resumes.map((r) => (
            <div key={r.id} className="card-surface p-5 space-y-3 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="font-semibold text-sm truncate">{r.title}</span>
                </div>
                <span className="px-2 py-0.5 rounded bg-slate-800 text-[10px] uppercase">{r.file_type}</span>
              </div>
              <p className="text-slate-400">Skills: {r.skills?.length || 0} • Sections: {r.sections?.length || 0}</p>
              <div className="flex items-center justify-between pt-2 border-t border-slate-800">
                <button
                  onClick={() => downloadBlob(`/builder/${r.id}/export?format=pdf`, `${r.title}.pdf`)}
                  className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                >
                  <Download className="w-3.5 h-3.5" /> Export PDF
                </button>
                <button
                  onClick={() => handleDelete(r.id)}
                  className="inline-flex items-center gap-1 text-red-400 hover:underline"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export const HistoryPage: React.FC = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<any[]>([]);

  useEffect(() => {
    analysisApi.history().then(setItems);
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Analysis History</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Review previous compatibility and ATS reports saved in your private account.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="card-surface p-8 text-center text-xs text-slate-400">
          No analysis history yet. Run a match in Job Matcher to generate your first report.
        </div>
      ) : (
        <div className="card-surface overflow-hidden">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-100 dark:bg-[#0B1120] text-slate-400">
              <tr>
                <th className="p-3">Resume</th>
                <th className="p-3">Target Job</th>
                <th className="p-3">Match Score</th>
                <th className="p-3">ATS Score</th>
                <th className="p-3 text-right">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {items.map((it) => (
                <tr key={it.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="p-3 font-medium">{it.resume_title}</td>
                  <td className="p-3">{it.job_title} {it.company ? `@ ${it.company}` : ''}</td>
                  <td className="p-3 font-semibold text-emerald-400">{it.overall_score}%</td>
                  <td className="p-3">{it.ats_score}%</td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => navigate(`/?id=${it.id}`)}
                      className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                    >
                      Open <ExternalLink className="w-3 h-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
