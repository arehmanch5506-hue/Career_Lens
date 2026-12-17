import React, { useState } from 'react';
import { Check, X, Edit3, Sparkles } from 'lucide-react';
import { analysisApi } from '../api/client';

export interface SuggestionItem {
  id: number;
  original_sentence: string;
  improved_sentence: string;
  style: string;
  reason: string;
  relevant_requirement: string;
  expected_benefit: string;
  status: string;
}

interface FeedbackLoopTableProps {
  suggestions: SuggestionItem[];
  onUpdated?: (updated: SuggestionItem) => void;
}

export const FeedbackLoopTable: React.FC<FeedbackLoopTableProps> = ({
  suggestions,
  onUpdated,
}) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editText, setEditText] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const handleAction = async (sug: SuggestionItem, status: 'accepted' | 'rejected' | 'edited', text?: string) => {
    setBusyId(sug.id);
    try {
      const res = await analysisApi.updateSuggestion(sug.id, status, text);
      onUpdated?.({ ...sug, status: res.status, improved_sentence: res.improved_sentence });
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="card-surface p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-400" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            AI Feedback Loop
          </h3>
        </div>
        <span className="text-[11px] text-slate-400">Evidence-preserving rewrites</span>
      </div>

      {suggestions.length === 0 ? (
        <p className="text-xs text-slate-400 py-6 text-center">
          No weak bullet points detected in this resume.
        </p>
      ) : (
        <div className="divide-y divide-slate-200 dark:divide-slate-800/80">
          <div className="grid grid-cols-12 pb-2 text-[11px] font-medium text-slate-400">
            <div className="col-span-4">Weak Bullets</div>
            <div className="col-span-6">AI Suggested Rewrite</div>
            <div className="col-span-2 text-right">Action</div>
          </div>

          {suggestions.map((sug, idx) => (
            <div key={sug.id} className="grid grid-cols-12 gap-3 py-3 items-start text-xs">
              <div className="col-span-4 text-slate-600 dark:text-slate-300">
                <span className="text-slate-400 mr-1.5">{idx + 1}</span>
                • {sug.original_sentence}
              </div>

              <div className="col-span-6">
                {editingId === sug.id ? (
                  <div className="space-y-1.5">
                    <textarea
                      value={editText}
                      onChange={(e) => setEditText(e.target.value)}
                      rows={2}
                      className="w-full rounded-md bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700 p-2 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleAction(sug, 'edited', editText)}
                        disabled={busyId === sug.id}
                        className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px]"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-2 py-1 rounded bg-slate-700 text-slate-200 text-[11px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-slate-800 dark:text-slate-100">• {sug.improved_sentence}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{sug.reason}</p>
                  </div>
                )}
              </div>

              <div className="col-span-2 flex items-center justify-end gap-1">
                {sug.status === 'accepted' || sug.status === 'edited' ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 text-[10px] font-medium">
                    {sug.status}
                  </span>
                ) : sug.status === 'rejected' ? (
                  <span className="px-2 py-0.5 rounded-full bg-red-500/20 text-red-400 text-[10px] font-medium">
                    rejected
                  </span>
                ) : (
                  <>
                    <button
                      onClick={() => handleAction(sug, 'accepted')}
                      disabled={busyId === sug.id}
                      title="Accept"
                      className="p-1 rounded hover:bg-emerald-500/20 text-emerald-400"
                    >
                      <Check className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => {
                        setEditingId(sug.id);
                        setEditText(sug.improved_sentence);
                      }}
                      title="Edit"
                      className="p-1 rounded hover:bg-slate-700 text-slate-400"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleAction(sug, 'rejected')}
                      disabled={busyId === sug.id}
                      title="Reject"
                      className="p-1 rounded hover:bg-red-500/20 text-red-400"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
