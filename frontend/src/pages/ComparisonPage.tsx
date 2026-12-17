import React, { useEffect, useState } from 'react';
import { GitCompare } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';
import { resumesApi } from '../api/client';

export const ComparisonPage: React.FC = () => {
  const [resumes, setResumes] = useState<any[]>([]);
  const [id1, setId1] = useState<number | ''>('');
  const [id2, setId2] = useState<number | ''>('');
  const [comparison, setComparison] = useState<any>(null);

  useEffect(() => {
    resumesApi.list().then((list) => {
      setResumes(list);
      if (list[0]) setId1(list[0].id);
      if (list[1]) setId2(list[1].id);
    });
  }, []);

  const compare = async () => {
    if (!id1 || !id2) return;
    const res = await resumesApi.compare(Number(id1), Number(id2));
    setComparison(res);
  };

  const chartData = comparison
    ? [
        { name: 'Skills', Base: comparison.base_resume.skill_count, Target: comparison.target_resume.skill_count },
        { name: 'Sections', Base: comparison.base_resume.sections.length, Target: comparison.target_resume.sections.length },
      ]
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Resume Version Comparison</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Compare two resume versions on skill coverage, sections, and completeness.
        </p>
      </div>

      <div className="card-surface p-5 grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
        <div className="md:col-span-5">
          <label className="block text-xs text-slate-400 mb-1">Base Resume</label>
          <select value={id1} onChange={(e) => setId1(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm">
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-5">
          <label className="block text-xs text-slate-400 mb-1">Comparison Resume</label>
          <select value={id2} onChange={(e) => setId2(Number(e.target.value))} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm">
            {resumes.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
          </select>
        </div>
        <div className="md:col-span-2">
          <button onClick={compare} disabled={!id1 || !id2} className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
            <GitCompare className="w-4 h-4" /> Compare
          </button>
        </div>
      </div>

      {comparison && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 card-surface p-5 h-64">
            <h3 className="text-sm font-semibold mb-2">Metrics Comparison</h3>
            <ResponsiveContainer width="100%" height="85%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0F172A', borderColor: '#334155', fontSize: '12px' }} />
                <Bar dataKey="Base" fill="#64748B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Target" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="lg:col-span-7 card-surface p-5 space-y-3 text-xs">
            <h3 className="text-sm font-semibold">Skill Diff</h3>
            <p className="text-emerald-400">
              <strong>Added in Target:</strong> {comparison.skills_added.join(', ') || 'None'}
            </p>
            <p className="text-red-400">
              <strong>Removed from Base:</strong> {comparison.skills_removed.join(', ') || 'None'}
            </p>
            <p className="text-slate-400">
              <strong>Common Skills:</strong> {comparison.common_skills.join(', ') || 'None'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
