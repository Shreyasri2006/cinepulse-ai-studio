import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import {
  Film,
  Sun,
  Moon,
  Sparkles,
  Download,
  FolderOpen,
  ChevronDown,
  Monitor,
  Check,
  Edit2,
  LogOut
} from 'lucide-react';

export const Header: React.FC = () => {
  const { user, isStaticMode, logout } = useAuth();
  const {
    activeProject,
    projects,
    selectProject,
    updateActiveProject,
    isAssistantOpen,
    setIsAssistantOpen,
    setIsExportOpen,
    showToast
  } = useStudio();

  const { theme, setTheme, resolvedTheme } = useTheme();
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [isProjectDropdownOpen, setIsProjectDropdownOpen] = useState(false);

  const handleTitleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (titleInput.trim() && activeProject) {
      updateActiveProject({ title: titleInput.trim() }, `Renamed project to "${titleInput.trim()}"`);
      showToast(`Renamed project to "${titleInput.trim()}"`, 'success');
    }
    setIsEditingTitle(false);
  };

  const startEditTitle = () => {
    if (activeProject) {
      setTitleInput(activeProject.title);
      setIsEditingTitle(true);
    }
  };

  return (
    <header className="h-14 border-b border-white/10 bg-studio-900/90 light:bg-white/90 backdrop-blur-md px-4 flex items-center justify-between z-30 select-none">
      {/* Left: Studio Branding & Project Title */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-brand-600 via-brand-violet to-brand-cyan flex items-center justify-center shadow-lg shadow-brand-500/20">
            <Film className="w-4 h-4 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold tracking-tight text-sm text-slate-100 light:text-slate-900">
                CinePulse <span className="text-brand-violet font-mono text-xs">STUDIO</span>
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-brand-500/15 text-brand-400 border border-brand-500/30">
                AI v4.2
              </span>
            </div>
          </div>
        </div>

        <div className="h-5 w-px bg-white/10 light:bg-slate-200" />

        {/* Project Selector & Inline Renamer */}
        <div className="relative">
          {activeProject ? (
            <div className="flex items-center gap-2">
              {isEditingTitle ? (
                <form onSubmit={handleTitleSubmit} className="flex items-center gap-1">
                  <input
                    type="text"
                    value={titleInput}
                    onChange={e => setTitleInput(e.target.value)}
                    autoFocus
                    onBlur={() => setIsEditingTitle(false)}
                    className="bg-studio-800 light:bg-slate-100 text-xs text-slate-100 light:text-slate-900 px-2 py-1 rounded border border-brand-500/50 outline-none w-48 font-medium"
                  />
                  <button type="submit" className="p-1 text-brand-400 hover:text-brand-300">
                    <Check className="w-3.5 h-3.5" />
                  </button>
                </form>
              ) : (
                <div className="flex items-center gap-1.5 group">
                  <button
                    onClick={() => setIsProjectDropdownOpen(!isProjectDropdownOpen)}
                    className="flex items-center gap-2 px-2.5 py-1 rounded-md text-xs font-semibold text-slate-200 light:text-slate-800 hover:bg-white/5 light:hover:bg-slate-100 transition-colors border border-transparent hover:border-white/10"
                  >
                    <span className="truncate max-w-[200px]">{activeProject.title}</span>
                    <ChevronDown className="w-3 h-3 text-slate-400" />
                  </button>
                  <button
                    onClick={startEditTitle}
                    title="Rename Project"
                    className="opacity-0 group-hover:opacity-100 p-1 text-slate-400 hover:text-slate-200 transition-opacity"
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Project Dropdown */}
              {isProjectDropdownOpen && (
                <div className="absolute top-full left-0 mt-2 w-64 bg-studio-850 light:bg-white rounded-lg shadow-2xl border border-white/10 light:border-slate-200 py-1.5 z-50">
                  <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                    Switch Project
                  </div>
                  <div className="max-h-56 overflow-y-auto">
                    {projects.filter(p => !p.isTrash).map(p => (
                      <button
                        key={p.id}
                        onClick={() => {
                          selectProject(p.id);
                          setIsProjectDropdownOpen(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-white/5 light:hover:bg-slate-100 transition-colors ${
                          p.id === activeProject.id ? 'text-brand-400 font-semibold bg-brand-500/10' : 'text-slate-300 light:text-slate-700'
                        }`}
                      >
                        <span className="truncate">{p.title}</span>
                        <span className="text-[10px] text-slate-500">{p.resolution}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <span className="text-xs text-slate-400">No project selected</span>
          )}
        </div>
      </div>

      {/* Right: Controls, Theme Switcher, AI Assistant & Export */}
      <div className="flex items-center gap-3">
        {/* Project Meta Badges */}
        {activeProject && (
          <div className="hidden lg:flex items-center gap-2 text-xs">
            <span className="px-2 py-0.5 rounded bg-studio-800 light:bg-slate-100 text-slate-300 light:text-slate-700 border border-white/5 text-[11px] font-mono">
              {activeProject.aspectRatio}
            </span>
            <span className="px-2 py-0.5 rounded bg-studio-800 light:bg-slate-100 text-slate-300 light:text-slate-700 border border-white/5 text-[11px] font-mono">
              {activeProject.resolution} @ {activeProject.fps}fps
            </span>
          </div>
        )}

        {/* Theme Mode Toggle (Dark / Light / System) */}
        <div className="flex items-center bg-studio-800 light:bg-slate-200 p-0.5 rounded-lg border border-white/5 light:border-slate-300">
          <button
            onClick={() => setTheme('dark')}
            title="Dark Theme"
            className={`p-1.5 rounded-md transition-all ${
              theme === 'dark' ? 'bg-studio-900 text-brand-violet shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setTheme('light')}
            title="Light Theme"
            className={`p-1.5 rounded-md transition-all ${
              theme === 'light' ? 'bg-white text-brand-violet shadow-sm' : 'text-slate-400 hover:text-slate-600'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setTheme('system')}
            title="System Theme"
            className={`p-1.5 rounded-md transition-all ${
              theme === 'system' ? 'bg-studio-700 text-brand-cyan shadow-sm' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* AI Creative Assistant Toggle */}
        <button
          onClick={() => setIsAssistantOpen(!isAssistantOpen)}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all border ${
            isAssistantOpen
              ? 'bg-brand-violet/20 text-brand-300 border-brand-violet/50 shadow-md shadow-brand-violet/20'
              : 'bg-studio-800 light:bg-slate-100 text-slate-300 light:text-slate-700 border-white/10 hover:border-brand-500/40'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-brand-violet animate-pulse" />
          <span className="hidden sm:inline">AI Director</span>
        </button>

        {/* Export Button */}
        <button
          onClick={() => setIsExportOpen(true)}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white bg-gradient-to-r from-brand-600 to-brand-violet hover:from-brand-500 hover:to-brand-400 transition-all shadow-md shadow-brand-500/25 active:scale-95"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export</span>
        </button>

        {/* Signed-in User Badge & Logout */}
        {user && (
          <div className="flex items-center gap-1.5 pl-2 border-l border-white/10 light:border-slate-300">
            <div
              title={user.email}
              className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-studio-800 light:bg-slate-100 border border-white/10 light:border-slate-300 text-[11px] font-semibold text-slate-200 light:text-slate-700"
            >
              <span className="w-5 h-5 rounded-full bg-brand-600/30 text-brand-300 light:text-brand-600 flex items-center justify-center text-[10px] font-bold">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden lg:inline max-w-[90px] truncate">{user.name}</span>
            </div>
            {!isStaticMode && (
              <button
                onClick={logout}
                title="Sign Out"
                className="p-1.5 rounded-lg bg-studio-800 light:bg-slate-100 hover:bg-rose-500/15 text-slate-400 hover:text-rose-400 border border-white/10 light:border-slate-300 transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
