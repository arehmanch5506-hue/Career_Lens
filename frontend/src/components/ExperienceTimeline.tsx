import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
} from 'recharts';

interface ExperienceTimelineProps {
  timelineData: { year: string; readiness: number; milestone: string }[];
  sentimentRadar: Record<string, number>;
}

export const ExperienceTimeline: React.FC<ExperienceTimelineProps> = ({
  timelineData,
  sentimentRadar,
}) => {
  const radarData = Object.entries(sentimentRadar || { Leadership: 65, Technical: 80, Collaborative: 70 }).map(
    ([subject, value]) => ({ subject, value })
  );

  return (
    <div className="card-surface p-5">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        {/* Timeline Chart */}
        <div className="md:col-span-7">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Experience Timeline &amp; Readiness
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timelineData}>
                <defs>
                  <linearGradient id="emeraldFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <XAxis dataKey="year" stroke="#64748B" fontSize={11} />
                <YAxis domain={[0, 100]} stroke="#64748B" fontSize={11} width={32} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0F172A',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#F8FAFC',
                  }}
                />
                <Area
                  type="stepAfter"
                  dataKey="readiness"
                  stroke="#10B981"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#emeraldFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sentiment & Tone Radar */}
        <div className="md:col-span-5">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-2 text-center">
            Sentiment &amp; Tone
          </h3>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="70%" data={radarData}>
                <PolarGrid stroke="#334155" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Radar
                  name="Tone"
                  dataKey="value"
                  stroke="#10B981"
                  fill="#10B981"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
