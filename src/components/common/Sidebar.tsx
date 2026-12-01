import React from 'react';
import { useStudio } from '../../context/StudioContext';
import { StudioView } from '../../types';
import {
  LayoutDashboard,
  Wand2,
  FileVideo,
  Scissors,
  Mic2,
  Subtitles,
  FolderOpen,
  LayoutGrid,
  History,
  Trash2,
  Settings,
  PlusCircle,
  Film
} from 'lucide-react';

interface NavItem {
  id: StudioView;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

export const Sidebar: React.FC = () => {
  const { currentView, setCurrentView, createNewProject, projects } = useStudio();

  const trashCount = projects.filter(p => p.isTrash).length;

  const mainNav: NavItem[] = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'generator', label: 'AI Video Gen', icon: Wand2, badge: 'AI' },
    { id: 'script-video', label: 'Script to Video', icon: FileVideo },
    { id: 'editor', label: 'Video Editor', icon: Scissors },
    { id: 'voice-studio', label: 'Voice Studio', icon: Mic2 },
    { id: 'subtitles', label: 'Subtitles', icon: Subtitles },
    { id: 'templates', label: 'Templates', icon: LayoutGrid },
    { id: 'media-library', label: 'Media Library', icon: FolderOpen },
  ];

  const bottomNav: NavItem[] = [
    { id: 'history', label: 'Version History', icon: History },
    { id: 'trash', label: 'Trash', icon: Trash2, badge: trashCount > 0 ? String(trashCount) : undefined },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-60 border-r border-white/10 bg-studio-900/95 light:bg-slate-50/95 flex flex-col justify-between py-3 px-2 select-none z-20 shrink-0">
      <div className="space-y-4">
        {/* Create New Video Action */}
        <div className="px-2">
          <button
            onClick={() => createNewProject()}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-brand-600 via-brand-violet to-brand-500 hover:opacity-95 transition-all shadow-lg shadow-brand-600/20 active:scale-[0.98]"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Create New Video</span>
          </button>
        </div>

        {/* Studio Primary Navigation */}
        <div className="space-y-1">
          <div className="px-3 pb-1 text-[10px] font-bold text-slate-400 light:text-slate-500 uppercase tracking-wider">
            Studio Suite
          </div>
          {mainNav.map(item => {
            const Icon = item.icon;
            const isActive = currentView === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setCurrentView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-brand-500/15 text-brand-400 light:text-brand-600 font-semibold border border-brand-500/30'
                    : 'text-slate-300 light:text-slate-700 hover:bg-white/5 light:hover:bg-slate-200/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-brand-400 light:text-brand-600' : 'text-slate-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] font-bold ${
                    isActive ? 'bg-brand-500 text-white' : 'bg-studio-800 light:bg-slate-200 text-slate-400'
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Nav: History, Trash, Settings */}
      <div className="space-y-1 border-t border-white/5 light:border-slate-200 pt-3">
        <div className="px-3 pb-1 text-[10px] font-bold text-slate-400 light:text-slate-500 uppercase tracking-wider">
          Management
        </div>
        {bottomNav.map(item => {
          const Icon = item.icon;
          const isActive = currentView === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setCurrentView(item.id)}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                isActive
                  ? 'bg-brand-500/15 text-brand-400 light:text-brand-600 font-semibold border border-brand-500/30'
                  : 'text-slate-300 light:text-slate-700 hover:bg-white/5 light:hover:bg-slate-200/60'
              }`}
            >
              <div className="flex items-center gap-2.5">
                <Icon className={`w-4 h-4 ${isActive ? 'text-brand-400 light:text-brand-600' : 'text-slate-400'}`} />
                <span>{item.label}</span>
              </div>
              {item.badge && (
                <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-brand-rose/20 text-brand-rose">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Project Storage Status Meter */}
        <div className="px-3 pt-3">
          <div className="p-2.5 rounded-lg bg-studio-850 light:bg-slate-200/60 border border-white/5 light:border-slate-300 text-[11px]">
            <div className="flex justify-between items-center text-slate-400 light:text-slate-600 mb-1">
              <span>Cloud Storage</span>
              <span className="font-mono text-[10px]">2.4 / 50 GB</span>
            </div>
            <div className="w-full h-1.5 bg-studio-700 light:bg-slate-300 rounded-full overflow-hidden">
              <div className="h-full bg-gradient-to-r from-brand-violet to-brand-cyan rounded-full w-[12%]" />
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};
