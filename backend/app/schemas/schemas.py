"""
Pydantic Request & Response Schemas for CareerLens API
"""
from typing import Any, Optional
from pydantic import BaseModel, EmailStr, Field


# --- Auth & Profile ---
class RegisterRequest(BaseModel):
    email: str = Field(..., min_length=4, max_length=255)
    full_name: str = Field(..., min_length=2, max_length=255)
    password: str = Field(..., min_length=6, max_length=128)


class LoginRequest(BaseModel):
    email: str
    password: str


class ForgotPasswordRequest(BaseModel):
    email: str


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(..., min_length=6, max_length=128)


class ProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    headline: Optional[str] = None
    phone: Optional[str] = None
    location: Optional[str] = None
    avatar_url: Optional[str] = None
    bio: Optional[str] = None
    education: Optional[list[dict[str, Any]]] = None
    experience: Optional[list[dict[str, Any]]] = None
    skills: Optional[list[str]] = None
    career_interests: Optional[list[str]] = None


class SettingsUpdateRequest(BaseModel):
    theme: Optional[str] = None
    ai_consent: Optional[bool] = None
    external_llm_enabled: Optional[bool] = None
    scoring_weights: Optional[dict[str, float]] = None


# --- Job Descriptions ---
class JobAnalyzeRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    company: str = ""
    raw_text: str = Field(..., min_length=20)


class JobRequirementsUpdateRequest(BaseModel):
    requirements: list[dict[str, str]]


# --- Analysis & ATS ---
class MatchRequest(BaseModel):
    resume_id: int
    job_id: int
    weights: Optional[dict[str, float]] = None


class AtsScanRequest(BaseModel):
    resume_id: int
    job_id: Optional[int] = None


class SuggestionActionRequest(BaseModel):
    status: str = Field(..., pattern="^(accepted|rejected|edited|pending)$")
    edited_sentence: Optional[str] = None


# --- AI Tools ---
class RewriteRequest(BaseModel):
    sentence: str = Field(..., min_length=5)
    style: str = Field("professional", pattern="^(professional|technical|concise|achievement)$")
    target_requirement: str = ""


class SkillGapRequest(BaseModel):
    resume_id: int
    job_id: int


class CareerRoadmapRequest(BaseModel):
    target_role: str = Field(..., min_length=2, max_length=255)


class RoadmapProgressRequest(BaseModel):
    stage_index: int
    completed: bool


class WhatIfRequest(BaseModel):
    resume_id: int
    job_id: int
    added_skills: list[str] = Field(default_factory=list)
    added_project_text: str = ""
    added_exp_years: float = 0.0


# --- Resume Builder ---
class BuilderCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=255)
    template_name: str = "modern-sidebar"
    structured_content: dict[str, Any]
    source_resume_id: Optional[int] = None


class BuilderPolishRequest(BaseModel):
    headline: str = ""
    summary: str = ""
    skills: list[str] = Field(default_factory=list)
    experience: list[dict[str, Any]] = Field(default_factory=list)
    projects: list[dict[str, Any]] = Field(default_factory=list)
