/**
 * CareerLens API Client (Logic Layer — completely separated from UI components)
 */

const API_BASE = '/api';

export function getToken(): string | null {
  return localStorage.getItem('careerlens_token');
}

export function setToken(token: string | null) {
  if (token) {
    localStorage.setItem('careerlens_token', token);
  } else {
    localStorage.removeItem('careerlens_token');
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  if (!res.ok) {
    const errBody = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(errBody.detail || `Request failed (${res.status})`);
  }
  return res.json();
}

export async function downloadBlob(path: string, filename: string) {
  const token = getToken();
  const res = await fetch(`${API_BASE}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
  if (!res.ok) throw new Error('Download failed');
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// --- Auth & Profile ---
export const authApi = {
  register: (data: { email: string; full_name: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  login: (data: { email: string; password: string }) =>
    request<{ access_token: string; user: any }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  demoLogin: () =>
    request<{ access_token: string; user: any }>('/auth/demo-login', {
      method: 'POST',
    }),
  forgotPassword: (email: string) =>
    request<{ message: string; reset_token?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    }),
  resetPassword: (token: string, new_password: string) =>
    request<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ token, new_password }),
    }),
  getProfile: () => request<any>('/profile'),
  updateProfile: (data: any) =>
    request<{ message: string }>('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  updateSettings: (data: any) =>
    request<{ message: string }>('/settings', { method: 'PUT', body: JSON.stringify(data) }),
};

// --- Resumes ---
export const resumesApi = {
  upload: (file: File, title?: string) => {
    const fd = new FormData();
    fd.append('file', file);
    if (title) fd.append('title', title);
    return request<any>('/resumes/upload', { method: 'POST', body: fd });
  },
  list: () => request<any[]>('/resumes'),
  get: (id: number) => request<any>(`/resumes/${id}`),
  compare: (id1: number, id2: number) => request<any>(`/resumes/${id1}/compare/${id2}`),
  remove: (id: number) => request<any>(`/resumes/${id}`, { method: 'DELETE' }),
};

// --- Jobs ---
export const jobsApi = {
  analyze: (data: { title: string; company: string; raw_text: string }) =>
    request<any>('/jobs/analyze', { method: 'POST', body: JSON.stringify(data) }),
  list: () => request<any[]>('/jobs'),
  updateRequirements: (jobId: number, requirements: any[]) =>
    request<any>(`/jobs/${jobId}/requirements`, {
      method: 'PUT',
      body: JSON.stringify({ requirements }),
    }),
};

// --- Analysis ---
export const analysisApi = {
  runMatch: (resume_id: number, job_id: number, weights?: Record<string, number>) =>
    request<any>('/analysis/match', {
      method: 'POST',
      body: JSON.stringify({ resume_id, job_id, weights }),
    }),
  history: () => request<any[]>('/analysis/history'),
  get: (id: number) => request<any>(`/analysis/${id}`),
  updateSuggestion: (id: number, status: string, edited_sentence?: string) =>
    request<any>(`/analysis/suggestions/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status, edited_sentence }),
    }),
};

// --- ATS ---
export const atsApi = {
  scan: (resume_id: number, job_id?: number) =>
    request<any>('/ats/scan', { method: 'POST', body: JSON.stringify({ resume_id, job_id }) }),
};

// --- AI Tools ---
export const aiToolsApi = {
  rewrite: (sentence: string, style: string, target_requirement = '') =>
    request<any>('/ai/rewrite', {
      method: 'POST',
      body: JSON.stringify({ sentence, style, target_requirement }),
    }),
  skillGap: (resume_id: number, job_id: number) =>
    request<any>('/ai/skill-gap', { method: 'POST', body: JSON.stringify({ resume_id, job_id }) }),
  createRoadmap: (target_role: string) =>
    request<any>('/ai/career-roadmap', { method: 'POST', body: JSON.stringify({ target_role }) }),
  listRoadmaps: () => request<any[]>('/ai/roadmaps'),
  toggleRoadmapStage: (roadmapId: number, stage_index: number, completed: boolean) =>
    request<any>(`/ai/roadmaps/${roadmapId}/progress`, {
      method: 'PATCH',
      body: JSON.stringify({ stage_index, completed }),
    }),
  recommendations: () => request<any[]>('/ai/recommendations'),
  whatIf: (payload: {
    resume_id: number;
    job_id: number;
    added_skills: string[];
    added_project_text: string;
    added_exp_years: number;
  }) => request<any>('/ai/what-if', { method: 'POST', body: JSON.stringify(payload) }),
};

// --- Resume Builder ---
export const builderApi = {
  create: (payload: { title: string; template_name: string; structured_content: any }) =>
    request<any>('/builder/create', { method: 'POST', body: JSON.stringify(payload) }),
  polish: (payload: {
    headline: string;
    summary: string;
    skills: string[];
    experience: any[];
    projects: any[];
  }) => request<any>('/builder/polish', { method: 'POST', body: JSON.stringify(payload) }),
};
