import React from 'react';
import { VideoCanvasPreview } from './VideoCanvasPreview';
import { TimelineEditor } from './TimelineEditor';
import { EffectsInspectorPanel } from './EffectsInspectorPanel';

export const EditorWorkspace: React.FC = () => {
  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden bg-studio-950 light:bg-slate-100">
      {/* Top Half: Video Canvas Monitor & Properties/Effects Inspector */}
      <div className="flex-1 flex overflow-hidden p-3 gap-3 min-h-[360px] max-h-[55vh]">
        {/* Main Video Monitor */}
        <div className="flex-1 flex flex-col min-w-0">
          <VideoCanvasPreview />
        </div>

        {/* Right Properties Inspector */}
        <div className="hidden lg:flex shrink-0">
          <EffectsInspectorPanel />
        </div>
      </div>

      {/* Bottom Half: Multi-Track Timeline */}
      <div className="h-[45vh] min-h-[260px] px-3 pb-3">
        <TimelineEditor />
      </div>
    </div>
  );
};
