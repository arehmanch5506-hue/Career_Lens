import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Upload,
  Target,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  Sparkles,
  FileEdit,
  BarChart3,
  Layers,
} from 'lucide-react';
import { analysisApi, downloadBlob } from '../api/client';
import { MatchGauge } from '../components/MatchGauge';
import { ExperienceTimeline } from '../components/ExperienceTimeline';
import { SkillGapHeatmap } from '../components/SkillGapHeatmap';
import { FeedbackLoopTable, SuggestionItem } from '../components/FeedbackLoopTable';
import { AtsCheckCard } from '../components/AtsCheckCard';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [analysis, setAnalysis] = useState<any>(null);
  const [historyCount, setHistoryCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [shareMsg, setShareMsg] = useState('');

  useEffect(() => {
    const loadDashboard = async () => {
      setLoading(true);
      setError('');
      try {
        const hist = await analysisApi.history();
        setHistoryCount(hist.length);
        const targetId = searchParams.get('id') ? Number(searchParams.get('id')) : hist[0]?.id;
        if (targetId) {
          const detail = await analysisApi.get(targetId);
          setAnalysis(detail);
        } else {
          setAnalysis(null);
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load dashboard');
      } finally {
        setLoading(false);
      }
    };
    loadDashboard();
  }, [searchParams]);

  const handleSuggestionUpdate = (updated: SuggestionItem) => {
    setAnalysis((prev: any) => ({
      ...prev,
      suggestions: prev.suggestions.map((s: SuggestionItem) => (s.id === updated.id ? updated : s)),
    }));
  };

  const handleShare = async () => {
    if (!analysis) return;
    const summary = `CareerLens Report — ${analysis.job.title}: ${analysis.overall_score}% Match | ATS ${analysis.ats_report.ats_score}%`;
    await navigator.clipboard?.writeText(summary);
    setShareMsg('Report summary copied to clipboard!');
    setTimeout(() => setShareMsg(''), 3000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400 gap-2">
        <Loader2 className="w-5 h-5 animate-spin text-emerald-500" />
        <span className="text-sm">Loading CareerLens intelligence...</span>
      </div>
    );
  }

  if (error) {
    return <div className="card-surface p-6 text-sm text-red-400">{error}</div>;
  }

  if (!analysis) {
    return (
      <div className="space-y-6">
        <div className="card-surface p-6 sm:p-8 relative overflow-hidden">
          <div className="max-w-2xl space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" /> Welcome to CareerLens
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Understand your potential.{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                Improve your profile.
              </span>
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Start by uploading a resume, matching it against a job description, or creating a polished CV.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="card-surface-hover p-6 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-emerald-500/15 border border-emerald-500/25 text-emerald-400 flex items-center justify-center">
              <Upload className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">1. Upload Your Resume</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Upload PDF or DOCX. CareerLens extracts sections, skills, education, and ATS formatting signals.
            </p>
            <button onClick={() => navigate('/analyzer')} className="btn-primary">
              Resume Analyzer <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="card-surface-hover p-6 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-sky-500/15 border border-sky-500/25 text-sky-400 flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">2. Match Against a Job</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Paste a job description to compute semantic compatibility, skill gaps, ATS readiness, and bullet rewrites.
            </p>
            <button onClick={() => navigate('/matcher')} className="btn-secondary">
              Job Matcher <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="card-surface-hover p-6 space-y-4">
            <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/25 text-violet-400 flex items-center justify-center">
              <FileEdit className="w-5 h-5" />
            </div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">3. Build a Smart CV</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Enter short details, let AI polish them professionally, preview different designs, and export PDF/DOCX.
            </p>
            <button onClick={() => navigate('/builder')} className="btn-secondary">
              Smart CV Builder <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    );
  }

  const breakdown = analysis.match_result?.score_breakdown || {};
  const matchedSkillCount = (analysis.skill_gaps || []).filter((g: any) => g.status === 'strongly_matched').length;
  const totalSkillCount = (analysis.skill_gaps || []).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">At-a-Glance</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Active Report • <strong className="text-slate-700 dark:text-slate-200">{analysis.resume.title}</strong> ({historyCount} total analyses)
          </p>
        </div>
        <div className="flex items-center gap-2">
          {shareMsg && <span className="text-xs text-emerald-400 font-medium">{shareMsg}</span>}
          <button onClick={() => navigate('/matcher')} className="btn-primary">
            + New Match Analysis
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card-surface-hover p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Job Match</p>
            <p className="text-xl font-bold text-emerald-400 mt-0.5">{analysis.overall_score}%</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
            <Target className="w-4 h-4" />
          </div>
        </div>

        <div className="card-surface-hover p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">ATS Readiness</p>
            <p className="text-xl font-bold text-cyan-400 mt-0.5">{Math.round(analysis.ats_report?.ats_score || 0)}%</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-cyan-500/15 text-cyan-400 flex items-center justify-center">
            <ShieldCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="card-surface-hover p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Matched Skills</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">
              {matchedSkillCount} <span className="text-xs font-normal text-slate-400">/ {totalSkillCount}</span>
            </p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-violet-500/15 text-violet-400 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
        </div>

        <div className="card-surface-hover p-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] text-slate-400 font-medium">Saved Reports</p>
            <p className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{historyCount}</p>
          </div>
          <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
            <BarChart3 className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Top Match Score Gauge Card */}
      <MatchGauge
        score={analysis.overall_score}
        jobTitle={`${analysis.job.title}${analysis.job.company ? ` @ ${analysis.job.company}` : ''}`}
        experienceYears={analysis.resume.experience_years}
        topSkills={analysis.resume.top_skills || []}
        education={analysis.resume.education || []}
        onDownloadPdf={() =>
          downloadBlob(`/analysis/${analysis.id}/export-pdf`, `careerlens-report-${analysis.id}.pdf`)
        }
        onShare={handleShare}
      />

      {/* Row 2: Experience Timeline + Sentiment Radar | Skill Gap Heatmap */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7">
          <ExperienceTimeline
            timelineData={analysis.timeline_data || []}
            sentimentRadar={analysis.sentiment_radar || {}}
          />
        </div>
        <div className="xl:col-span-5">
          <SkillGapHeatmap heatmap={analysis.heatmap || []} />
        </div>
      </div>

      {/* Row 3: AI Feedback Loop | ATS Compatibility Check | Score Breakdown */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-6">
          <FeedbackLoopTable
            suggestions={analysis.suggestions || []}
            onUpdated={handleSuggestionUpdate}
          />
        </div>

        <div className="xl:col-span-3">
          <AtsCheckCard atsReport={analysis.ats_report} />
        </div>

        <div className="xl:col-span-3 card-surface p-5 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Score Breakdown
          </h3>
          <div className="space-y-2.5">
            {Object.entries(breakdown).map(([key, item]: [string, any]) => (
              <div key={key} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="capitalize text-slate-600 dark:text-slate-300">
                    {key} ({Math.round((item.weight || 0) * 100)}%)
                  </span>
                  <span className="font-semibold text-emerald-400">{item.score}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-cyan-500"
                    style={{ width: `${Math.min(100, item.score || 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
            {(analysis.match_result?.strengths || []).slice(0, 2).map((s: string, i: number) => (
              <div key={i} className="flex items-start gap-1.5 text-[11px] text-slate-400">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                <span>{s}</span>
              </div>
            ))}
            {(analysis.match_result?.weaknesses || []).slice(0, 1).map((w: string, i: number) => (
              <div key={i} className="flex items-start gap-1.5 text-[11px] text-amber-400">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{w}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
