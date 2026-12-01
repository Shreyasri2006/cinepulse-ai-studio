import React from 'react';
import { useStudio } from '../../context/StudioContext';
import { LayoutGrid, Play, Sparkles, ArrowRight, Film } from 'lucide-react';

const STUDIO_TEMPLATES = [
  {
    id: 'tpl-cyberpunk',
    title: 'Cyberpunk 2099 Movie Trailer',
    style: 'cyberpunk',
    aspectRatio: '16:9' as const,
    duration: 18,
    category: 'Cinematic Sci-Fi',
    thumbnail: 'https://images.unsplash.com/photo-1542751371-adc38448a05e?auto=format&fit=crop&w=1200&q=80',
    description: 'Neon volumetric lights, holographic drones, rain-soaked reflections, accompanied by deep cinematic bass narration.'
  },
  {
    id: 'tpl-pixar',
    title: 'Pixar 3D Whimsical Character Journey',
    style: 'pixar-3d',
    aspectRatio: '16:9' as const,
    duration: 16,
    category: '3D Animation',
    thumbnail: 'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=80',
    description: 'Lovable character rigging, warm sunlight through mossy trees, charming expressive dialogue and acoustic score.'
  },
  {
    id: 'tpl-explainer',
    title: 'Kurzgesagt-Style Science Explainer',
    style: 'educational-animation',
    aspectRatio: '16:9' as const,
    duration: 20,
    category: 'Educational',
    thumbnail: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?auto=format&fit=crop&w=1200&q=80',
    description: 'Clean infographics, flat colorful vector diagrams, fast-paced clear narration and energetic technical beats.'
  },
  {
    id: 'tpl-promo',
    title: 'Viral SaaS Tech Product Commercial',
    style: 'realistic-cinematic',
    aspectRatio: '9:16' as const,
    duration: 15,
    category: 'Social Video & Ads',
    thumbnail: 'https://images.unsplash.com/photo-1508739773434-c26b3d09e071?auto=format&fit=crop&w=1200&q=80',
    description: 'Fast-paced vertical 9:16 social commercial with dynamic pop captions, snappy camera zooms, and high impact transitions.'
  },
  {
    id: 'tpl-anime',
    title: 'Makoto Shinkai Anime Climax',
    style: 'anime-style',
    aspectRatio: '16:9' as const,
    duration: 18,
    category: 'Anime',
    thumbnail: 'https://images.unsplash.com/photo-1578632767115-351597cf2477?auto=format&fit=crop&w=1200&q=80',
    description: 'Vivid starry skies, glowing particle trails, emotive character dialogue and orchestral crescendo.'
  },
  {
    id: 'tpl-vintage',
    title: '1970s Kodachrome Vintage Documentary',
    style: 'vintage-film',
    aspectRatio: '16:9' as const,
    duration: 14,
    category: 'Retro Film',
    thumbnail: 'https://images.unsplash.com/photo-1485846234645-a62644f84728?auto=format&fit=crop&w=1200&q=80',
    description: 'Authentic 16mm grain, warm sepia grading, subtle light leaks and nostalgic calm narration.'
  }
];

export const TemplatesView: React.FC = () => {
  const { createNewProject, setCurrentView, showToast } = useStudio();

  const handleUseTemplate = async (tpl: typeof STUDIO_TEMPLATES[0]) => {
    const proj = await createNewProject({
      title: tpl.title,
      description: tpl.description,
      aspectRatio: tpl.aspectRatio,
      duration: tpl.duration,
      thumbnail: tpl.thumbnail,
      tags: [tpl.category, 'Template Project'],
      settings: {
        defaultStyle: tpl.style,
        defaultVoice: 'voice-marcus-cinema',
        cameraMovement: 'cinematic-tracking',
        lightingPreset: 'volumetric',
        negativePrompt: 'blurry, low quality, artifacts',
        musicVolume: 0.6,
        voiceVolume: 0.95,
        subtitlesEnabled: true,
        subtitleStyle: {
          fontFamily: 'Plus Jakarta Sans',
          fontSize: 22,
          textColor: '#ffffff',
          bgColor: 'rgba(0,0,0,0.7)',
          highlightColor: '#6366f1',
          position: 'bottom',
          animation: 'karaoke',
          outline: true,
        }
      }
    });

    showToast(`Template "${tpl.title}" initialized!`, 'success');
    setCurrentView('editor');
  };

  return (
    <div className="flex-1 overflow-y-auto bg-studio-950 light:bg-slate-100 p-6 space-y-6">
      <div className="border-b border-white/10 pb-4">
        <h1 className="text-xl font-bold text-white light:text-slate-900 flex items-center gap-2">
          <LayoutGrid className="w-5 h-5 text-brand-violet" />
          <span>Production Templates</span>
        </h1>
        <p className="text-xs text-slate-400 light:text-slate-600 mt-1">
          Jumpstart your video creation with pre-configured styles, camera movements, scripts and soundtracks.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {STUDIO_TEMPLATES.map(tpl => (
          <div
            key={tpl.id}
            className="rounded-2xl overflow-hidden bg-studio-900 light:bg-white border border-white/10 light:border-slate-200 shadow-xl flex flex-col justify-between group hover:border-brand-500/50 transition-all"
          >
            <div className="relative aspect-video bg-studio-950 overflow-hidden">
              <img
                src={tpl.thumbnail}
                alt={tpl.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-black/80 text-brand-300 backdrop-blur-md">
                {tpl.aspectRatio} • {tpl.duration}s
              </div>
              <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded text-[10px] font-semibold bg-brand-500/20 text-brand-300 border border-brand-500/30">
                {tpl.category}
              </div>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <h3 className="text-sm font-bold text-white light:text-slate-900 group-hover:text-brand-400 transition-colors">
                  {tpl.title}
                </h3>
                <p className="text-xs text-slate-400 light:text-slate-600 line-clamp-3 mt-1.5 leading-relaxed">
                  {tpl.description}
                </p>
              </div>

              <button
                onClick={() => handleUseTemplate(tpl)}
                className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-brand-600 to-brand-violet hover:opacity-95 text-white font-bold text-xs flex items-center justify-center gap-1.5 shadow-md shadow-brand-500/20 active:scale-[0.98] transition-all"
              >
                <span>Use This Template</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
