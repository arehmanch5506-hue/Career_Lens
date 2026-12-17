import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Target, FlaskConical, Loader2, CheckCircle2, Plus } from 'lucide-react';
import { analysisApi, aiToolsApi, jobsApi, resumesApi } from '../api/client';

export const MatcherPage: React.FC = () => {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [resumeId, setResumeId] = useState<number | ''>('');
  const [jobId, setJobId] = useState<number | ''>('');

  // New JD Form
  const [jdTitle, setJdTitle] = useState('');
  const [jdCompany, setJdCompany] = useState('');
  const [jdText, setJdText] = useState('');
  const [creatingJd, setCreatingJd] = useState(false);

  // What-If Simulator
  const [simSkills, setSimSkills] = useState('');
  const [simProject, setSimProject] = useState('');
  const [simResult, setSimResult] = useState<any>(null);

  const [matching, setMatching] = useState(false);
  const [error, setError] = useState('');

  const loadData = async () => {
    const [r, j] = await Promise.all([resumesApi.list(), jobsApi.list()]);
    setResumes(r);
    setJobs(j);
    if (r[0] && !resumeId) setResumeId(r[0].id);
    if (j[0] && !jobId) setJobId(j[0].id);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAnalyzeJd = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreatingJd(true);
    setError('');
    try {
      const created = await jobsApi.analyze({ title: jdTitle, company: jdCompany, raw_text: jdText });
      setJdTitle('');
      setJdCompany('');
      setJdText('');
      await loadData();
      setJobId(created.id);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setCreatingJd(false);
    }
  };

  const handleRunMatch = async () => {
    if (!resumeId || !jobId) return;
    setMatching(true);
    setError('');
    try {
      const report = await analysisApi.runMatch(Number(resumeId), Number(jobId));
      navigate(`/?id=${report.id}`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setMatching(false);
    }
  };

  const handleSimulate = async () => {
    if (!resumeId || !jobId) return;
    setError('');
    try {
      const skillsArr = simSkills.split(',').map((s) => s.trim()).filter(Boolean);
      const res = await aiToolsApi.whatIf({
        resume_id: Number(resumeId),
        job_id: Number(jobId),
        added_skills: skillsArr,
        added_project_text: simProject,
        added_exp_years: 0,
      });
      setSimResult(res);
    } catch (err: any) {
      setError(err.message);
    }
  };

  const selectedJob = jobs.find((j) => j.id === Number(jobId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Job Matcher &amp; What-If Simulator</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Analyze job descriptions, run semantic resume-to-job matching, and simulate profile improvements.
        </p>
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 text-xs text-red-400">{error}</div>}

      {/* Run Match Bar */}
      <div className="card-surface p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400 mb-1">Resume</label>
          <select
            value={resumeId}
            onChange={(e) => setResumeId(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          >
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs font-medium text-slate-400 mb-1">Job Description</label>
          <select
            value={jobId}
            onChange={(e) => setJobId(Number(e.target.value))}
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          >
            {jobs.map((j) => <option key={j.id} value={j.id}>{j.title} {j.company ? `@ ${j.company}` : ''}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <button
            onClick={handleRunMatch}
            disabled={matching || !resumeId || !jobId}
            className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            {matching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Target className="w-4 h-4" />}
            Run Match
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Paste New JD */}
        <form onSubmit={handleAnalyzeJd} className="lg:col-span-6 card-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Add &amp; Analyze New Job Description
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <input
              type="text"
              required
              value={jdTitle}
              onChange={(e) => setJdTitle(e.target.value)}
              placeholder="Job Title (e.g. AI Engineer)"
              className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-xs"
            />
            <input
              type="text"
              value={jdCompany}
              onChange={(e) => setJdCompany(e.target.value)}
              placeholder="Company (Optional)"
              className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-xs"
            />
          </div>
          <textarea
            required
            rows={5}
            value={jdText}
            onChange={(e) => setJdText(e.target.value)}
            placeholder="Paste full job description here..."
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-xs"
          />
          <button
            type="submit"
            disabled={creatingJd}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
          >
            {creatingJd ? 'Analyzing JD...' : 'Analyze & Save JD'}
          </button>
        </form>

        {/* What-If Simulator */}
        <div className="lg:col-span-6 card-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <FlaskConical className="w-4 h-4 text-amber-400" /> What-If Resume Simulator
          </h3>
          <p className="text-[11px] text-slate-400">
            Test how adding a verified skill or project would impact your compatibility score (labeled as simulated).
          </p>
          <input
            type="text"
            value={simSkills}
            onChange={(e) => setSimSkills(e.target.value)}
            placeholder="Hypothetical skills (comma separated, e.g. SQL, Docker)"
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-xs"
          />
          <textarea
            rows={3}
            value={simProject}
            onChange={(e) => setSimProject(e.target.value)}
            placeholder="Optional hypothetical project description..."
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-xs"
          />
          <button
            onClick={handleSimulate}
            disabled={!resumeId || !jobId}
            className="px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            Simulate Impact
          </button>

          {simResult && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs space-y-1.5">
              <p className="font-semibold text-amber-400">{simResult.simulation_notice}</p>
              <p>
                Previous: <strong>{simResult.previous_score}%</strong> → Simulated:{' '}
                <strong className="text-emerald-400">{simResult.simulated_score}%</strong>{' '}
                ({simResult.score_delta >= 0 ? `+${simResult.score_delta}%` : `${simResult.score_delta}%`})
              </p>
              {simResult.newly_matched_requirements?.length > 0 && (
                <p className="text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Newly matched: {simResult.newly_matched_requirements.join(', ')}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Extracted JD Requirements */}
      {selectedJob && (
        <div className="card-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold">
            Extracted Requirements — {selectedJob.title} ({selectedJob.industry})
          </h3>
          <div className="flex flex-wrap gap-2">
            {(selectedJob.requirements || []).map((req: any) => (
              <span
                key={req.id}
                className={`px-2.5 py-1 rounded-full text-xs border ${
                  req.category === 'mandatory'
                    ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                    : 'bg-sky-500/15 text-sky-400 border-sky-500/30'
                }`}
              >
                {req.requirement_text} ({req.category})
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
