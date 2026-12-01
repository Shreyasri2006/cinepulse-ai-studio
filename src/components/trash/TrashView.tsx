import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { Trash2, RotateCcw, AlertTriangle, Film, Clock } from 'lucide-react';

export const TrashView: React.FC = () => {
  const { projects, restoreProject, purgeProject, emptyTrash, showToast } = useStudio();
  const [isConfirmingEmpty, setIsConfirmingEmpty] = useState(false);

  const trashProjects = projects.filter(p => p.isTrash);

  const handleEmptyAll = async () => {
    await emptyTrash();
    setIsConfirmingEmpty(false);
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
            <Trash2 className="w-5 h-5 text-rose-400" />
            <span>Trash Bin</span>
            <span className="text-xs px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 font-mono">
              {trashProjects.length}
            </span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
            Projects placed in the trash can be restored or permanently removed from storage.
          </p>
        </div>

        {trashProjects.length > 0 && (
          <div>
            {isConfirmingEmpty ? (
              <div className="flex items-center gap-2">
                <span className="text-xs text-rose-400 font-semibold">Are you sure?</span>
                <button
                  onClick={handleEmptyAll}
                  className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs"
                >
                  Confirm Empty
                </button>
                <button
                  onClick={() => setIsConfirmingEmpty(false)}
                  className="px-3 py-1.5 rounded-lg bg-studio-800 text-slate-300 text-xs"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsConfirmingEmpty(true)}
                className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/30 font-bold text-xs transition-colors"
              >
                Empty Entire Trash
              </button>
            )}
          </div>
        )}
      </div>

      {/* Trash Projects Grid */}
      {trashProjects.length === 0 ? (
        <div className="p-16 text-center rounded-2xl border border-dashed border-white/10 light:border-slate-300 bg-studio-900/40 light:bg-white/40">
          <Trash2 className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700 mb-1">
            Trash is Empty
          </h3>
          <p className="text-xs text-slate-500">
            No deleted projects in the recycle bin.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {trashProjects.map(proj => (
            <div
              key={proj.id}
              className="rounded-xl overflow-hidden bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-md flex flex-col justify-between"
            >
              <div className="relative aspect-video bg-studio-950 overflow-hidden">
                <img
                  src={proj.thumbnail}
                  alt={proj.title}
                  className="w-full h-full object-cover grayscale opacity-70"
                />
                <div className="absolute top-2 left-2 px-2 py-0.5 rounded text-[10px] bg-black/80 font-mono text-rose-400 font-bold">
                  Trashed
                </div>
              </div>

              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-xs font-bold text-white light:text-slate-900 line-clamp-1">
                    {proj.title}
                  </h3>
                  <p className="text-[11px] text-slate-400 line-clamp-2 mt-1">
                    {proj.description}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-white/5 light:border-slate-100 text-xs">
                  <button
                    onClick={() => restoreProject(proj.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-500/10 hover:bg-brand-500/20 text-brand-400 font-semibold text-xs border border-brand-500/30 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore</span>
                  </button>

                  <button
                    onClick={() => purgeProject(proj.id)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 font-semibold text-xs border border-rose-500/30 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Purge</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
