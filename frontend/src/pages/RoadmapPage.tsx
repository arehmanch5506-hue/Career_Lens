import React, { useEffect, useState } from 'react';
import { Map, Compass, CheckSquare, Square } from 'lucide-react';
import { aiToolsApi } from '../api/client';

export const RoadmapPage: React.FC = () => {
  const [targetRole, setTargetRole] = useState('AI Engineer');
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);

  const loadAll = async () => {
    const [rms, recs] = await Promise.all([aiToolsApi.listRoadmaps(), aiToolsApi.recommendations()]);
    setRoadmaps(rms);
    setRecommendations(recs);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    await aiToolsApi.createRoadmap(targetRole);
    await loadAll();
  };

  const handleToggle = async (roadmapId: number, stageIndex: number, current: boolean) => {
    const updated = await aiToolsApi.toggleRoadmapStage(roadmapId, stageIndex, !current);
    setRoadmaps((prev) => prev.map((r) => (r.id === roadmapId ? updated : r)));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Career Roadmap &amp; Role Recommendations</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Personalized stage-by-stage learning paths and curated role benchmarks based on your verified skills.
        </p>
      </div>

      {/* Generate Roadmap Form */}
      <form onSubmit={handleGenerate} className="card-surface p-5 flex flex-col sm:flex-row gap-3 items-end">
        <div className="flex-1 w-full">
          <label className="block text-xs text-slate-400 mb-1">Target Career Role</label>
          <input
            type="text"
            required
            value={targetRole}
            onChange={(e) => setTargetRole(e.target.value)}
            placeholder="e.g. AI Engineer, Full-Stack Developer"
            className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 text-sm"
          />
        </div>
        <button type="submit" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold">
          <Map className="w-4 h-4" /> Generate Roadmap
        </button>
      </form>

      {/* Roadmaps */}
      {roadmaps.map((rm) => (
        <div key={rm.id} className="card-surface p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">{rm.target_role} Roadmap</h2>
            <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400">
              Level: {rm.current_level}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(rm.stages || []).map((st: any) => (
              <div key={st.stage_index} className="p-4 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-semibold text-emerald-400">{st.stage_title}</h4>
                  <button
                    onClick={() => handleToggle(rm.id, st.stage_index, st.completed)}
                    className="inline-flex items-center gap-1 text-slate-300 hover:text-emerald-400"
                  >
                    {st.completed ? <CheckSquare className="w-4 h-4 text-emerald-500" /> : <Square className="w-4 h-4" />}
                    <span>{st.completed ? 'Done' : 'Mark Done'}</span>
                  </button>
                </div>
                <p><strong>Skills to Learn:</strong> {st.skills_to_learn?.join(', ') || 'All covered!'}</p>
                <p className="text-slate-400"><strong>Project:</strong> {st.practical_project}</p>
                <p className="text-slate-400"><strong>Milestone:</strong> {st.milestone}</p>
              </div>
            ))}
          </div>
        </div>
      ))}

      {/* Role Recommendations */}
      <div className="card-surface p-5 space-y-4">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Compass className="w-4 h-4 text-emerald-400" /> Recommended Career Roles (Curated Benchmarks)
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendations.map((rec, idx) => (
            <div key={idx} className="p-4 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm">{rec.role_title}</span>
                <span className="font-bold text-emerald-400">{rec.readiness_score}%</span>
              </div>
              <p className="text-[11px] text-slate-400">{rec.level} • {rec.source}</p>
              <p className="text-slate-300">{rec.description}</p>
              <p className="text-[11px] text-emerald-400">Matched: {rec.matched_skills.join(', ') || 'None'}</p>
              <p className="text-[11px] text-amber-400">To Learn: {rec.missing_skills.join(', ') || 'None'}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
