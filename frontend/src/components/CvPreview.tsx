import React from 'react';
import { Mail, Phone, MapPin, Award, Briefcase, GraduationCap, FolderGit2 } from 'lucide-react';

export interface CvData {
  full_name: string;
  headline: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  photo_data_url: string;
  summary: string;
  skills: string[];
  certifications: { name: string; issuer: string; year: string }[];
  experience: { role: string; company: string; duration: string; bullets: string[] }[];
  projects: { name: string; description: string }[];
  education: { degree: string; institution: string; year: string; gpa?: string }[];
}

export type CvTemplateId =
  | 'modern-sidebar'
  | 'executive-classic'
  | 'minimalist-clean'
  | 'creative-accent'
  | 'oxford-executive'
  | 'silicon-tech'
  | 'swiss-editorial'
  | 'navy-diplomat';

interface CvPreviewProps {
  data: CvData;
  template: CvTemplateId;
}

export const CvPreview: React.FC<CvPreviewProps> = ({ data, template }) => {
  const name = data.full_name || 'Your Full Name';
  const headline = data.headline || 'Target Role / Headline';

  if (template === 'modern-sidebar') {
    return (
      <div className="bg-white text-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 grid grid-cols-12 min-h-[680px] text-[11px] leading-relaxed">
        {/* Left Sidebar */}
        <div className="col-span-4 bg-[#0F172A] text-slate-100 p-5 space-y-5">
          <div className="flex flex-col items-center text-center space-y-2.5">
            {data.photo_data_url ? (
              <img
                src={data.photo_data_url}
                alt={name}
                className="w-20 h-20 rounded-full object-cover border-2 border-emerald-400"
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-slate-800 border-2 border-emerald-500/50 flex items-center justify-center text-lg font-bold text-emerald-400">
                {name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h2 className="text-sm font-bold text-white">{name}</h2>
              <p className="text-[10px] text-emerald-400 font-medium">{headline}</p>
            </div>
          </div>

          <div className="space-y-1.5 text-[10px] text-slate-300 border-t border-slate-800 pt-3">
            {data.email && (
              <p className="flex items-center gap-1.5 break-all">
                <Mail className="w-3 h-3 text-emerald-400 shrink-0" /> {data.email}
              </p>
            )}
            {data.phone && (
              <p className="flex items-center gap-1.5">
                <Phone className="w-3 h-3 text-emerald-400 shrink-0" /> {data.phone}
              </p>
            )}
            {data.location && (
              <p className="flex items-center gap-1.5">
                <MapPin className="w-3 h-3 text-emerald-400 shrink-0" /> {data.location}
              </p>
            )}
          </div>

          {data.skills.length > 0 && (
            <div className="space-y-2 border-t border-slate-800 pt-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Skills</p>
              <div className="flex flex-wrap gap-1">
                {data.skills.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[9.5px]">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          )}

          {data.certifications.length > 0 && (
            <div className="space-y-1.5 border-t border-slate-800 pt-3">
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400">Certifications</p>
              {data.certifications.map((c, i) => (
                <div key={i} className="text-[10px]">
                  <p className="font-semibold text-white">{c.name}</p>
                  <p className="text-slate-400">{c.issuer} {c.year ? `• ${c.year}` : ''}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Main Right Body */}
        <div className="col-span-8 p-6 space-y-4">
          {data.summary && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-200 pb-1 mb-1.5">
                Professional Summary
              </h3>
              <p className="text-slate-600">{data.summary}</p>
            </div>
          )}

          {data.experience.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-200 pb-1 mb-2">
                Experience
              </h3>
              <div className="space-y-3">
                {data.experience.map((exp, i) => (
                  <div key={i}>
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{exp.role || 'Role'} — {exp.company || 'Company'}</span>
                      <span className="text-slate-500 text-[10px]">{exp.duration}</span>
                    </div>
                    <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-600">
                      {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          {data.projects.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-200 pb-1 mb-2">
                Projects
              </h3>
              <div className="space-y-1.5">
                {data.projects.map((p, i) => (
                  <p key={i} className="text-slate-600">
                    <strong className="text-slate-900">{p.name}:</strong> {p.description}
                  </p>
                ))}
              </div>
            </div>
          )}

          {data.education.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-700 border-b border-slate-200 pb-1 mb-2">
                Education
              </h3>
              <div className="space-y-1.5">
                {data.education.map((edu, i) => (
                  <div key={i} className="flex justify-between">
                    <div>
                      <p className="font-semibold text-slate-900">{edu.degree}</p>
                      <p className="text-slate-500">{edu.institution} {edu.gpa ? `• ${edu.gpa}` : ''}</p>
                    </div>
                    <span className="text-slate-500 text-[10px]">{edu.year}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (template === 'creative-accent') {
    return (
      <div className="bg-white text-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 min-h-[680px] text-[11px] leading-relaxed">
        <div className="bg-gradient-to-r from-violet-700 to-indigo-700 text-white p-6 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold">{name}</h2>
            <p className="text-xs text-violet-200 font-medium">{headline}</p>
            <p className="text-[10px] text-violet-100/90 pt-1">
              {[data.email, data.phone, data.location].filter(Boolean).join('  •  ')}
            </p>
          </div>
          {data.photo_data_url && (
            <img src={data.photo_data_url} alt={name} className="w-20 h-20 rounded-2xl object-cover border-2 border-white/80 shrink-0" />
          )}
        </div>

        <div className="p-6 space-y-4">
          {data.summary && <p className="text-slate-600 bg-violet-50 p-3 rounded-lg border-l-4 border-violet-600">{data.summary}</p>}

          <div className="grid grid-cols-12 gap-5">
            <div className="col-span-7 space-y-4">
              {data.experience.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-violet-700 mb-2 flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5" /> Experience
                  </h3>
                  {data.experience.map((exp, i) => (
                    <div key={i} className="mb-2.5">
                      <p className="font-semibold text-slate-900">{exp.role} • {exp.company} <span className="text-slate-400 font-normal">({exp.duration})</span></p>
                      <ul className="list-disc pl-4 text-slate-600 mt-0.5">
                        {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                      </ul>
                    </div>
                  ))}
                </div>
              )}

              {data.projects.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-violet-700 mb-1.5 flex items-center gap-1.5">
                    <FolderGit2 className="w-3.5 h-3.5" /> Projects
                  </h3>
                  {data.projects.map((p, i) => (
                    <p key={i} className="text-slate-600 mb-1"><strong>{p.name}:</strong> {p.description}</p>
                  ))}
                </div>
              )}
            </div>

            <div className="col-span-5 space-y-4">
              {data.skills.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-violet-700 mb-1.5">Skills</h3>
                  <div className="flex flex-wrap gap-1">
                    {data.skills.map((s, i) => (
                      <span key={i} className="px-2 py-0.5 rounded-full bg-violet-100 text-violet-800 text-[10px] font-medium">{s}</span>
                    ))}
                  </div>
                </div>
              )}

              {data.certifications.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-violet-700 mb-1.5 flex items-center gap-1.5">
                    <Award className="w-3.5 h-3.5" /> Certifications
                  </h3>
                  {data.certifications.map((c, i) => (
                    <p key={i} className="text-slate-600 mb-1"><strong>{c.name}</strong> — {c.issuer} ({c.year})</p>
                  ))}
                </div>
              )}

              {data.education.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase text-violet-700 mb-1.5 flex items-center gap-1.5">
                    <GraduationCap className="w-3.5 h-3.5" /> Education
                  </h3>
                  {data.education.map((edu, i) => (
                    <div key={i} className="mb-1.5">
                      <p className="font-semibold text-slate-900">{edu.degree}</p>
                      <p className="text-slate-500">{edu.institution} ({edu.year})</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (template === 'oxford-executive') {
    return (
      <div className="bg-[#FFFDF9] text-slate-900 rounded-xl shadow-lg overflow-hidden border border-amber-900/20 min-h-[680px] p-7 space-y-4 text-[11px] leading-relaxed font-serif">
        <div className="flex items-start justify-between border-b-2 border-amber-700 pb-4 gap-4">
          <div className="space-y-1">
            <p className="text-[9px] uppercase tracking-[0.25em] text-amber-700 font-sans font-semibold">Curriculum Vitae</p>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">{name}</h2>
            <p className="text-xs font-medium text-amber-800 font-sans">{headline}</p>
            <p className="text-[10px] text-slate-600 font-sans pt-1">
              {[data.email, data.phone, data.location, data.linkedin].filter(Boolean).join('  •  ')}
            </p>
          </div>
          {data.photo_data_url && (
            <img src={data.photo_data_url} alt={name} className="w-20 h-20 rounded-lg object-cover border-2 border-amber-700/60 shadow-sm shrink-0" />
          )}
        </div>

        {data.summary && (
          <div className="bg-amber-50/70 border-l-2 border-amber-700 px-3.5 py-2.5 text-slate-700 italic">
            {data.summary}
          </div>
        )}

        {data.experience.length > 0 && (
          <div>
            <h3 className="text-[10px] font-sans font-bold uppercase tracking-[0.18em] text-amber-800 border-b border-amber-200 pb-1 mb-2">
              Leadership &amp; Experience
            </h3>
            <div className="space-y-3">
              {data.experience.map((exp, i) => (
                <div key={i}>
                  <div className="flex justify-between items-baseline">
                    <span className="font-bold text-slate-950 text-[11.5px]">{exp.role} <span className="font-normal text-slate-600">at {exp.company}</span></span>
                    <span className="text-[10px] font-sans text-amber-800 font-medium">{exp.duration}</span>
                  </div>
                  <ul className="list-disc pl-4 mt-1 space-y-0.5 text-slate-700 font-sans">
                    {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        )}

        {data.projects.length > 0 && (
          <div>
            <h3 className="text-[10px] font-sans font-bold uppercase tracking-[0.18em] text-amber-800 border-b border-amber-200 pb-1 mb-1.5">
              Key Initiatives &amp; Projects
            </h3>
            {data.projects.map((p, i) => (
              <p key={i} className="text-slate-700 font-sans mb-1"><strong className="text-slate-950">{p.name}:</strong> {p.description}</p>
            ))}
          </div>
        )}

        <div className="grid grid-cols-2 gap-5 pt-1">
          {data.education.length > 0 && (
            <div>
              <h3 className="text-[10px] font-sans font-bold uppercase tracking-[0.18em] text-amber-800 border-b border-amber-200 pb-1 mb-1.5">
                Education
              </h3>
              {data.education.map((edu, i) => (
                <div key={i} className="mb-1.5 font-sans">
                  <p className="font-semibold text-slate-950">{edu.degree}</p>
                  <p className="text-slate-600 text-[10px]">{edu.institution} • {edu.year} {edu.gpa ? `(${edu.gpa})` : ''}</p>
                </div>
              ))}
            </div>
          )}

          {(data.skills.length > 0 || data.certifications.length > 0) && (
            <div className="space-y-2.5 font-sans">
              {data.skills.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800 border-b border-amber-200 pb-1 mb-1.5">
                    Core Competencies
                  </h3>
                  <p className="text-slate-700 text-[10.5px]">{data.skills.join('  •  ')}</p>
                </div>
              )}
              {data.certifications.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-800 border-b border-amber-200 pb-1 mb-1">
                    Certifications
                  </h3>
                  {data.certifications.map((c, i) => (
                    <p key={i} className="text-[10px] text-slate-700">• <strong>{c.name}</strong> ({c.issuer}, {c.year})</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (template === 'silicon-tech') {
    return (
      <div className="bg-white text-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 min-h-[680px] text-[11px] leading-relaxed">
        <div className="bg-[#0B1120] text-white p-6 border-b-4 border-cyan-500 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-xl font-bold tracking-tight">{name}</h2>
            <p className="text-xs font-mono text-cyan-400">{headline}</p>
            <p className="text-[10px] text-slate-300 pt-1">
              {[data.email, data.phone, data.location, data.github || data.linkedin].filter(Boolean).join('  |  ')}
            </p>
          </div>
          {data.photo_data_url && (
            <img src={data.photo_data_url} alt={name} className="w-18 h-18 w-[72px] h-[72px] rounded-full object-cover ring-2 ring-cyan-400 shrink-0" />
          )}
        </div>

        <div className="p-6 space-y-4">
          {data.summary && (
            <p className="text-slate-600 border-l-2 border-cyan-500 pl-3">{data.summary}</p>
          )}

          {data.skills.length > 0 && (
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 mb-1.5">Technical Stack</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s, i) => (
                  <span key={i} className="px-2 py-0.5 rounded bg-slate-900 text-cyan-300 font-mono text-[9.5px]">{s}</span>
                ))}
              </div>
            </div>
          )}

          {data.experience.length > 0 && (
            <div>
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 mb-2">Engineering Experience</h3>
              <div className="space-y-3 border-l-2 border-slate-200 pl-3.5">
                {data.experience.map((exp, i) => (
                  <div key={i} className="relative">
                    <span className="w-2 h-2 rounded-full bg-cyan-500 absolute -left-[19px] top-1.5" />
                    <div className="flex justify-between font-semibold text-slate-900">
                      <span>{exp.role} @ {exp.company}</span>
                      <span className="text-[10px] font-mono text-slate-500">{exp.duration}</span>
                    </div>
                    <ul className="list-disc pl-4 text-slate-600 mt-1 space-y-0.5">
                      {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {data.projects.length > 0 && (
              <div>
                <h3 className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 mb-1.5">Projects</h3>
                {data.projects.map((p, i) => (
                  <p key={i} className="text-slate-600 mb-1"><strong className="text-slate-900">{p.name}:</strong> {p.description}</p>
                ))}
              </div>
            )}
            <div className="space-y-3">
              {data.education.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 mb-1">Education</h3>
                  {data.education.map((edu, i) => (
                    <p key={i} className="text-slate-700"><strong>{edu.degree}</strong> — {edu.institution} ({edu.year})</p>
                  ))}
                </div>
              )}
              {data.certifications.length > 0 && (
                <div>
                  <h3 className="text-[10px] font-bold uppercase tracking-widest text-cyan-700 mb-1">Certifications</h3>
                  {data.certifications.map((c, i) => (
                    <p key={i} className="text-slate-700">• <strong>{c.name}</strong> ({c.issuer})</p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (template === 'swiss-editorial') {
    return (
      <div className="bg-white text-zinc-900 rounded-xl shadow-lg overflow-hidden border border-zinc-200 min-h-[680px] p-6 text-[11px] leading-relaxed">
        <div className="border-b-4 border-rose-700 pb-4 mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-black tracking-tight uppercase text-zinc-950">{name}</h2>
            <p className="text-xs font-semibold text-rose-700 tracking-wide uppercase mt-0.5">{headline}</p>
          </div>
          {data.photo_data_url && (
            <img src={data.photo_data_url} alt={name} className="w-16 h-16 rounded-none object-cover border border-zinc-300 grayscale-[15%] shrink-0" />
          )}
        </div>

        <div className="grid grid-cols-12 gap-5">
          {/* Left Rail */}
          <div className="col-span-4 border-r border-zinc-200 pr-4 space-y-4">
            <div className="space-y-1 text-[10px] text-zinc-600">
              <p className="font-bold uppercase tracking-wider text-zinc-900 mb-1">Contact</p>
              {data.email && <p className="break-all">{data.email}</p>}
              {data.phone && <p>{data.phone}</p>}
              {data.location && <p>{data.location}</p>}
              {data.linkedin && <p className="break-all">{data.linkedin}</p>}
            </div>

            {data.skills.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1.5">Expertise</p>
                <div className="space-y-1">
                  {data.skills.map((s, i) => (
                    <p key={i} className="text-[10.5px] text-zinc-700 border-b border-zinc-100 pb-0.5">{s}</p>
                  ))}
                </div>
              </div>
            )}

            {data.education.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1.5">Education</p>
                {data.education.map((edu, i) => (
                  <div key={i} className="mb-2 text-[10px]">
                    <p className="font-bold text-zinc-900">{edu.degree}</p>
                    <p className="text-zinc-600">{edu.institution}</p>
                    <p className="text-zinc-400">{edu.year} {edu.gpa ? `• ${edu.gpa}` : ''}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Editorial Column */}
          <div className="col-span-8 space-y-4">
            {data.summary && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1">Profile</p>
                <p className="text-zinc-600">{data.summary}</p>
              </div>
            )}

            {data.experience.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-2">Experience</p>
                {data.experience.map((exp, i) => (
                  <div key={i} className="mb-3">
                    <div className="flex justify-between font-bold text-zinc-950">
                      <span>{exp.role} — {exp.company}</span>
                      <span className="text-zinc-400 font-normal text-[10px]">{exp.duration}</span>
                    </div>
                    <ul className="list-disc pl-4 text-zinc-600 mt-1 space-y-0.5">
                      {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            )}

            {data.projects.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1">Selected Projects</p>
                {data.projects.map((p, i) => (
                  <p key={i} className="text-zinc-600 mb-1"><strong>{p.name}:</strong> {p.description}</p>
                ))}
              </div>
            )}

            {data.certifications.length > 0 && (
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700 mb-1">Certifications</p>
                {data.certifications.map((c, i) => (
                  <p key={i} className="text-zinc-600">• <strong>{c.name}</strong> — {c.issuer} ({c.year})</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (template === 'navy-diplomat') {
    return (
      <div className="bg-white text-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 min-h-[680px] text-[11px] leading-relaxed">
        <div className="bg-[#1E3A8A] text-white px-6 py-5 flex items-center gap-4">
          {data.photo_data_url && (
            <img src={data.photo_data_url} alt={name} className="w-18 h-18 w-[72px] h-[72px] rounded-full object-cover border-2 border-sky-300 shrink-0" />
          )}
          <div className="flex-1">
            <h2 className="text-xl font-bold">{name}</h2>
            <p className="text-xs text-sky-200 font-medium">{headline}</p>
            <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[10px] text-blue-100/90 mt-1.5">
              {data.email && <span>{data.email}</span>}
              {data.phone && <span>• {data.phone}</span>}
              {data.location && <span>• {data.location}</span>}
            </div>
          </div>
        </div>
        <div className="h-1.5 bg-sky-500" />

        <div className="p-6 space-y-4">
          {data.summary && (
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-slate-700">
              <span className="font-bold text-[#1E3A8A] uppercase text-[10px] block mb-0.5">Executive Summary</span>
              {data.summary}
            </div>
          )}

          {data.skills.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase text-[#1E3A8A] border-b border-slate-200 pb-1 mb-2">Core Skills</h3>
              <div className="flex flex-wrap gap-1.5">
                {data.skills.map((s, i) => (
                  <span key={i} className="px-2.5 py-0.5 rounded bg-blue-50 text-[#1E3A8A] border border-blue-200 text-[10px] font-medium">{s}</span>
                ))}
              </div>
            </div>
          )}

          {data.experience.length > 0 && (
            <div>
              <h3 className="text-xs font-bold uppercase text-[#1E3A8A] border-b border-slate-200 pb-1 mb-2">Professional Experience</h3>
              {data.experience.map((exp, i) => (
                <div key={i} className="mb-2.5">
                  <div className="flex justify-between font-semibold text-slate-900">
                    <span>{exp.role} | {exp.company}</span>
                    <span className="text-sky-700 text-[10px]">{exp.duration}</span>
                  </div>
                  <ul className="list-disc pl-4 text-slate-600 mt-0.5">
                    {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            {data.education.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase text-[#1E3A8A] border-b border-slate-200 pb-1 mb-1.5">Education</h3>
                {data.education.map((edu, i) => (
                  <p key={i} className="text-slate-700 mb-1"><strong>{edu.degree}</strong> — {edu.institution} ({edu.year})</p>
                ))}
              </div>
            )}
            {data.certifications.length > 0 && (
              <div>
                <h3 className="text-xs font-bold uppercase text-[#1E3A8A] border-b border-slate-200 pb-1 mb-1.5">Certifications</h3>
                {data.certifications.map((c, i) => (
                  <p key={i} className="text-slate-700 mb-1">• <strong>{c.name}</strong> ({c.issuer})</p>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  // executive-classic & minimalist-clean
  const isExec = template === 'executive-classic';
  const accentText = isExec ? 'text-blue-700 border-blue-700' : 'text-emerald-700 border-emerald-600';

  return (
    <div className={`bg-white text-slate-800 rounded-xl shadow-lg overflow-hidden border border-slate-200 min-h-[680px] p-6 space-y-4 text-[11px] leading-relaxed ${isExec ? 'font-serif' : 'font-sans'}`}>
      <div className={`flex items-center justify-between border-b-2 pb-3 ${isExec ? 'border-blue-700' : 'border-emerald-600'}`}>
        <div>
          <h2 className="text-xl font-bold text-slate-900">{name}</h2>
          <p className={`text-xs font-semibold ${isExec ? 'text-blue-700' : 'text-emerald-700'}`}>{headline}</p>
          <p className="text-[10px] text-slate-500 mt-1">
            {[data.email, data.phone, data.location, data.linkedin, data.github].filter(Boolean).join(' | ')}
          </p>
        </div>
        {data.photo_data_url && (
          <img
            src={data.photo_data_url}
            alt={name}
            className={`w-16 h-16 object-cover border ${isExec ? 'rounded-md border-blue-200' : 'rounded-full border-emerald-300'}`}
          />
        )}
      </div>

      {data.summary && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Summary</h3>
          <p className="text-slate-600">{data.summary}</p>
        </div>
      )}

      {data.skills.length > 0 && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Skills</h3>
          <p className="text-slate-700">{data.skills.join(' • ')}</p>
        </div>
      )}

      {data.experience.length > 0 && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Experience</h3>
          {data.experience.map((exp, i) => (
            <div key={i} className="mb-2.5">
              <div className="flex justify-between font-semibold text-slate-900">
                <span>{exp.role} — {exp.company}</span>
                <span className="text-slate-500">{exp.duration}</span>
              </div>
              <ul className="list-disc pl-4 text-slate-600 mt-0.5">
                {exp.bullets.map((b, j) => <li key={j}>{b}</li>)}
              </ul>
            </div>
          ))}
        </div>
      )}

      {data.projects.length > 0 && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Projects</h3>
          {data.projects.map((p, i) => (
            <p key={i} className="text-slate-600 mb-1"><strong>{p.name}:</strong> {p.description}</p>
          ))}
        </div>
      )}

      {data.education.length > 0 && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Education</h3>
          {data.education.map((edu, i) => (
            <div key={i} className="flex justify-between">
              <span><strong>{edu.degree}</strong> — {edu.institution} {edu.gpa ? `(${edu.gpa})` : ''}</span>
              <span className="text-slate-500">{edu.year}</span>
            </div>
          ))}
        </div>
      )}

      {data.certifications.length > 0 && (
        <div>
          <h3 className={`text-xs font-bold uppercase tracking-wider border-b pb-0.5 mb-1.5 ${accentText}`}>Certifications</h3>
          {data.certifications.map((c, i) => (
            <p key={i} className="text-slate-600">• <strong>{c.name}</strong> — {c.issuer} ({c.year})</p>
          ))}
        </div>
      )}
    </div>
  );
};
