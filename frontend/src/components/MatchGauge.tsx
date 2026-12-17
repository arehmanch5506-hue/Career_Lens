import React from 'react';
import { Download, Share2, CheckCircle2 } from 'lucide-react';

interface MatchGaugeProps {
  score: number;
  jobTitle: string;
  experienceYears: number;
  topSkills: string[];
  education: string[];
  onDownloadPdf?: () => void;
  onShare?: () => void;
}

export const MatchGauge: React.FC<MatchGaugeProps> = ({
  score,
  jobTitle,
  experienceYears,
  topSkills,
  education,
  onDownloadPdf,
  onShare,
}) => {
  const clamped = Math.max(0, Math.min(100, score));
  const radius = 54;
  const circumference = Math.PI * radius;
  const strokeDashoffset = circumference - (clamped / 100) * circumference;
  const needleAngle = -90 + (clamped / 100) * 180;

  return (
    <div className="card-surface p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 relative overflow-hidden">
      <div className="flex flex-col sm:flex-row sm:items-center gap-6">
        {/* Glowing Semicircular Gauge */}
        <div className="relative w-36 h-20 shrink-0 flex items-end justify-center">
          <svg viewBox="0 0 140 80" className="w-full h-full overflow-visible">
            <defs>
              <linearGradient id="gaugeGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#06B6D4" />
              </linearGradient>
            </defs>
            <path
              d="M 16 70 A 54 54 0 0 1 124 70"
              fill="none"
              stroke="currentColor"
              className="text-slate-200 dark:text-slate-800"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 16 70 A 54 54 0 0 1 124 70"
              fill="none"
              stroke="url(#gaugeGrad)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-700 drop-shadow-[0_0_8px_rgba(16,185,129,0.45)]"
            />
            <g transform={`translate(70, 70) rotate(${needleAngle})`}>
              <line x1="0" y1="0" x2="0" y2="-40" stroke="#CBD5E1" strokeWidth="2.5" strokeLinecap="round" />
              <circle cx="0" cy="0" r="4.5" fill="#10B981" />
            </g>
          </svg>
        </div>

        {/* Score & Metadata Pills */}
        <div className="space-y-2">
          <div className="flex items-baseline gap-2.5 flex-wrap">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              Match Score:{' '}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
                {clamped}%
              </span>
            </h2>
          </div>
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              Compared to JD: <strong className="text-slate-800 dark:text-slate-100">{jobTitle}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 max-w-md">
          <span className="px-3 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-[#0B1120]/90 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
            Experience: <strong className="text-emerald-400">{experienceYears} Years</strong>
          </span>
          <span className="px-3 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-[#0B1120]/90 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
            Top Skills: <strong>{topSkills.slice(0, 3).join(', ') || 'None extracted'}</strong>
          </span>
          <span className="px-3 py-1.5 rounded-full text-xs bg-slate-100 dark:bg-[#0B1120]/90 border border-slate-200 dark:border-slate-700/80 text-slate-600 dark:text-slate-300">
            Education: <strong>{education[0] ? education[0].slice(0, 32) : 'Parsed'}</strong>
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex items-center gap-2.5 shrink-0">
        {onDownloadPdf && (
          <button onClick={onDownloadPdf} className="btn-primary">
            <Download className="w-3.5 h-3.5" />
            Download Annotated PDF
          </button>
        )}
        {onShare && (
          <button onClick={onShare} className="btn-secondary">
            <Share2 className="w-3.5 h-3.5" />
            Share Report
          </button>
        )}
      </div>
    </div>
  );
};
