"""
Job Descriptions Router (Module 3)
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import JobDescription, JobRequirement, User
from app.schemas.schemas import JobAnalyzeRequest, JobRequirementsUpdateRequest
from app.ai.jd_analyzer import analyze_job_description

router = APIRouter(tags=["Job Descriptions"])


@router.post("/jobs/analyze", status_code=status.HTTP_201_CREATED)
def analyze_job(
    payload: JobAnalyzeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    parsed = analyze_job_description(payload.title, payload.raw_text, payload.company)
    jd = JobDescription(
        user_id=current_user.id,
        title=parsed["title"],
        company=parsed["company"],
        industry=parsed["industry"],
        raw_text=payload.raw_text,
        experience_required_years=parsed["experience_required_years"],
        education_required=parsed["education_required"],
        responsibilities=parsed["responsibilities"],
        parsed_summary=parsed["parsed_summary"],
    )
    db.add(jd)
    db.flush()

    for req in parsed["requirements"]:
        db.add(JobRequirement(
            job_id=jd.id,
            requirement_text=req["requirement_text"],
            category=req["category"],
            skill_type=req["skill_type"],
        ))

    db.commit()
    db.refresh(jd)
    return _serialize_jd(jd, db)


@router.get("/jobs")
def list_jobs(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    jobs = (
        db.query(JobDescription)
        .filter(JobDescription.user_id == current_user.id)
        .order_by(JobDescription.created_at.desc())
        .all()
    )
    return [_serialize_jd(j, db) for j in jobs]


@router.get("/jobs/{job_id}")
def get_job(
    job_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    jd = db.query(JobDescription).filter(JobDescription.id == job_id, JobDescription.user_id == current_user.id).first()
    if not jd:
        raise HTTPException(status_code=404, detail="Job description not found")
    return _serialize_jd(jd, db)


@router.put("/jobs/{job_id}/requirements")
def update_job_requirements(
    job_id: int,
    payload: JobRequirementsUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allow users to edit extracted job requirements."""
    jd = db.query(JobDescription).filter(JobDescription.id == job_id, JobDescription.user_id == current_user.id).first()
    if not jd:
        raise HTTPException(status_code=404, detail="Job description not found")

    db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).delete()
    for req in payload.requirements:
        db.add(JobRequirement(
            job_id=jd.id,
            requirement_text=req.get("requirement_text", "").strip(),
            category=req.get("category", "mandatory"),
            skill_type=req.get("skill_type", "technical"),
        ))
    db.commit()
    return _serialize_jd(jd, db)


def _serialize_jd(jd: JobDescription, db: Session) -> dict:
    reqs = db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).all()
    return {
        "id": jd.id,
        "title": jd.title,
        "company": jd.company,
        "industry": jd.industry,
        "raw_text": jd.raw_text,
        "experience_required_years": jd.experience_required_years,
        "education_required": jd.education_required,
        "responsibilities": jd.responsibilities or [],
        "parsed_summary": jd.parsed_summary or {},
        "requirements": [
            {
                "id": r.id,
                "requirement_text": r.requirement_text,
                "category": r.category,
                "skill_type": r.skill_type,
            }
            for r in reqs
        ],
        "created_at": jd.created_at.isoformat() if jd.created_at else None,
    }
