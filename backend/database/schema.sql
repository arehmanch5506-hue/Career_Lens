-- CareerLens PostgreSQL Database Schema
-- Normalized relational schema covering all 17 core tables

CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    hashed_password VARCHAR(255) NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_profiles (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    headline VARCHAR(255) DEFAULT '',
    phone VARCHAR(64) DEFAULT '',
    location VARCHAR(255) DEFAULT '',
    avatar_url TEXT DEFAULT '',
    bio TEXT DEFAULT '',
    education JSONB DEFAULT '[]'::jsonb,
    experience JSONB DEFAULT '[]'::jsonb,
    skills JSONB DEFAULT '[]'::jsonb,
    career_interests JSONB DEFAULT '[]'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_settings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER UNIQUE NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    theme VARCHAR(20) DEFAULT 'dark',
    ai_consent BOOLEAN DEFAULT FALSE,
    external_llm_enabled BOOLEAN DEFAULT FALSE,
    scoring_weights JSONB DEFAULT '{"skills":0.35,"experience":0.25,"education":0.15,"semantic":0.15,"keywords":0.10}'::jsonb,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resumes (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    file_path VARCHAR(512) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    file_size INTEGER DEFAULT 0,
    raw_text TEXT DEFAULT '',
    is_scanned BOOLEAN DEFAULT FALSE,
    ocr_used BOOLEAN DEFAULT FALSE,
    parsed_metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resume_versions (
    id SERIAL PRIMARY KEY,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    version_number INTEGER NOT NULL DEFAULT 1,
    label VARCHAR(120) DEFAULT 'Original',
    template_name VARCHAR(64) DEFAULT 'modern-clean',
    structured_content JSONB DEFAULT '{}'::jsonb,
    raw_text TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS resume_sections (
    id SERIAL PRIMARY KEY,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    section_name VARCHAR(100) NOT NULL,
    content TEXT DEFAULT '',
    structured_items JSONB DEFAULT '[]'::jsonb,
    order_index INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS extracted_skills (
    id SERIAL PRIMARY KEY,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    category VARCHAR(64) DEFAULT 'technical',
    confidence DOUBLE PRECISION DEFAULT 1.0,
    verified BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS job_descriptions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    company VARCHAR(255) DEFAULT '',
    industry VARCHAR(120) DEFAULT 'Technology',
    raw_text TEXT NOT NULL,
    experience_required_years DOUBLE PRECISION DEFAULT 0.0,
    education_required VARCHAR(255) DEFAULT '',
    responsibilities JSONB DEFAULT '[]'::jsonb,
    parsed_summary JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_requirements (
    id SERIAL PRIMARY KEY,
    job_id INTEGER NOT NULL REFERENCES job_descriptions(id) ON DELETE CASCADE,
    requirement_text VARCHAR(255) NOT NULL,
    category VARCHAR(50) DEFAULT 'mandatory',
    skill_type VARCHAR(50) DEFAULT 'technical'
);

CREATE TABLE IF NOT EXISTS resume_analyses (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    job_id INTEGER NOT NULL REFERENCES job_descriptions(id) ON DELETE CASCADE,
    overall_score DOUBLE PRECISION NOT NULL,
    explanation_summary TEXT DEFAULT '',
    scoring_weights JSONB DEFAULT '{}'::jsonb,
    timeline_data JSONB DEFAULT '[]'::jsonb,
    sentiment_radar JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS match_results (
    id SERIAL PRIMARY KEY,
    analysis_id INTEGER UNIQUE NOT NULL REFERENCES resume_analyses(id) ON DELETE CASCADE,
    skill_score DOUBLE PRECISION DEFAULT 0.0,
    experience_score DOUBLE PRECISION DEFAULT 0.0,
    education_score DOUBLE PRECISION DEFAULT 0.0,
    semantic_score DOUBLE PRECISION DEFAULT 0.0,
    keyword_coverage DOUBLE PRECISION DEFAULT 0.0,
    strengths JSONB DEFAULT '[]'::jsonb,
    weaknesses JSONB DEFAULT '[]'::jsonb,
    score_breakdown JSONB DEFAULT '{}'::jsonb
);

CREATE TABLE IF NOT EXISTS ats_reports (
    id SERIAL PRIMARY KEY,
    analysis_id INTEGER UNIQUE REFERENCES resume_analyses(id) ON DELETE CASCADE,
    resume_id INTEGER NOT NULL REFERENCES resumes(id) ON DELETE CASCADE,
    ats_score DOUBLE PRECISION DEFAULT 0.0,
    font_check_passed BOOLEAN DEFAULT TRUE,
    header_parsing_score DOUBLE PRECISION DEFAULT 100.0,
    table_detection_passed BOOLEAN DEFAULT TRUE,
    keyword_coverage_score DOUBLE PRECISION DEFAULT 0.0,
    formatting_issues JSONB DEFAULT '[]'::jsonb,
    parsing_issues JSONB DEFAULT '[]'::jsonb,
    missing_sections JSONB DEFAULT '[]'::jsonb,
    keyword_gaps JSONB DEFAULT '[]'::jsonb,
    recommendations JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS skill_gaps (
    id SERIAL PRIMARY KEY,
    analysis_id INTEGER NOT NULL REFERENCES resume_analyses(id) ON DELETE CASCADE,
    skill_name VARCHAR(120) NOT NULL,
    status VARCHAR(32) NOT NULL,
    category VARCHAR(64) DEFAULT 'technical',
    priority VARCHAR(32) DEFAULT 'medium',
    reason TEXT DEFAULT '',
    learning_resources JSONB DEFAULT '[]'::jsonb,
    project_suggestion TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS improvement_suggestions (
    id SERIAL PRIMARY KEY,
    analysis_id INTEGER NOT NULL REFERENCES resume_analyses(id) ON DELETE CASCADE,
    original_sentence TEXT NOT NULL,
    improved_sentence TEXT NOT NULL,
    style VARCHAR(50) DEFAULT 'professional',
    reason TEXT DEFAULT '',
    relevant_requirement VARCHAR(255) DEFAULT '',
    expected_benefit VARCHAR(255) DEFAULT '',
    status VARCHAR(32) DEFAULT 'pending'
);

CREATE TABLE IF NOT EXISTS career_roadmaps (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    target_role VARCHAR(255) NOT NULL,
    current_level VARCHAR(64) DEFAULT 'Beginner',
    stages JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS roadmap_progress (
    id SERIAL PRIMARY KEY,
    roadmap_id INTEGER NOT NULL REFERENCES career_roadmaps(id) ON DELETE CASCADE,
    stage_index INTEGER NOT NULL,
    milestone_title VARCHAR(255) NOT NULL,
    completed BOOLEAN DEFAULT FALSE,
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS saved_jobs (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    job_id INTEGER REFERENCES job_descriptions(id) ON DELETE CASCADE,
    title VARCHAR(255) NOT NULL,
    company VARCHAR(255) DEFAULT '',
    source VARCHAR(120) DEFAULT 'User Entry',
    notes TEXT DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ix_resumes_user_created ON resumes(user_id, created_at);
CREATE INDEX IF NOT EXISTS ix_analyses_user_created ON resume_analyses(user_id, created_at);
