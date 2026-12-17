"""
AI Resume Builder & Exporter Router (Module 8)
Creates new resume versions without overwriting original uploaded resumes.
Exports to PDF and DOCX.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import ExtractedSkill, Resume, ResumeSection, ResumeVersion, User
from app.schemas.schemas import BuilderCreateRequest, BuilderPolishRequest
from app.ai.exporter import export_resume_docx, export_resume_pdf
from app.ai.rewriter import polish_cv_details

router = APIRouter(tags=["Resume Builder"])


@router.post("/builder/polish")
def polish_resume_details(
    payload: BuilderPolishRequest,
    current_user: User = Depends(get_current_user),
):
    """AI-polish short user notes into professional CV summary and bullet points."""
    return polish_cv_details(
        headline=payload.headline,
        summary=payload.summary,
        skills=payload.skills,
        experience=payload.experience,
        projects=payload.projects,
    )


@router.post("/builder/create", status_code=status.HTTP_201_CREATED)
def create_built_resume(
    payload: BuilderCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    raw_text = _flatten_structured_resume(payload.structured_content)

    # Never overwrite original uploaded resume; create a new tailored Resume entry
    resume = Resume(
        user_id=current_user.id,
        title=payload.title.strip(),
        original_filename=f"{payload.title.strip()}.pdf",
        file_path="builder",
        file_type="builder",
        file_size=len(raw_text.encode("utf-8")),
        raw_text=raw_text,
        parsed_metadata={
            "contact": {
                "email": payload.structured_content.get("email", ""),
                "phone": payload.structured_content.get("phone", ""),
            },
            "experience_years": len(payload.structured_content.get("experience", [])),
            "education": [e.get("degree", "") for e in payload.structured_content.get("education", [])],
            "formatting_info": {"has_tables": False, "has_multi_column": False, "unusual_fonts": []},
            "bullets": [
                b
                for exp in payload.structured_content.get("experience", [])
                for b in exp.get("bullets", [])
            ],
        },
    )
    db.add(resume)
    db.flush()

    version = ResumeVersion(
        resume_id=resume.id,
        version_number=1,
        label="Built Resume",
        template_name=payload.template_name,
        structured_content=payload.structured_content,
        raw_text=raw_text,
    )
    db.add(version)

    for idx, sec_key in enumerate(["summary", "experience", "education", "skills", "projects", "certifications"]):
        val = payload.structured_content.get(sec_key)
        if val:
            db.add(ResumeSection(
                resume_id=resume.id,
                section_name=sec_key,
                content=str(val),
                order_index=idx,
            ))

    for sk in payload.structured_content.get("skills", []):
        db.add(ExtractedSkill(
            resume_id=resume.id,
            skill_name=str(sk),
            category="technical",
            confidence=1.0,
        ))

    db.commit()
    db.refresh(resume)
    return {"id": resume.id, "version_id": version.id, "title": resume.title, "template_name": payload.template_name}


@router.put("/builder/{resume_id}")
def update_built_resume(
    resume_id: int,
    payload: BuilderCreateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    latest_ver = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id)
        .order_by(ResumeVersion.version_number.desc())
        .first()
    )
    next_num = (latest_ver.version_number + 1) if latest_ver else 1
    raw_text = _flatten_structured_resume(payload.structured_content)

    new_ver = ResumeVersion(
        resume_id=resume.id,
        version_number=next_num,
        label=f"v{next_num} - {payload.title}",
        template_name=payload.template_name,
        structured_content=payload.structured_content,
        raw_text=raw_text,
    )
    db.add(new_ver)
    resume.title = payload.title.strip()
    resume.raw_text = raw_text
    db.commit()
    return {"id": resume.id, "version_number": next_num, "title": resume.title}


@router.get("/builder/{resume_id}/export")
def export_built_resume(
    resume_id: int,
    format: str = Query("pdf", pattern="^(pdf|docx)$"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    latest_ver = (
        db.query(ResumeVersion)
        .filter(ResumeVersion.resume_id == resume.id)
        .order_by(ResumeVersion.version_number.desc())
        .first()
    )
    structured = (
        latest_ver.structured_content
        if latest_ver and isinstance(latest_ver.structured_content, dict) and "full_name" in latest_ver.structured_content
        else {
            "full_name": resume.title,
            "summary": resume.raw_text[:800],
            "skills": [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).all()],
            "experience": [],
            "education": [],
        }
    )

    template_name = latest_ver.template_name if latest_ver else "modern-sidebar"

    if format == "docx":
        data = export_resume_docx(structured, template_name=template_name)
        return Response(
            content=data,
            media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            headers={"Content-Disposition": f'attachment; filename="{resume.title}.docx"'},
        )
    else:
        data = export_resume_pdf(structured, template_name=template_name)
        return Response(
            content=data,
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="{resume.title}.pdf"'},
        )


def _flatten_structured_resume(content: dict) -> str:
    parts = [
        content.get("full_name", ""),
        content.get("email", ""),
        content.get("phone", ""),
        content.get("summary", ""),
        "Skills: " + ", ".join(content.get("skills", [])),
    ]
    for exp in content.get("experience", []):
        parts.append(f"{exp.get('role', '')} at {exp.get('company', '')} ({exp.get('duration', '')})")
        for b in exp.get("bullets", []):
            parts.append(f"- {b}")
    for proj in content.get("projects", []):
        parts.append(f"Project: {proj.get('name', '')} - {proj.get('description', '')}")
    for edu in content.get("education", []):
        parts.append(f"Education: {edu.get('degree', '')} - {edu.get('institution', '')} ({edu.get('year', '')})")
    return "\n".join(p for p in parts if p)
