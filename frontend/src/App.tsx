import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Menu, Sparkles } from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { Sidebar } from './components/Sidebar';
import { AuthPage } from './pages/AuthPage';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyzerPage } from './pages/AnalyzerPage';
import { AtsScannerPage } from './pages/AtsScannerPage';
import { MatcherPage } from './pages/MatcherPage';
import { BuilderPage } from './pages/BuilderPage';
import { SkillGapsPage } from './pages/SkillGapsPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { ComparisonPage } from './pages/ComparisonPage';
import { MyResumesPage, HistoryPage } from './pages/ResumesHistoryPages';
import { SettingsPage } from './pages/SettingsPage';

const AppShell: React.FC = () => {
  const { user, loading } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0B1120] text-slate-400 text-sm">
        Loading CareerLens...
      </div>
    );
  }

  if (!user) {
    return <AuthPage />;
  }

  return (
    <div className="min-h-screen flex app-bg text-slate-900 dark:text-slate-100">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white/90 dark:bg-[#0D1424]/90 backdrop-blur-md">
          <button onClick={() => setSidebarOpen(true)} className="p-1.5 rounded-lg text-slate-400">
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-1.5 font-semibold text-sm">
            <Sparkles className="w-4 h-4 text-emerald-500" />
            CareerLens
          </div>
          <div className="w-6" />
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto animate-fade-up">
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/analyzer" element={<AnalyzerPage />} />
            <Route path="/ats" element={<AtsScannerPage />} />
            <Route path="/matcher" element={<MatcherPage />} />
            <Route path="/builder" element={<BuilderPage />} />
            <Route path="/skill-gaps" element={<SkillGapsPage />} />
            <Route path="/roadmap" element={<RoadmapPage />} />
            <Route path="/comparison" element={<ComparisonPage />} />
            <Route path="/resumes" element={<MyResumesPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
}
