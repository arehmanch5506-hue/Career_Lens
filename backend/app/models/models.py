"""
CareerLens Normalized Database Models (SQLAlchemy ORM)
Compatible with both PostgreSQL and SQLite.
"""
from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
    Index,
)
from sqlalchemy.orm import relationship
from app.core.database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, nullable=False, index=True)
    full_name = Column(String(255), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    profile = relationship("UserProfile", back_populates="user", uselist=False, cascade="all, delete-orphan")
    settings = relationship("UserSetting", back_populates="user", uselist=False, cascade="all, delete-orphan")
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    job_descriptions = relationship("JobDescription", back_populates="user", cascade="all, delete-orphan")
    analyses = relationship("ResumeAnalysis", back_populates="user", cascade="all, delete-orphan")
    roadmaps = relationship("CareerRoadmap", back_populates="user", cascade="all, delete-orphan")
    saved_jobs = relationship("SavedJob", back_populates="user", cascade="all, delete-orphan")


class UserProfile(Base):
    __tablename__ = "user_profiles"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    headline = Column(String(255), default="")
    phone = Column(String(64), default="")
    location = Column(String(255), default="")
    avatar_url = Column(Text, default="")
    bio = Column(Text, default="")
    education = Column(JSON, default=list)        # list of {degree, institution, year, field}
    experience = Column(JSON, default=list)       # list of {title, company, years, summary}
    skills = Column(JSON, default=list)           # list of strings
    career_interests = Column(JSON, default=list) # list of strings
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="profile")


class UserSetting(Base):
    __tablename__ = "user_settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False)
    theme = Column(String(20), default="dark")
    ai_consent = Column(Boolean, default=False)
    external_llm_enabled = Column(Boolean, default=False)
    scoring_weights = Column(JSON, default=lambda: {
        "skills": 0.35,
        "experience": 0.25,
        "education": 0.15,
        "semantic": 0.15,
        "keywords": 0.10,
    })
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    user = relationship("User", back_populates="settings")


class Resume(Base):
    __tablename__ = "resumes"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    original_filename = Column(String(255), nullable=False)
    file_path = Column(String(512), nullable=False)
    file_type = Column(String(20), nullable=False)  # pdf, docx, builder
    file_size = Column(Integer, default=0)
    raw_text = Column(Text, default="")
    is_scanned = Column(Boolean, default=False)
    ocr_used = Column(Boolean, default=False)
    parsed_metadata = Column(JSON, default=dict)    # contact, experience_years, formatting_info
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False)

    user = relationship("User", back_populates="resumes")
    versions = relationship("ResumeVersion", back_populates="resume", cascade="all, delete-orphan")
    sections = relationship("ResumeSection", back_populates="resume", cascade="all, delete-orphan")
    skills = relationship("ExtractedSkill", back_populates="resume", cascade="all, delete-orphan")
    analyses = relationship("ResumeAnalysis", back_populates="resume", cascade="all, delete-orphan")


class ResumeVersion(Base):
    __tablename__ = "resume_versions"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    version_number = Column(Integer, default=1, nullable=False)
    label = Column(String(120), default="Original")
    template_name = Column(String(64), default="modern-clean")
    structured_content = Column(JSON, default=dict)
    raw_text = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    resume = relationship("Resume", back_populates="versions")


class ResumeSection(Base):
    __tablename__ = "resume_sections"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    section_name = Column(String(100), nullable=False)  # summary, experience, education, skills, projects, certifications
    content = Column(Text, default="")
    structured_items = Column(JSON, default=list)
    order_index = Column(Integer, default=0)

    resume = relationship("Resume", back_populates="sections")


class ExtractedSkill(Base):
    __tablename__ = "extracted_skills"

    id = Column(Integer, primary_key=True, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_name = Column(String(120), nullable=False)
    category = Column(String(64), default="technical")  # technical, soft, tool, certification
    confidence = Column(Float, default=1.0)
    verified = Column(Boolean, default=True)

    resume = relationship("Resume", back_populates="skills")


class JobDescription(Base):
    __tablename__ = "job_descriptions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    company = Column(String(255), default="")
    industry = Column(String(120), default="Technology")
    raw_text = Column(Text, nullable=False)
    experience_required_years = Column(Float, default=0.0)
    education_required = Column(String(255), default="")
    responsibilities = Column(JSON, default=list)
    parsed_summary = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="job_descriptions")
    requirements = relationship("JobRequirement", back_populates="job_description", cascade="all, delete-orphan")
    analyses = relationship("ResumeAnalysis", back_populates="job_description", cascade="all, delete-orphan")


class JobRequirement(Base):
    __tablename__ = "job_requirements"

    id = Column(Integer, primary_key=True, index=True)
    job_id = Column(Integer, ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=False, index=True)
    requirement_text = Column(String(255), nullable=False)
    category = Column(String(50), default="mandatory")  # mandatory, preferred, additional
    skill_type = Column(String(50), default="technical")  # technical, soft, education, certification

    job_description = relationship("JobDescription", back_populates="requirements")


class ResumeAnalysis(Base):
    __tablename__ = "resume_analyses"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=False, index=True)
    overall_score = Column(Float, nullable=False)
    explanation_summary = Column(Text, default="")
    scoring_weights = Column(JSON, default=dict)
    timeline_data = Column(JSON, default=list)
    sentiment_radar = Column(JSON, default=dict)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="analyses")
    resume = relationship("Resume", back_populates="analyses")
    job_description = relationship("JobDescription", back_populates="analyses")
    match_result = relationship("MatchResult", back_populates="analysis", uselist=False, cascade="all, delete-orphan")
    ats_report = relationship("AtsReport", back_populates="analysis", uselist=False, cascade="all, delete-orphan")
    skill_gaps = relationship("SkillGap", back_populates="analysis", cascade="all, delete-orphan")
    suggestions = relationship("ImprovementSuggestion", back_populates="analysis", cascade="all, delete-orphan")


class MatchResult(Base):
    __tablename__ = "match_results"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("resume_analyses.id", ondelete="CASCADE"), unique=True, nullable=False)
    skill_score = Column(Float, default=0.0)
    experience_score = Column(Float, default=0.0)
    education_score = Column(Float, default=0.0)
    semantic_score = Column(Float, default=0.0)
    keyword_coverage = Column(Float, default=0.0)
    strengths = Column(JSON, default=list)
    weaknesses = Column(JSON, default=list)
    score_breakdown = Column(JSON, default=dict)

    analysis = relationship("ResumeAnalysis", back_populates="match_result")


class AtsReport(Base):
    __tablename__ = "ats_reports"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("resume_analyses.id", ondelete="CASCADE"), unique=True, nullable=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    ats_score = Column(Float, default=0.0)
    font_check_passed = Column(Boolean, default=True)
    header_parsing_score = Column(Float, default=100.0)
    table_detection_passed = Column(Boolean, default=True)
    keyword_coverage_score = Column(Float, default=0.0)
    formatting_issues = Column(JSON, default=list)
    parsing_issues = Column(JSON, default=list)
    missing_sections = Column(JSON, default=list)
    keyword_gaps = Column(JSON, default=list)
    recommendations = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    analysis = relationship("ResumeAnalysis", back_populates="ats_report")


class SkillGap(Base):
    __tablename__ = "skill_gaps"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("resume_analyses.id", ondelete="CASCADE"), nullable=False, index=True)
    skill_name = Column(String(120), nullable=False)
    status = Column(String(32), nullable=False)  # strongly_matched, partially_matched, missing, not_verified
    category = Column(String(64), default="technical")
    priority = Column(String(32), default="medium")  # high, medium, low
    reason = Column(Text, default="")
    learning_resources = Column(JSON, default=list)
    project_suggestion = Column(Text, default="")

    analysis = relationship("ResumeAnalysis", back_populates="skill_gaps")


class ImprovementSuggestion(Base):
    __tablename__ = "improvement_suggestions"

    id = Column(Integer, primary_key=True, index=True)
    analysis_id = Column(Integer, ForeignKey("resume_analyses.id", ondelete="CASCADE"), nullable=False, index=True)
    original_sentence = Column(Text, nullable=False)
    improved_sentence = Column(Text, nullable=False)
    style = Column(String(50), default="professional")  # professional, technical, concise, achievement
    reason = Column(Text, default="")
    relevant_requirement = Column(String(255), default="")
    expected_benefit = Column(String(255), default="")
    status = Column(String(32), default="pending")  # pending, accepted, rejected, edited

    analysis = relationship("ResumeAnalysis", back_populates="suggestions")


class CareerRoadmap(Base):
    __tablename__ = "career_roadmaps"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    target_role = Column(String(255), nullable=False)
    current_level = Column(String(64), default="Beginner")
    stages = Column(JSON, default=list)
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="roadmaps")
    progress_items = relationship("RoadmapProgress", back_populates="roadmap", cascade="all, delete-orphan")


class RoadmapProgress(Base):
    __tablename__ = "roadmap_progress"

    id = Column(Integer, primary_key=True, index=True)
    roadmap_id = Column(Integer, ForeignKey("career_roadmaps.id", ondelete="CASCADE"), nullable=False, index=True)
    stage_index = Column(Integer, nullable=False)
    milestone_title = Column(String(255), nullable=False)
    completed = Column(Boolean, default=False)
    updated_at = Column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)

    roadmap = relationship("CareerRoadmap", back_populates="progress_items")


class SavedJob(Base):
    __tablename__ = "saved_jobs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    job_id = Column(Integer, ForeignKey("job_descriptions.id", ondelete="CASCADE"), nullable=True)
    title = Column(String(255), nullable=False)
    company = Column(String(255), default="")
    source = Column(String(120), default="User Entry")
    notes = Column(Text, default="")
    created_at = Column(DateTime(timezone=True), default=utcnow, nullable=False)

    user = relationship("User", back_populates="saved_jobs")


Index("ix_resumes_user_created", Resume.user_id, Resume.created_at)
Index("ix_analyses_user_created", ResumeAnalysis.user_id, ResumeAnalysis.created_at)
