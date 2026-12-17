import React from 'react';
import { CheckCircle2, AlertCircle } from 'lucide-react';

interface AtsCheckCardProps {
  atsReport: {
    ats_score: number;
    font_check_passed: boolean;
    header_parsing_score: number;
    table_detection_passed: boolean;
    keyword_coverage_score: number;
  };
}

export const AtsCheckCard: React.FC<AtsCheckCardProps> = ({ atsReport }) => {
  const rows = [
    {
      label: 'Font Check',
      passed: atsReport.font_check_passed,
      pct: atsReport.font_check_passed ? 100 : 55,
      badge: atsReport.font_check_passed ? 'Pass' : 'Fail',
    },
    {
      label: 'Header Parsing',
      passed: atsReport.header_parsing_score >= 70,
      pct: atsReport.header_parsing_score,
      badge: `${Math.round(atsReport.header_parsing_score)}%`,
    },
    {
      label: 'Table Detection',
      passed: atsReport.table_detection_passed,
      pct: atsReport.table_detection_passed ? 100 : 50,
      badge: atsReport.table_detection_passed ? 'Clean' : 'Tables Found',
    },
    {
      label: 'Keyword Coverage',
      passed: atsReport.keyword_coverage_score >= 60,
      pct: atsReport.keyword_coverage_score,
      badge: `${Math.round(atsReport.keyword_coverage_score)}%`,
    },
  ];

  return (
    <div className="card-surface p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          ATS Compatibility Check
        </h3>
        <span className="text-xs font-semibold text-emerald-400">
          {Math.round(atsReport.ats_score)}%
        </span>
      </div>

      <div className="space-y-2.5">
        {rows.map((r) => (
          <div
            key={r.label}
            className="p-2.5 rounded-lg bg-slate-50 dark:bg-[#0E1628] border border-slate-200 dark:border-slate-800"
          >
            <div className="flex items-center justify-between mb-1.5">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-800 dark:text-slate-100">
                {r.passed ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-500" />
                )}
                <span>{r.label}</span>
              </div>
              <span
                className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                  r.passed
                    ? 'bg-emerald-500/20 text-emerald-400'
                    : 'bg-amber-500/20 text-amber-400'
                }`}
              >
                {r.badge}
              </span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  r.pct >= 75 ? 'bg-emerald-500' : r.pct >= 50 ? 'bg-amber-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.min(100, Math.max(8, r.pct))}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
