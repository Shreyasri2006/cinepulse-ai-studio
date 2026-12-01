import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { Film, Sparkles, Mail, Lock, User, AlertCircle, RefreshCw, ArrowRight } from 'lucide-react';

export const AuthScreen: React.FC = () => {
  const { login, register, googleClientId } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login(email, password);
      } else {
        await register(name, email, password);
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-studio-950 light:bg-slate-100 flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-brand-violet/20 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-brand-cyan/20 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 w-full max-w-md rounded-2xl bg-studio-900/95 light:bg-white border border-white/10 light:border-slate-200 shadow-2xl p-7 space-y-6">
        {/* Studio Branding */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 via-brand-violet to-brand-cyan flex items-center justify-center mx-auto shadow-lg shadow-brand-500/30">
            <Film className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-xl font-extrabold text-white light:text-slate-900">
            CinePulse <span className="text-brand-violet font-mono text-sm">STUDIO</span>
          </h1>
          <p className="text-xs text-slate-400 light:text-slate-600">
            Sign in to access your AI video projects, media library, and FFmpeg render studio.
          </p>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-studio-850 light:bg-slate-100 border border-white/5 light:border-slate-200 text-xs">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`py-2 rounded-lg font-bold transition-colors ${
              mode === 'login'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white light:hover:text-slate-900'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`py-2 rounded-lg font-bold transition-colors ${
              mode === 'register'
                ? 'bg-brand-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white light:hover:text-slate-900'
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {mode === 'register' && (
            <div className="space-y-1.5">
              <label className="text-slate-300 light:text-slate-700 font-semibold block">
                Full Name
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={e => setName(e.target.value)}
                  placeholder="Alex Creator"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold block">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="creator@studio.ai"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="text-slate-300 light:text-slate-700 font-semibold block">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-studio-850 light:bg-slate-50 border border-white/10 light:border-slate-300 text-white light:text-slate-900 focus:outline-none focus:border-brand-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-brand-600 via-brand-violet to-brand-cyan text-white font-bold text-xs shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 hover:opacity-95 transition-all disabled:opacity-50"
          >
            {submitting ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <Sparkles className="w-4 h-4" />
            )}
            <span>
              {submitting
                ? mode === 'login'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'login'
                ? 'Sign In to Studio'
                : 'Create Studio Account'}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </form>

        {googleClientId ? (
          <div className="pt-2 border-t border-white/10 light:border-slate-200 text-center text-[11px] text-emerald-400">
            Google OAuth configured (`GOOGLE_CLIENT_ID`).
          </div>
        ) : (
          <div className="pt-2 border-t border-white/10 light:border-slate-200 text-center text-[10px] text-slate-500">
            Secured with Prisma ORM & scrypt session hashing.
          </div>
        )}
      </div>
    </div>
  );
};
