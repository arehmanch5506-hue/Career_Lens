import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { authApi } from '../api/client';
import { useAuth } from '../context/AuthContext';

export const SettingsPage: React.FC = () => {
  const { refreshProfile } = useAuth();
  const [fullName, setFullName] = useState('');
  const [headline, setHeadline] = useState('');
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [bio, setBio] = useState('');
  const [skillsText, setSkillsText] = useState('');
  const [interestsText, setInterestsText] = useState('');
  const [aiConsent, setAiConsent] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    authApi.getProfile().then((data) => {
      setFullName(data.user.full_name || '');
      setHeadline(data.profile.headline || '');
      setPhone(data.profile.phone || '');
      setLocation(data.profile.location || '');
      setBio(data.profile.bio || '');
      setSkillsText((data.profile.skills || []).join(', '));
      setInterestsText((data.profile.career_interests || []).join(', '));
      setAiConsent(Boolean(data.settings?.ai_consent));
    });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await authApi.updateProfile({
      full_name: fullName,
      headline,
      phone,
      location,
      bio,
      skills: skillsText.split(',').map((s) => s.trim()).filter(Boolean),
      career_interests: interestsText.split(',').map((s) => s.trim()).filter(Boolean),
    });
    await authApi.updateSettings({ ai_consent: aiConsent });
    await refreshProfile();
    setSavedMsg('Profile & privacy settings saved.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Profile &amp; Privacy Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">
          Manage your profile skills, career interests, and AI data consent.
        </p>
      </div>

      {savedMsg && <div className="p-3 rounded-lg bg-emerald-500/10 text-xs text-emerald-400">{savedMsg}</div>}

      <form onSubmit={handleSave} className="card-surface p-6 space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-slate-400 mb-1">Full Name</label>
            <input type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Headline</label>
            <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Phone</label>
            <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
          </div>
          <div>
            <label className="block text-slate-400 mb-1">Location</label>
            <input type="text" value={location} onChange={(e) => setLocation(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
          </div>
        </div>

        <div>
          <label className="block text-slate-400 mb-1">Verified Skills (comma separated)</label>
          <input type="text" value={skillsText} onChange={(e) => setSkillsText(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
        </div>

        <div>
          <label className="block text-slate-400 mb-1">Career Interests (comma separated)</label>
          <input type="text" value={interestsText} onChange={(e) => setInterestsText(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
        </div>

        <div>
          <label className="block text-slate-400 mb-1">Bio</label>
          <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
        </div>

        <label className="flex items-center gap-2 pt-2 cursor-pointer">
          <input type="checkbox" checked={aiConsent} onChange={(e) => setAiConsent(e.target.checked)} className="rounded" />
          <span className="text-slate-300">
            I consent to AI-assisted resume processing (resumes are processed privately on CareerLens unless external LLM is explicitly enabled).
          </span>
        </label>

        <button type="submit" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>
    </div>
  );
};
