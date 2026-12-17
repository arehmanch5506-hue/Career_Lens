import React, { useState } from 'react';
import { Sparkles, Lock, Mail, User as UserIcon, ShieldCheck, Target, FileEdit } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../api/client';

export const AuthPage: React.FC = () => {
  const { login, demoLogin, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setBusy(true);
    try {
      if (mode === 'login') {
        if (!email.trim() && !password.trim()) {
          await demoLogin();
        } else {
          await login(email, password);
        }
      } else if (mode === 'register') {
        await register(email, fullName, password);
      } else {
        if (!resetToken) {
          const res = await authApi.forgotPassword(email);
          setMessage(res.message);
          if (res.reset_token) setResetToken(res.reset_token);
        } else {
          const res = await authApi.resetPassword(resetToken, password);
          setMessage(res.message);
          setMode('login');
        }
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen app-bg flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left Hero Showcase */}
        <div className="lg:col-span-6 space-y-6 p-4 hidden lg:block animate-fade-up">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 text-xs font-medium">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Career Intelligence Platform
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight">
            Understand your potential.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-cyan-400">
              Find your direction.
            </span>
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed max-w-md">
            Analyze your resume against real job descriptions with explainable NLP matching, ATS readiness checks, skill gap roadmaps, and a smart 8-template CV builder.
          </p>

          <div className="grid grid-cols-1 gap-3 max-w-md pt-2">
            {[
              { icon: Target, title: 'Explainable Semantic Matching', desc: 'Weighted NLP scoring across skills, experience, and education.' },
              { icon: ShieldCheck, title: 'ATS Compatibility Scanner', desc: 'Detect formatting, table, font, and keyword gaps instantly.' },
              { icon: FileEdit, title: 'Smart CV Builder & AI Polish', desc: '8 executive designs with live preview and PDF/DOCX export.' },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="card-surface p-3.5 flex items-start gap-3">
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-900 dark:text-white">{title}</p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto card-surface p-8 space-y-6 animate-fade-up">
          <div className="text-center space-y-2">
            <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-950/30">
              <Sparkles className="w-6 h-6" />
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white">CareerLens</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sign in or create a private workspace for your resumes &amp; reports
            </p>
          </div>

          <div className="grid grid-cols-2 bg-slate-100 dark:bg-[#080D1A] p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'login' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'register' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-sm' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-400">
              {error}
            </div>
          )}
          {message && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">
              {message}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Full Name</label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Alex Morgan"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#080D1A] border border-slate-300 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="email"
                  required={mode !== 'login'}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Optional (leave blank for instant auto-login)"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#080D1A] border border-slate-300 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {mode === 'forgot' && resetToken && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">Reset Token</label>
                <input
                  type="text"
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#080D1A] border border-slate-300 dark:border-slate-800 text-xs text-slate-900 dark:text-slate-100"
                />
              </div>
            )}

            {(mode !== 'forgot' || resetToken) && (
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  {mode === 'forgot' ? 'New Password' : 'Password'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="password"
                    required={mode !== 'login'}
                    minLength={mode === 'login' ? undefined : 6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Optional (leave blank for instant auto-login)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-100 dark:bg-[#080D1A] border border-slate-300 dark:border-slate-800 text-sm text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>
            )}

            <button type="submit" disabled={busy} className="w-full btn-primary py-3">
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Login (Auto Sign-In)'
                : mode === 'register'
                ? 'Create Free Account'
                : resetToken
                ? 'Set New Password'
                : 'Generate Reset Token'}
            </button>
          </form>

          <div className="text-center">
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'forgot' ? 'login' : 'forgot');
                setError('');
                setMessage('');
              }}
              className="text-xs text-emerald-400 hover:text-emerald-300 hover:underline"
            >
              {mode === 'forgot' ? 'Back to Sign In' : 'Forgot password?'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
