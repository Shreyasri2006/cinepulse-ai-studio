import React from 'react';
import { useStudio } from '../../context/StudioContext';
import { CheckCircle2, Info, AlertTriangle } from 'lucide-react';

export const ToastContainer: React.FC = () => {
  const { toasts } = useStudio();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm pointer-events-none">
      {toasts.map(toast => {
        let Icon = Info;
        let borderClass = 'border-brand-500/30 bg-studio-850/95 text-slate-100';
        let iconClass = 'text-brand-400';

        if (toast.type === 'success') {
          Icon = CheckCircle2;
          borderClass = 'border-emerald-500/40 bg-studio-850/95 text-slate-100';
          iconClass = 'text-emerald-400';
        } else if (toast.type === 'error') {
          Icon = AlertTriangle;
          borderClass = 'border-rose-500/40 bg-studio-850/95 text-slate-100';
          iconClass = 'text-rose-400';
        }

        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-lg shadow-xl backdrop-blur-md border ${borderClass} transition-all duration-300 animate-fade-in text-xs font-medium`}
          >
            <Icon className={`w-4 h-4 shrink-0 ${iconClass}`} />
            <span>{toast.message}</span>
          </div>
        );
      })}
    </div>
  );
};
