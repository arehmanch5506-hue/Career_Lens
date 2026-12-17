import React from 'react';
import { CheckCircle2, AlertTriangle, HelpCircle, XCircle } from 'lucide-react';

interface HeatmapRow {
  status: string;
  status_key: string;
  total: number;
  technical: number;
  soft: number;
  certification: number;
}

interface SkillGapHeatmapProps {
  heatmap: HeatmapRow[];
}

export const SkillGapHeatmap: React.FC<SkillGapHeatmapProps> = ({ heatmap }) => {
  const cellColor = (statusKey: string, val: number) => {
    if (statusKey === 'strongly_matched') {
      return val > 0 ? 'bg-emerald-500/80 text-white' : 'bg-emerald-500/20 text-emerald-300';
    }
    if (statusKey === 'partially_matched') {
      return val > 0 ? 'bg-amber-500/80 text-slate-950 font-semibold' : 'bg-amber-500/15 text-amber-300';
    }
    if (statusKey === 'not_verified') {
      return val > 0 ? 'bg-sky-500/70 text-white' : 'bg-sky-500/15 text-sky-300';
    }
    return val > 0 ? 'bg-red-600/85 text-white font-semibold' : 'bg-red-500/15 text-red-300';
  };

  const statusIcon = (statusKey: string) => {
    if (statusKey === 'strongly_matched') return <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />;
    if (statusKey === 'partially_matched') return <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />;
    if (statusKey === 'not_verified') return <HelpCircle className="w-3.5 h-3.5 text-sky-400" />;
    return <XCircle className="w-3.5 h-3.5 text-red-400" />;
  };

  return (
    <div className="card-surface p-5">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Skill Gap Heatmap
        </h3>
        <span className="text-[11px] text-slate-400">Required (JD) vs Resume</span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs border-separate border-spacing-1">
          <thead>
            <tr className="text-slate-500 dark:text-slate-400">
              <th className="text-left font-medium py-1 pr-2">Status</th>
              <th className="text-center font-medium py-1 px-2">Total</th>
              <th className="text-center font-medium py-1 px-2">Technical</th>
              <th className="text-center font-medium py-1 px-2">Soft</th>
              <th className="text-center font-medium py-1 px-2">Certs</th>
            </tr>
          </thead>
          <tbody>
            {(heatmap || []).map((row) => (
              <tr key={row.status_key}>
                <td className="py-1.5 pr-2 whitespace-nowrap">
                  <div className="flex items-center gap-1.5 text-slate-700 dark:text-slate-200 font-medium">
                    {statusIcon(row.status_key)}
                    <span>{row.status}</span>
                  </div>
                </td>
                <td className={`text-center py-2 px-3 rounded ${cellColor(row.status_key, row.total)}`}>
                  {row.total}
                </td>
                <td className={`text-center py-2 px-3 rounded ${cellColor(row.status_key, row.technical)}`}>
                  {row.technical}
                </td>
                <td className={`text-center py-2 px-3 rounded ${cellColor(row.status_key, row.soft)}`}>
                  {row.soft}
                </td>
                <td className={`text-center py-2 px-3 rounded ${cellColor(row.status_key, row.certification)}`}>
                  {row.certification}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
