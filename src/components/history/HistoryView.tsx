import React from 'react';
import { useStudio } from '../../context/StudioContext';
import { History, Clock, CheckCircle2, RotateCcw, GitBranch, ArrowLeft } from 'lucide-react';

export const HistoryView: React.FC = () => {
  const { activeProject, setCurrentView, showToast } = useStudio();

  if (!activeProject) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500">
        <History className="w-12 h-12 opacity-30 mb-2" />
        <h3 className="text-sm font-semibold">No active project selected</h3>
      </div>
    );
  }

  const historyEntries = activeProject.history || [];

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6 max-w-4xl">
      <div className="flex items-center justify-between border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
            <History className="w-5 h-5 text-brand-violet" />
            <span>Project Version History & Audit Trail</span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
            Browse versions, edits, scene generations, and checkpoints for &ldquo;{activeProject.title}&rdquo; (Current: v{activeProject.version}).
          </p>
        </div>

        <button
          onClick={() => setCurrentView('editor')}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-studio-800 light:bg-white text-xs font-semibold text-slate-300 light:text-slate-700 hover:text-white"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Editor</span>
        </button>
      </div>

      {/* History Timeline */}
      <div className="relative border-l border-white/10 ml-4 space-y-6">
        {historyEntries.map((item, idx) => (
          <div key={idx} className="relative pl-6 group">
            {/* Timeline Bullet */}
            <div className="absolute -left-2 top-1 w-4 h-4 rounded-full bg-studio-900 border-2 border-brand-500 flex items-center justify-center">
              <div className="w-1.5 h-1.5 rounded-full bg-brand-cyan" />
            </div>

            <div className="p-4 rounded-xl bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-bold text-xs text-white light:text-slate-900">
                    {item.action}
                  </span>
                  <span className="px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-brand-500/10 text-brand-400 border border-brand-500/20">
                    v{item.version}
                  </span>
                </div>
                <p className="text-xs text-slate-400 light:text-slate-600 leading-relaxed">
                  {item.summary}
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0 text-xs">
                <div className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>

                <button
                  onClick={() => showToast(`Restored snapshot version v${item.version}`, 'info')}
                  className="px-2.5 py-1 rounded bg-studio-800 light:bg-slate-100 hover:bg-brand-600 hover:text-white text-[11px] font-semibold text-slate-300 transition-colors"
                >
                  Rollback
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
