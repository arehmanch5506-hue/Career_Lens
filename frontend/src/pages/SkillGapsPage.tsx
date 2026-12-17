import React, { useEffect, useState } from 'react';
import { Layers, BookOpen, Wrench } from 'lucide-react';
import { aiToolsApi, jobsApi, resumesApi } from '../api/client';
import { SkillGapHeatmap } from '../components/SkillGapHeatmap';

export const SkillGapsPage: React.FC = () => {
  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');
  const [result, setResult] = useState<any>(null);

  useEffect(() => {
    Promise.all([resumesApi.list(), jobsApi.list()]).then(([r, j]) => {
      setResumes(r);
      setJobs(j);
      if (r[0]) setResumeId(r[0].id);
      if (j[0]) setJobId(j[0].id);
    });
  }, []);

  const analyze = async () => {
    if (!resumeId || !jobId) return;
    const res = await aiToolsApi.skillGap(Number(resumeId), Number(jobId));
    setResult(res);
  };

  const badgeStyle = (status: string) => {
    if (status === 'strongly_matched') return 'bg-emerald-500/20 text-emerald-400';
    if (status === 'partially_matched') return 'bg-amber-500/20 text-amber-400';
    if (status === 'not_verified') return 'bg-sky-500/20 text-sky-400';
    return 'bg-red-500/20 text-red-400';
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Intelligent Skill Gap Analyzer</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Distinguish genuinely missing skills from profile skills omitted from your resume, with learning resources.
        </p>
      </div>

      <div className="card-surface p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="block text-xs text-slate-400 mb-1">Resume</label>
          <select value={resumeId} onChange={(e) => setResumeId(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm">
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs text-slate-400 mb-1">Target Job</label>
          <select value={jobId} onChange={(e) => setJobId(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm">
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <button onClick={analyze} disabled={!resumeId || !jobId} className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
            <Layers className="w-4 h-4" /> Analyze
          </button>
        </div>
      </div>

      {result && (
        <div className="space-y-5">
          <SkillGapHeatmap heatmap={result.heatmap || []} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(result.gaps || []).map((g: any, idx: number) => (
              <div key={idx} className="card-surface p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">{g.skill_name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium ${badgeStyle(g.status)}`}>
                    {g.status.replace('_', ' ')}
                  </span>
                </div>
                <p className="text-slate-400">{g.reason}</p>
                {g.learning_resources?.length > 0 && (
                  <div className="pt-1">
                    <p className="font-medium text-emerald-400 flex items-center gap-1"><BookOpen className="w-3.5 h-3.5" /> Resources:</p>
                    <p className="text-slate-400">{g.learning_resources.join(' • ')}</p>
                  </div>
                )}
                {g.project_suggestion && (
                  <p className="text-sky-400 flex items-start gap-1">
                    <Wrench className="w-3.5 h-3.5 shrink-0 mt-0.5" /> {g.project_suggestion}
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
