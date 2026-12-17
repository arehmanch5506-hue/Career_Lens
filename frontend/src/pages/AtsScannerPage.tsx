import React, { useEffect, useState } from 'react';
import { ShieldCheck, AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { atsApi, jobsApi, resumesApi } from '../api/client';
import { AtsCheckCard } from '../components/AtsCheckCard';

export const AtsScannerPage: React.FC = () => {
  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');
  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([resumesApi.list(), jobsApi.list()]).then(([r, j]) => {
      setResumes(r);
      setJobs(j);
      if (r[0]) setResumeId(r[0].id);
      if (j[0]) setJobId(j[0].id);
    });
  }, []);

  const runScan = async () => {
    if (!resumeId) return;
    setLoading(true);
    setError('');
    try {
      const res = await atsApi.scan(Number(resumeId), jobId ? Number(jobId) : undefined);
      setReport(res);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">ATS Compatibility Scanner</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Inspect structure, formatting, tables, fonts, scanned PDF risks, and keyword gaps.
        </p>
      </div>

      <div className="card-surface p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400 mb-1">Select Resume</label>
          <select
            value={resumeId}
            onChange={(e) => setResumeId(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          >
            {resumes.map((r) => (
              <option key={r.id} value={r.id}>{r.title}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400 mb-1">Target Job Description (Optional)</label>
          <select
            value={jobId}
            onChange={(e) => setJobId(e.target.value ? Number(e.target.value) : '')}
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          >
            <option value="">General ATS Check (No JD)</option>
            {jobs.map((j) => (
              <option key={j.id} value={j.id}>{j.title}</option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            onClick={runScan}
            disabled={loading || !resumeId}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
            Scan ATS
          </button>
        </div>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 text-xs text-red-400">{error}</div>}

      {report && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-4">
            <AtsCheckCard atsReport={report} />
          </div>

          <div className="lg:col-span-8 card-surface p-5 space-y-4">
            <h3 className="text-sm font-semibold">Detailed ATS Findings</h3>
            <p className="text-[11px] text-slate-400">{report.disclaimer}</p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120] space-y-1.5">
                <p className="font-semibold text-amber-400">Formatting &amp; Parsing Issues</p>
                {[...(report.formatting_issues || []), ...(report.parsing_issues || [])].length === 0 ? (
                  <p className="text-emerald-400 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> None detected</p>
                ) : (
                  [...(report.formatting_issues || []), ...(report.parsing_issues || [])].map((iss: string, i: number) => (
                    <p key={i} className="text-slate-300 flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      {iss}
                    </p>
                  ))
                )}
              </div>

              <div className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120] space-y-1.5">
                <p className="font-semibold text-sky-400">Missing Sections &amp; Keyword Gaps</p>
                <p className="text-slate-400">
                  Missing Sections: <strong>{report.missing_sections?.join(', ') || 'None'}</strong>
                </p>
                <p className="text-slate-400">
                  Keyword Gaps: <strong>{report.keyword_gaps?.join(', ') || 'None'}</strong>
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-xs font-semibold text-emerald-400">Actionable Recommendations</p>
              {(report.recommendations || []).map((rec: string, i: number) => (
                <p key={i} className="text-xs text-slate-300">• {rec}</p>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
