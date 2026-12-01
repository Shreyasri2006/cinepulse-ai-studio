import React from 'react';
import { useAuth } from './context/AuthContext';
import { useStudio } from './context/StudioContext';
import { AuthScreen } from './components/auth/AuthScreen';
import { Header } from './components/common/Header';
import { Sidebar } from './components/common/Sidebar';
import { ToastContainer } from './components/common/ToastContainer';
import { DashboardView } from './components/dashboard/DashboardView';
import { VideoGeneratorView } from './components/generator/VideoGeneratorView';
import { ScriptToVideoView } from './components/script/ScriptToVideoView';
import { EditorWorkspace } from './components/editor/EditorWorkspace';
import { VoiceStudioView } from './components/voice/VoiceStudioView';
import { SubtitleGeneratorView } from './components/subtitles/SubtitleGeneratorView';
import { MediaLibraryView } from './components/media/MediaLibraryView';
import { TemplatesView } from './components/templates/TemplatesView';
import { HistoryView } from './components/history/HistoryView';
import { TrashView } from './components/trash/TrashView';
import { SettingsView } from './components/settings/SettingsView';
import { AIAssistantDrawer } from './components/assistant/AIAssistantDrawer';
import { ExportModal } from './components/export/ExportModal';

export const App: React.FC = () => {
  const { user, authLoading } = useAuth();
  const { currentView } = useStudio();

  if (authLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-studio-950 light:bg-slate-100 text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-brand-violet border-t-transparent animate-spin" />
          <p className="text-xs font-medium text-slate-400">Initializing CinePulse Studio...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-studio-950 light:bg-slate-100 text-slate-100 light:text-slate-900 font-sans">
      {/* Studio Master Header */}
      <Header />

      {/* Main Studio Body: Sidebar + Active View Workspace */}
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar />

        <main className="flex-1 flex flex-col overflow-hidden relative">
          {currentView === 'dashboard' && <DashboardView />}
          {currentView === 'generator' && <VideoGeneratorView />}
          {currentView === 'script-video' && <ScriptToVideoView />}
          {currentView === 'editor' && <EditorWorkspace />}
          {currentView === 'voice-studio' && <VoiceStudioView />}
          {currentView === 'subtitles' && <SubtitleGeneratorView />}
          {currentView === 'media-library' && <MediaLibraryView />}
          {currentView === 'templates' && <TemplatesView />}
          {currentView === 'history' && <HistoryView />}
          {currentView === 'trash' && <TrashView />}
          {currentView === 'settings' && <SettingsView />}
        </main>

        {/* Slide-over Contextual AI Creative Director Assistant */}
        <AIAssistantDrawer />
      </div>

      {/* Global Video Export Modal */}
      <ExportModal />

      {/* Notifications Toast System */}
      <ToastContainer />
    </div>
  );
};
