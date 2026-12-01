import React, { useState } from 'react';
import { useStudio } from '../../context/StudioContext';
import { Project } from '../../types';
import {
  Plus,
  Wand2,
  FileVideo,
  Image as ImageIcon,
  Scissors,
  Mic2,
  Subtitles,
  Search,
  SlidersHorizontal,
  Clock,
  MoreVertical,
  Copy,
  Trash2,
  Play,
  Film,
  Sparkles
} from 'lucide-react';

export const DashboardView: React.FC = () => {
  const {
    projects,
    selectProject,
    createNewProject,
    duplicateProject,
    softDeleteProject,
    setCurrentView,
    styles
  } = useStudio();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStyle, setSelectedStyle] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);

  const activeProjects = projects.filter(p => !p.isTrash);

  const filteredProjects = activeProjects
    .filter(p => {
      const matchSearch =
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
      const matchStyle = selectedStyle === 'all' || p.settings.defaultStyle === selectedStyle;
      return matchSearch && matchStyle;
    })
    .sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const handleOpenProject = async (proj: Project, targetView: 'editor' | 'generator' | 'script-video' = 'editor') => {
    await selectProject(proj.id);
    setCurrentView(targetView);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 space-y-8 bg-studio-950 light:bg-slate-100">
      {/* Hero Welcome & Quick Studio Actions */}
      <div className="relative rounded-2xl overflow-hidden p-6 md:p-8 bg-gradient-to-r from-studio-900 via-studio-850 to-studio-900 light:from-white light:via-slate-50 light:to-white border border-white/10 light:border-slate-200 shadow-xl">
        <div className="absolute top-0 right-0 w-96 h-96 bg-brand-violet/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-brand-500/10 text-brand-400 border border-brand-500/30 mb-3">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Next-Generation AI Video Creation Studio</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white light:text-slate-900 mb-2">
            Transform Text, Scripts & Images into Cinematic Videos
          </h1>
          <p className="text-slate-400 light:text-slate-600 text-sm mb-6 leading-relaxed">
            Create ultra-realistic scenes, Pixar-inspired 3D animations, studio narrations and synchronized subtitles with fine-grained multi-track control.
          </p>

          {/* Quick Action Tiles */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            <button
              onClick={() => createNewProject()}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-brand-600/20 hover:bg-brand-600/30 border border-brand-500/40 text-brand-300 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-brand-600 flex items-center justify-center text-white mb-2 shadow-md group-hover:scale-105 transition-transform">
                <Plus className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold">New Project</span>
            </button>

            <button
              onClick={() => setCurrentView('generator')}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-studio-800/80 light:bg-white hover:border-brand-500/40 border border-white/5 light:border-slate-200 text-slate-200 light:text-slate-800 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-indigo-600/20 text-brand-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Wand2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">AI Video Gen</span>
            </button>

            <button
              onClick={() => setCurrentView('script-video')}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-studio-800/80 light:bg-white hover:border-brand-500/40 border border-white/5 light:border-slate-200 text-slate-200 light:text-slate-800 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-violet-600/20 text-violet-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <FileVideo className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Script to Video</span>
            </button>

            <button
              onClick={() => setCurrentView('editor')}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-studio-800/80 light:bg-white hover:border-brand-500/40 border border-white/5 light:border-slate-200 text-slate-200 light:text-slate-800 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-cyan-600/20 text-cyan-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Scissors className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Video Editor</span>
            </button>

            <button
              onClick={() => setCurrentView('voice-studio')}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-studio-800/80 light:bg-white hover:border-brand-500/40 border border-white/5 light:border-slate-200 text-slate-200 light:text-slate-800 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-emerald-600/20 text-emerald-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Mic2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Voice Studio</span>
            </button>

            <button
              onClick={() => setCurrentView('subtitles')}
              className="flex flex-col items-center justify-center p-3 rounded-xl bg-studio-800/80 light:bg-white hover:border-brand-500/40 border border-white/5 light:border-slate-200 text-slate-200 light:text-slate-800 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-amber-600/20 text-amber-400 flex items-center justify-center mb-2 group-hover:scale-105 transition-transform">
                <Subtitles className="w-4 h-4" />
              </div>
              <span className="text-xs font-semibold">Subtitles</span>
            </button>
          </div>
        </div>
      </div>

      {/* Projects Management Header: Search, Filters, Sort */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white light:text-slate-900 flex items-center gap-2">
              <span>My Projects</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-studio-800 light:bg-slate-200 text-slate-400 font-mono">
                {filteredProjects.length}
              </span>
            </h2>
            <p className="text-xs text-slate-400 light:text-slate-600">
              Manage your AI video productions, storyboards, and export renders
            </p>
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search projects or tags..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 text-xs text-slate-100 light:text-slate-900 placeholder:text-slate-500 w-56 focus:outline-none focus:border-brand-500"
              />
            </div>

            {/* Style Filter */}
            <select
              value={selectedStyle}
              onChange={e => setSelectedStyle(e.target.value)}
              className="py-1.5 px-3 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 text-xs text-slate-300 light:text-slate-700 focus:outline-none focus:border-brand-500"
            >
              <option value="all">All Styles</option>
              {styles.map(s => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            {/* Sort Dropdown */}
            <select
              value={sortBy}
              onChange={e => setSortBy(e.target.value as any)}
              className="py-1.5 px-3 rounded-lg bg-studio-900 light:bg-white border border-white/10 light:border-slate-300 text-xs text-slate-300 light:text-slate-700 focus:outline-none focus:border-brand-500"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="title">Project Title</option>
            </select>
          </div>
        </div>

        {/* Project Cards Grid */}
        {filteredProjects.length === 0 ? (
          <div className="p-12 text-center rounded-xl border border-dashed border-white/10 light:border-slate-300 bg-studio-900/40 light:bg-white/40">
            <Film className="w-10 h-10 text-slate-600 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-300 light:text-slate-700 mb-1">
              No matching projects found
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Try adjusting your search criteria or create a new video project.
            </p>
            <button
              onClick={() => createNewProject()}
              className="px-4 py-2 rounded-lg bg-brand-600 text-white text-xs font-semibold hover:bg-brand-500 transition-colors"
            >
              Create New Video Project
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {filteredProjects.map(proj => (
              <div
                key={proj.id}
                className="group relative rounded-xl overflow-hidden bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 hover:border-brand-500/50 transition-all hover:shadow-xl hover:shadow-brand-500/5 flex flex-col"
              >
                {/* Thumbnail & Video Preview Trigger */}
                <div
                  onClick={() => handleOpenProject(proj, 'editor')}
                  className="relative aspect-video bg-studio-950 overflow-hidden cursor-pointer"
                >
                  <img
                    src={proj.thumbnail}
                    alt={proj.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-studio-950/80 via-transparent to-transparent opacity-80" />

                  {/* Play Overlay */}
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-studio-950/40 backdrop-blur-[2px]">
                    <div className="w-10 h-10 rounded-full bg-brand-600/90 text-white flex items-center justify-center shadow-lg transform group-hover:scale-110 transition-transform">
                      <Play className="w-4 h-4 ml-0.5 fill-current" />
                    </div>
                  </div>

                  {/* Badges on Thumbnail */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-studio-950/80 text-brand-300 backdrop-blur-md border border-white/10">
                      {proj.aspectRatio}
                    </span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-studio-950/80 text-cyan-300 backdrop-blur-md border border-white/10">
                      {proj.resolution}
                    </span>
                  </div>

                  <div className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-black/80 text-white">
                    {proj.duration}s
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-4 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <h3
                        onClick={() => handleOpenProject(proj, 'editor')}
                        className="text-xs font-bold text-slate-100 light:text-slate-900 hover:text-brand-400 cursor-pointer line-clamp-1"
                        title={proj.title}
                      >
                        {proj.title}
                      </h3>

                      {/* Options Menu Button */}
                      <div className="relative">
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            setActiveMenuId(activeMenuId === proj.id ? null : proj.id);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-200 light:hover:text-slate-700 rounded"
                        >
                          <MoreVertical className="w-3.5 h-3.5" />
                        </button>

                        {/* Options Dropdown */}
                        {activeMenuId === proj.id && (
                          <div
                            onMouseLeave={() => setActiveMenuId(null)}
                            className="absolute right-0 top-full mt-1 w-44 rounded-lg bg-studio-850 light:bg-white border border-white/10 light:border-slate-200 shadow-xl py-1 z-30"
                          >
                            <button
                              onClick={() => {
                                handleOpenProject(proj, 'editor');
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-slate-200 light:text-slate-800 hover:bg-white/5 light:hover:bg-slate-100 flex items-center gap-2"
                            >
                              <Scissors className="w-3 h-3 text-brand-400" />
                              <span>Open in Editor</span>
                            </button>
                            <button
                              onClick={() => {
                                duplicateProject(proj.id);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-slate-200 light:text-slate-800 hover:bg-white/5 light:hover:bg-slate-100 flex items-center gap-2"
                            >
                              <Copy className="w-3 h-3 text-cyan-400" />
                              <span>Duplicate</span>
                            </button>
                            <button
                              onClick={() => {
                                softDeleteProject(proj.id);
                                setActiveMenuId(null);
                              }}
                              className="w-full text-left px-3 py-1.5 text-xs text-rose-400 hover:bg-rose-500/10 flex items-center gap-2 border-t border-white/5 light:border-slate-100 mt-1 pt-1"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>Move to Trash</span>
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    <p className="text-[11px] text-slate-400 light:text-slate-600 line-clamp-2 mb-3 leading-relaxed">
                      {proj.description}
                    </p>
                  </div>

                  {/* Card Footer: Tags & Modified Date */}
                  <div className="pt-2 border-t border-white/5 light:border-slate-100 flex items-center justify-between text-[10px] text-slate-500">
                    <div className="flex items-center gap-1 overflow-hidden">
                      {proj.tags.slice(0, 2).map((tag, tIdx) => (
                        <span
                          key={tIdx}
                          className="px-1.5 py-0.5 rounded bg-studio-800 light:bg-slate-100 text-slate-400 light:text-slate-600"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <div className="flex items-center gap-1 shrink-0 font-mono">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(proj.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
