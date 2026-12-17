import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileSearch,
  ShieldCheck,
  Target,
  FileEdit,
  Layers,
  Map,
  GitCompare,
  FolderOpen,
  History,
  Settings,
  Sun,
  Moon,
  LogOut,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/analyzer', label: 'Resume Analyzer', icon: FileSearch },
  { to: '/ats', label: 'ATS Scanner', icon: ShieldCheck },
  { to: '/matcher', label: 'Job Matcher', icon: Target },
  { to: '/builder', label: 'Smart CV Builder', icon: FileEdit },
  { to: '/skill-gaps', label: 'Skill Gap Analyzer', icon: Layers },
  { to: '/roadmap', label: 'Career Roadmap', icon: Map },
  { to: '/comparison', label: 'Resume Comparison', icon: GitCompare },
  { to: '/resumes', label: 'My Resumes', icon: FolderOpen },
  { to: '/history', label: 'Analysis History', icon: History },
  { to: '/settings', label: 'Profile Settings', icon: Settings },
];

interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ open, onClose }) => {
  const { user, logout } = useAuth();
  const { theme, setTheme } = useTheme();

  const initials = (user?.full_name || 'CL')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 flex flex-col bg-white/95 dark:bg-[#0D1424]/95 backdrop-blur-xl border-r border-slate-200 dark:border-slate-800/80 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="flex items-center justify-between px-4 pt-4 pb-3 border-b border-slate-200/80 dark:border-slate-800/80">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white shadow-md shadow-emerald-950/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900 dark:text-white leading-none">
                CareerLens
              </p>
              <p className="text-[10px] text-emerald-500 font-medium mt-0.5">
                AI Career Intelligence
              </p>
            </div>
          </div>
          <button onClick={onClose} className="lg:hidden text-slate-400 hover:text-slate-200">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* User Profile Status Card */}
        <div className="mx-3 mt-3 p-2.5 rounded-xl bg-slate-100/80 dark:bg-[#131C31]/90 border border-slate-200/70 dark:border-slate-800 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-500/25 to-sky-500/25 border border-emerald-500/40 flex items-center justify-center text-emerald-500 dark:text-emerald-400 font-bold text-xs shrink-0">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold truncate text-slate-900 dark:text-slate-100">
              {user?.full_name || 'CareerLens User'}
            </p>
            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse inline-block" />
              <span>Profile Active</span>
            </div>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) =>
                `group relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-all duration-150 ${
                  isActive
                    ? 'bg-gradient-to-r from-emerald-500/15 to-teal-500/5 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100 border border-transparent'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {isActive && (
                    <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-emerald-500" />
                  )}
                  <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-500' : 'group-hover:text-emerald-400'}`} />
                  <span className="truncate">{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Bottom Theme Toggle & Logout */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800/80 space-y-2">
          <div className="grid grid-cols-2 bg-slate-100 dark:bg-[#080D1A] p-1 rounded-xl border border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setTheme('light')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Light Mode"
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              onClick={() => setTheme('dark')}
              className={`flex items-center justify-center gap-1.5 py-1.5 rounded-lg text-xs font-medium transition-all ${
                theme === 'dark'
                  ? 'bg-[#17223B] text-emerald-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
              title="Dark Mode"
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:bg-red-500/10 hover:text-red-400 transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  );
};
