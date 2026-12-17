import React, { useState } from 'react';
import {
  Camera,
  User,
  Award,
  Briefcase,
  GraduationCap,
  Palette,
  Sparkles,
  Download,
  Save,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Loader2,
} from 'lucide-react';
import { builderApi, downloadBlob } from '../api/client';
import { CvData, CvPreview, CvTemplateId } from '../components/CvPreview';

const STEPS = [
  { id: 0, label: 'Photo & Contact', icon: User },
  { id: 1, label: 'Skills & Certs', icon: Award },
  { id: 2, label: 'Experience', icon: Briefcase },
  { id: 3, label: 'Education', icon: GraduationCap },
  { id: 4, label: 'Design & AI Polish', icon: Palette },
];

const TEMPLATES: { id: CvTemplateId; name: string; desc: string; swatch: string; badge?: string }[] = [
  { id: 'oxford-executive', name: 'Oxford Executive', desc: 'Consulting & leadership serif + warm gold', swatch: 'bg-gradient-to-r from-[#0F172A] via-amber-700 to-amber-500', badge: 'Executive' },
  { id: 'silicon-tech', name: 'Silicon Tech Pro', desc: 'Dark tech header + cyan stack badges', swatch: 'bg-gradient-to-r from-[#0B1120] to-cyan-500', badge: 'Tech / AI' },
  { id: 'swiss-editorial', name: 'Swiss Editorial', desc: 'Asymmetric luxury grid + crimson rule', swatch: 'bg-gradient-to-r from-zinc-900 to-rose-700', badge: 'Premium' },
  { id: 'navy-diplomat', name: 'Navy Diplomat', desc: 'Corporate royal navy + sky dual-tone', swatch: 'bg-gradient-to-r from-[#1E3A8A] to-sky-500', badge: 'Corporate' },
  { id: 'modern-sidebar', name: 'Modern Sidebar', desc: 'Dark slate sidebar + emerald accents', swatch: 'bg-gradient-to-r from-[#0F172A] to-emerald-500' },
  { id: 'executive-classic', name: 'Executive Classic', desc: 'Formal serif + royal blue lines', swatch: 'bg-gradient-to-r from-slate-800 to-blue-600' },
  { id: 'minimalist-clean', name: 'Minimalist Clean', desc: 'ATS-first crisp single column', swatch: 'bg-gradient-to-r from-slate-700 to-emerald-600' },
  { id: 'creative-accent', name: 'Creative Accent', desc: 'Violet header banner + 2-column grid', swatch: 'bg-gradient-to-r from-violet-700 to-indigo-600' },
];

export const BuilderPage: React.FC = () => {
  const [step, setStep] = useState(0);
  const [title, setTitle] = useState('My Professional CV');
  const [template, setTemplate] = useState<CvTemplateId>('modern-sidebar');

  const [cv, setCv] = useState<CvData>({
    full_name: '',
    headline: '',
    email: '',
    phone: '',
    location: '',
    linkedin: '',
    github: '',
    photo_data_url: '',
    summary: '',
    skills: ['Python', 'React', 'SQL'],
    certifications: [],
    experience: [{ role: '', company: '', duration: '', bullets: [''] }],
    projects: [],
    education: [{ degree: '', institution: '', year: '', gpa: '' }],
  });

  const [skillInput, setSkillInput] = useState('');
  const [polishing, setPolishing] = useState(false);
  const [autoPolished, setAutoPolished] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedId, setSavedId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const goToStep = async (nextStep: number) => {
    setStep(nextStep);
    // Auto-polish user's short summary, experience & projects when entering Step 5 (Design & AI Polish)
    if (nextStep === STEPS.length - 1 && !autoPolished) {
      setAutoPolished(true);
      await handlePolish();
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Profile photo must be under 2 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setCv((prev) => ({ ...prev, photo_data_url: String(reader.result || '') }));
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const addSkill = () => {
    const val = skillInput.trim();
    if (!val || cv.skills.includes(val)) return;
    setCv((prev) => ({ ...prev, skills: [...prev.skills, val] }));
    setSkillInput('');
  };

  const handlePolish = async () => {
    setPolishing(true);
    setError('');
    setMessage('');
    try {
      const cleanedExp = cv.experience
        .filter((e) => e.role || e.company || e.bullets.some((b) => b.trim()))
        .map((e) => ({ ...e, bullets: e.bullets.filter((b) => b.trim()) }));
      const cleanedProj = cv.projects.filter((p) => p.name || p.description);

      const res = await builderApi.polish({
        headline: cv.headline,
        summary: cv.summary,
        skills: cv.skills,
        experience: cleanedExp,
        projects: cleanedProj,
      });

      setCv((prev) => ({
        ...prev,
        summary: res.summary || prev.summary,
        experience: res.experience?.length ? res.experience : prev.experience,
        projects: res.projects?.length ? res.projects : prev.projects,
      }));
      setMessage('AI polished your short details into professional CV wording!');
    } catch (err: any) {
      setError(err.message || 'AI polish failed');
    } finally {
      setPolishing(false);
    }
  };

  const handleSave = async () => {
    if (!cv.full_name.trim()) {
      setError('Please enter your Full Name in Step 1 before saving.');
      setStep(0);
      return;
    }
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        title: title.trim() || `${cv.full_name} CV`,
        template_name: template,
        structured_content: {
          ...cv,
          experience: cv.experience
            .filter((e) => e.role || e.company || e.bullets.some((b) => b.trim()))
            .map((e) => ({ ...e, bullets: e.bullets.filter((b) => b.trim()) })),
          projects: cv.projects.filter((p) => p.name || p.description),
          education: cv.education.filter((ed) => ed.degree || ed.institution),
          certifications: cv.certifications.filter((c) => c.name),
        },
      };
      const res = await builderApi.create(payload);
      setSavedId(res.id);
      setMessage('CV saved! You can now export it as PDF or DOCX.');
    } catch (err: any) {
      setError(err.message || 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Smart CV &amp; Resume Builder</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Enter your short details step-by-step, let AI polish them professionally, choose a design, and export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePolish}
            disabled={polishing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-semibold disabled:opacity-60"
          >
            {polishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            AI Polish Short Details
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save CV'}
          </button>
          {savedId && (
            <>
              <button
                type="button"
                onClick={() => downloadBlob(`/builder/${savedId}/export?format=pdf`, `${title}.pdf`)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> PDF
              </button>
              <button
                type="button"
                onClick={() => downloadBlob(`/builder/${savedId}/export?format=docx`, `${title}.docx`)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-white text-xs font-semibold"
              >
                <Download className="w-3.5 h-3.5" /> DOCX
              </button>
            </>
          )}
        </div>
      </div>

      {/* Stepper Tabs */}
      <div className="flex flex-wrap gap-2">
        {STEPS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => goToStep(id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
              step === id
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-400'
                : 'card-surface text-slate-400 hover:text-slate-200'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{id + 1}. {label}</span>
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-xs text-red-400">{error}</div>}
      {message && <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-400">{message}</div>}

      {/* Main Split: Wizard Form (left) + Live CV Preview (right) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 card-surface p-5 space-y-4 text-xs">
          {/* STEP 0: Photo & Contact */}
          {step === 0 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">1. Profile Picture &amp; Contact Information</h3>
              <div className="flex items-center gap-4">
                {cv.photo_data_url ? (
                  <img src={cv.photo_data_url} alt="Profile" className="w-16 h-16 rounded-full object-cover border-2 border-emerald-500" />
                ) : (
                  <div className="w-16 h-16 rounded-full bg-slate-800 flex items-center justify-center text-slate-400">
                    <Camera className="w-6 h-6" />
                  </div>
                )}
                <div className="space-y-1.5">
                  <label className="inline-block px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium cursor-pointer">
                    Upload Profile Photo
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  {cv.photo_data_url && (
                    <button
                      type="button"
                      onClick={() => setCv((p) => ({ ...p, photo_data_url: '' }))}
                      className="ml-2 text-red-400 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                  <p className="text-[11px] text-slate-400">PNG or JPG up to 2 MB.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input type="text" value={cv.full_name} onChange={(e) => setCv({ ...cv, full_name: e.target.value })} placeholder="Full Name *" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
                <input type="text" value={cv.headline} onChange={(e) => setCv({ ...cv, headline: e.target.value })} placeholder="Target Role (e.g. AI Engineer)" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
                <input type="email" value={cv.email} onChange={(e) => setCv({ ...cv, email: e.target.value })} placeholder="Email Address *" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
                <input type="text" value={cv.phone} onChange={(e) => setCv({ ...cv, phone: e.target.value })} placeholder="Contact No. *" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
                <input type="text" value={cv.location} onChange={(e) => setCv({ ...cv, location: e.target.value })} placeholder="City, Country" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
                <input type="text" value={cv.linkedin} onChange={(e) => setCv({ ...cv, linkedin: e.target.value })} placeholder="LinkedIn URL (optional)" className="px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700" />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">Short About / Career Summary (rough notes are fine — AI will polish it!)</label>
                <textarea
                  rows={3}
                  value={cv.summary}
                  onChange={(e) => setCv({ ...cv, summary: e.target.value })}
                  placeholder="e.g. i am a fresh cs graduate good at python, react and building web apps"
                  className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700"
                />
              </div>
            </div>
          )}

          {/* STEP 1: Skills & Certifications */}
          {step === 1 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">2. Skills &amp; Certifications</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={skillInput}
                  onChange={(e) => setSkillInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSkill())}
                  placeholder="Type a skill (e.g. FastAPI, Docker) and press Add"
                  className="flex-1 px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-300 dark:border-slate-700"
                />
                <button type="button" onClick={addSkill} className="px-3 py-2 rounded-lg bg-emerald-600 text-white font-semibold">
                  Add
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {cv.skills.map((s, idx) => (
                  <span key={idx} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                    {s}
                    <button type="button" onClick={() => setCv((p) => ({ ...p, skills: p.skills.filter((_, i) => i !== idx) }))} className="hover:text-red-400">×</button>
                  </span>
                ))}
              </div>

              <div className="pt-3 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Certifications</span>
                  <button
                    type="button"
                    onClick={() => setCv((p) => ({ ...p, certifications: [...p.certifications, { name: '', issuer: '', year: '' }] }))}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Certification
                  </button>
                </div>
                {cv.certifications.map((cert, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2 items-center">
                    <input type="text" value={cert.name} onChange={(e) => {
                      const next = [...cv.certifications]; next[i].name = e.target.value; setCv({ ...cv, certifications: next });
                    }} placeholder="Certificate Name" className="col-span-5 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-700" />
                    <input type="text" value={cert.issuer} onChange={(e) => {
                      const next = [...cv.certifications]; next[i].issuer = e.target.value; setCv({ ...cv, certifications: next });
                    }} placeholder="Issuer (e.g. Coursera)" className="col-span-4 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-700" />
                    <input type="text" value={cert.year} onChange={(e) => {
                      const next = [...cv.certifications]; next[i].year = e.target.value; setCv({ ...cv, certifications: next });
                    }} placeholder="Year" className="col-span-2 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-700" />
                    <button type="button" onClick={() => setCv((p) => ({ ...p, certifications: p.certifications.filter((_, idx) => idx !== i) }))} className="col-span-1 text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 2: Experience & Projects */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">3. Work Experience &amp; Projects</h3>
                <button
                  type="button"
                  onClick={() => setCv((p) => ({ ...p, experience: [...p.experience, { role: '', company: '', duration: '', bullets: [''] }] }))}
                  className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Role
                </button>
              </div>
              {cv.experience.map((exp, i) => (
                <div key={i} className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-800 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <input type="text" value={exp.role} onChange={(e) => { const n = [...cv.experience]; n[i].role = e.target.value; setCv({ ...cv, experience: n }); }} placeholder="Role Title" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                    <input type="text" value={exp.company} onChange={(e) => { const n = [...cv.experience]; n[i].company = e.target.value; setCv({ ...cv, experience: n }); }} placeholder="Company" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                    <input type="text" value={exp.duration} onChange={(e) => { const n = [...cv.experience]; n[i].duration = e.target.value; setCv({ ...cv, experience: n }); }} placeholder="2024 - Present" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                  </div>
                  <textarea
                    rows={3}
                    value={exp.bullets.join('\n')}
                    onChange={(e) => { const n = [...cv.experience]; n[i].bullets = e.target.value.split('\n'); setCv({ ...cv, experience: n }); }}
                    placeholder="Short notes (one per line), e.g.&#10;worked on flutter app&#10;helped team with database"
                    className="w-full px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700"
                  />
                </div>
              ))}

              <div className="pt-2 border-t border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">Key Projects (Optional)</span>
                  <button
                    type="button"
                    onClick={() => setCv((p) => ({ ...p, projects: [...p.projects, { name: '', description: '' }] }))}
                    className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Project
                  </button>
                </div>
                {cv.projects.map((proj, i) => (
                  <div key={i} className="grid grid-cols-12 gap-2">
                    <input type="text" value={proj.name} onChange={(e) => { const n = [...cv.projects]; n[i].name = e.target.value; setCv({ ...cv, projects: n }); }} placeholder="Project Name" className="col-span-4 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-700" />
                    <input type="text" value={proj.description} onChange={(e) => { const n = [...cv.projects]; n[i].description = e.target.value; setCv({ ...cv, projects: n }); }} placeholder="Short description..." className="col-span-7 px-2.5 py-1.5 rounded bg-slate-100 dark:bg-[#0B1120] border border-slate-700" />
                    <button type="button" onClick={() => setCv((p) => ({ ...p, projects: p.projects.filter((_, idx) => idx !== i) }))} className="col-span-1 text-red-400">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* STEP 3: Education */}
          {step === 3 && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">4. Education Details</h3>
                <button
                  type="button"
                  onClick={() => setCv((p) => ({ ...p, education: [...p.education, { degree: '', institution: '', year: '', gpa: '' }] }))}
                  className="inline-flex items-center gap-1 text-emerald-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Degree
                </button>
              </div>
              {cv.education.map((edu, i) => (
                <div key={i} className="p-3 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-800 grid grid-cols-2 gap-2">
                  <input type="text" value={edu.degree} onChange={(e) => { const n = [...cv.education]; n[i].degree = e.target.value; setCv({ ...cv, education: n }); }} placeholder="Degree (e.g. BS Computer Science)" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                  <input type="text" value={edu.institution} onChange={(e) => { const n = [...cv.education]; n[i].institution = e.target.value; setCv({ ...cv, education: n }); }} placeholder="University / College" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                  <input type="text" value={edu.year} onChange={(e) => { const n = [...cv.education]; n[i].year = e.target.value; setCv({ ...cv, education: n }); }} placeholder="Year (e.g. 2022 - 2026)" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                  <input type="text" value={edu.gpa || ''} onChange={(e) => { const n = [...cv.education]; n[i].gpa = e.target.value; setCv({ ...cv, education: n }); }} placeholder="GPA / Grade (optional)" className="px-2.5 py-1.5 rounded bg-white dark:bg-[#131C31] border border-slate-700" />
                </div>
              ))}
            </div>
          )}

          {/* STEP 4: Design & AI Polish */}
          {step === 4 && (
            <div className="space-y-4">
              <h3 className="text-sm font-semibold">5. Choose CV Design &amp; Polish</h3>
              <div>
                <label className="block text-slate-400 mb-1">Saved CV Version Title</label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg bg-slate-100 dark:bg-[#0B1120] border border-slate-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TEMPLATES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTemplate(t.id)}
                    className={`p-3 rounded-lg border text-left transition-all ${
                      template === t.id
                        ? 'border-emerald-500 bg-emerald-500/10'
                        : 'border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    <div className={`h-2.5 w-full rounded mb-2 ${t.swatch}`} />
                    <div className="flex items-center justify-between gap-1">
                      <p className="font-semibold text-slate-100">{t.name}</p>
                      {t.badge && (
                        <span className="text-[9.5px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-medium">
                          {t.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">{t.desc}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step Navigation Footer */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            <button
              type="button"
              disabled={step === 0}
              onClick={() => goToStep(Math.max(0, step - 1))}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 disabled:opacity-40"
            >
              <ChevronLeft className="w-3.5 h-3.5" /> Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => goToStep(step + 1)}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold"
              >
                Next <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold disabled:opacity-60"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : savedId ? 'Update & Save CV' : 'Finish & Save CV'}
                </button>
                {savedId && (
                  <button
                    type="button"
                    onClick={() => downloadBlob(`/builder/${savedId}/export?format=pdf`, `${title}.pdf`)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Live CV Preview */}
        <div className="xl:col-span-6 space-y-2">
          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>Live CV Preview ({TEMPLATES.find((t) => t.id === template)?.name})</span>
            <span>Updates as you type</span>
          </div>
          <CvPreview data={cv} template={template} />
        </div>
      </div>
    </div>
  );
};
