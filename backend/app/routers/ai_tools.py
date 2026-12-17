"""
AI Tools Router (Modules 6, 7, 9, 10, 11)
- Sentence Rewriter (/ai/rewrite)
- Standalone Skill Gap Analysis (/ai/skill-gap)
- Career Roadmap Generator & Progress (/ai/career-roadmap, /ai/roadmaps)
- Smart Role Recommendations (/ai/recommendations)
- What-If Resume Simulator (/ai/what-if)
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    CareerRoadmap,
    ExtractedSkill,
    JobDescription,
    JobRequirement,
    Resume,
    RoadmapProgress,
    User,
    UserProfile,
)
from app.schemas.schemas import (
    CareerRoadmapRequest,
    RewriteRequest,
    RoadmapProgressRequest,
    SkillGapRequest,
    WhatIfRequest,
)
from app.ai.rewriter import rewrite_single_sentence
from app.ai.skill_gap_analyzer import analyze_skill_gaps
from app.ai.career_engine import generate_career_roadmap, recommend_roles, simulate_what_if

router = APIRouter(tags=["AI Career Tools"])


@router.post("/ai/rewrite")
def ai_rewrite_sentence(
    payload: RewriteRequest,
    current_user: User = Depends(get_current_user),
):
    return rewrite_single_sentence(
        sentence=payload.sentence,
        style=payload.style,
        target_requirement=payload.target_requirement,
    )


@router.post("/ai/skill-gap")
def ai_skill_gap(
    payload: SkillGapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
    jd = db.query(JobDescription).filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id).first()
    if not resume or not jd:
        raise HTTPException(status_code=404, detail="Resume or Job Description not found")

    resume_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).all()]
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    profile_skills = profile.skills if profile and profile.skills else []
    jd_reqs = [
        {"requirement_text": r.requirement_text, "category": r.category, "skill_type": r.skill_type}
        for r in db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).all()
    ]

    return analyze_skill_gaps(
        resume_text=resume.raw_text,
        resume_skills=resume_skills,
        profile_skills=profile_skills,
        jd_requirements=jd_reqs,
    )


@router.post("/ai/career-roadmap", status_code=status.HTTP_201_CREATED)
def create_career_roadmap(
    payload: CareerRoadmapRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    profile_skills = list(profile.skills) if profile and profile.skills else []

    # Also include skills from latest resume
    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .first()
    )
    if latest_resume:
        r_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == latest_resume.id).all()]
        profile_skills = list(dict.fromkeys(profile_skills + r_skills))

    roadmap_data = generate_career_roadmap(payload.target_role, profile_skills)
    roadmap = CareerRoadmap(
        user_id=current_user.id,
        target_role=roadmap_data["target_role"],
        current_level="Intermediate" if len(profile_skills) >= 5 else "Beginner",
        stages=roadmap_data["stages"],
    )
    db.add(roadmap)
    db.flush()

    for st in roadmap_data["stages"]:
        db.add(RoadmapProgress(
            roadmap_id=roadmap.id,
            stage_index=st["stage_index"],
            milestone_title=st["milestone"],
            completed=st["initial_completion_pct"] >= 100.0,
        ))

    db.commit()
    db.refresh(roadmap)
    return _serialize_roadmap(roadmap, db)


@router.get("/ai/roadmaps")
def list_roadmaps(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    roadmaps = (
        db.query(CareerRoadmap)
        .filter(CareerRoadmap.user_id == current_user.id)
        .order_by(CareerRoadmap.created_at.desc())
        .all()
    )
    return [_serialize_roadmap(r, db) for r in roadmaps]


@router.patch("/ai/roadmaps/{roadmap_id}/progress")
def update_roadmap_progress(
    roadmap_id: int,
    payload: RoadmapProgressRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    roadmap = db.query(CareerRoadmap).filter(CareerRoadmap.id == roadmap_id, CareerRoadmap.user_id == current_user.id).first()
    if not roadmap:
        raise HTTPException(status_code=404, detail="Roadmap not found")

    item = (
        db.query(RoadmapProgress)
        .filter(RoadmapProgress.roadmap_id == roadmap_id, RoadmapProgress.stage_index == payload.stage_index)
        .first()
    )
    if not item:
        raise HTTPException(status_code=404, detail="Stage milestone not found")

    item.completed = payload.completed
    db.commit()
    return _serialize_roadmap(roadmap, db)


@router.get("/ai/recommendations")
def get_role_recommendations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    skills = list(profile.skills) if profile and profile.skills else []
    interests = list(profile.career_interests) if profile and profile.career_interests else []

    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .first()
    )
    if latest_resume:
        r_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == latest_resume.id).all()]
        skills = list(dict.fromkeys(skills + r_skills))

    return recommend_roles(skills, interests)


@router.post("/ai/what-if")
def run_what_if_simulation(
    payload: WhatIfRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
    jd = db.query(JobDescription).filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id).first()
    if not resume or not jd:
        raise HTTPException(status_code=404, detail="Resume or Job Description not found")

    resume_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).all()]
    jd_reqs = [
        {"requirement_text": r.requirement_text, "category": r.category, "skill_type": r.skill_type}
        for r in db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).all()
    ]
    meta = resume.parsed_metadata or {}

    return simulate_what_if(
        resume_text=resume.raw_text,
        resume_skills=resume_skills,
        resume_exp_years=float(meta.get("experience_years", 0.0)),
        resume_education=meta.get("education", []),
        jd_text=jd.raw_text,
        jd_requirements=jd_reqs,
        jd_exp_years=jd.experience_required_years,
        jd_education=jd.education_required,
        added_skills=payload.added_skills,
        added_project_text=payload.added_project_text,
        added_exp_years=payload.added_exp_years,
    )


def _serialize_roadmap(roadmap: CareerRoadmap, db: Session) -> dict:
    prog = (
        db.query(RoadmapProgress)
        .filter(RoadmapProgress.roadmap_id == roadmap.id)
        .order_by(RoadmapProgress.stage_index)
        .all()
    )
    prog_map = {p.stage_index: p.completed for p in prog}
    stages = []
    for st in roadmap.stages or []:
        idx = st.get("stage_index", 0)
        stages.append({**st, "completed": prog_map.get(idx, False)})

    return {
        "id": roadmap.id,
        "target_role": roadmap.target_role,
        "current_level": roadmap.current_level,
        "stages": stages,
        "created_at": roadmap.created_at.isoformat() if roadmap.created_at else None,
    }
