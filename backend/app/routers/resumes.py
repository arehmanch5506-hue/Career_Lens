"""
Resumes Router (Module 2 & Module 12: Upload, Parse, List, Compare, Secure Delete)
"""
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    ExtractedSkill,
    Resume,
    ResumeSection,
    ResumeVersion,
    User,
)
from app.ai.resume_parser import extract_resume_data

router = APIRouter(tags=["Resumes"])
settings = get_settings()


@router.post("/resumes/upload", status_code=status.HTTP_201_CREATED)
async def upload_resume(
    file: UploadFile = File(...),
    title: str = Form(default=""),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    filename = file.filename or "resume"
    ext = Path(filename).suffix.lower()
    if ext not in settings.ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=400, detail="Only PDF, DOCX, and Image (PNG, JPG, WEBP) files are supported")

    content = await file.read()
    if len(content) == 0:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(status_code=400, detail="File exceeds maximum allowed size (10 MB)")

    # Basic magic-byte validation against malicious disguises
    if ext == ".pdf" and not content.startswith(b"%PDF"):
        raise HTTPException(status_code=400, detail="Invalid PDF file signature")
    if ext == ".docx" and not content.startswith(b"PK"):
        raise HTTPException(status_code=400, detail="Invalid DOCX file signature")
    if ext == ".png" and not content.startswith(b"\x89PNG"):
        raise HTTPException(status_code=400, detail="Invalid PNG image signature")
    if ext in {".jpg", ".jpeg"} and not content.startswith(b"\xff\xd8\xff"):
        raise HTTPException(status_code=400, detail="Invalid JPEG image signature")
    if ext == ".webp" and not (content.startswith(b"RIFF") and b"WEBP" in content[:16]):
        raise HTTPException(status_code=400, detail="Invalid WEBP image signature")

    user_dir = settings.UPLOAD_DIR / str(current_user.id)
    user_dir.mkdir(parents=True, exist_ok=True)
    safe_name = f"{uuid.uuid4().hex}{ext}"
    saved_path = user_dir / safe_name
    saved_path.write_bytes(content)

    file_type = ext.lstrip(".")
    try:
        parsed = extract_resume_data(str(saved_path), file_type)
    except Exception as exc:
        saved_path.unlink(missing_ok=True)
        raise HTTPException(status_code=422, detail=f"Failed to parse resume document: {exc}")

    resume_title = title.strip() or Path(filename).stem
    resume = Resume(
        user_id=current_user.id,
        title=resume_title,
        original_filename=filename,
        file_path=str(saved_path),
        file_type=file_type,
        file_size=len(content),
        raw_text=parsed["raw_text"],
        is_scanned=parsed["is_scanned"],
        ocr_used=parsed["ocr_used"],
        parsed_metadata={
            "contact": parsed["contact"],
            "experience_years": parsed["experience_years"],
            "education": parsed["education"],
            "formatting_info": parsed["formatting_info"],
            "bullets": parsed["bullets"],
        },
    )
    db.add(resume)
    db.flush()

    # Save version 1 (immutable original)
    version = ResumeVersion(
        resume_id=resume.id,
        version_number=1,
        label="Original Upload",
        raw_text=parsed["raw_text"],
        structured_content=parsed["sections"],
    )
    db.add(version)

    for idx, (sec_name, sec_text) in enumerate(parsed["sections"].items()):
        db.add(ResumeSection(
            resume_id=resume.id,
            section_name=sec_name,
            content=sec_text,
            order_index=idx,
        ))

    for sk in parsed["skills"]:
        db.add(ExtractedSkill(
            resume_id=resume.id,
            skill_name=sk["skill_name"],
            category=sk["category"],
            confidence=sk["confidence"],
        ))

    db.commit()
    db.refresh(resume)
    return _serialize_resume(resume, db)


@router.get("/resumes")
def list_resumes(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    resumes = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.created_at.desc())
        .all()
    )
    return [_serialize_resume(r, db) for r in resumes]


@router.get("/resumes/{resume_id}")
def get_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")
    return _serialize_resume(resume, db, include_text=True)


@router.get("/resumes/{resume_id}/compare/{other_id}")
def compare_resumes(
    resume_id: int,
    other_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Module 12: Compare two resume versions on completeness, skills, and ATS metrics."""
    r1 = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    r2 = db.query(Resume).filter(Resume.id == other_id, Resume.user_id == current_user.id).first()
    if not r1 or not r2:
        raise HTTPException(status_code=404, detail="One or both resumes not found")

    s1 = {s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == r1.id).all()}
    s2 = {s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == r2.id).all()}
    sec1 = [s.section_name for s in db.query(ResumeSection).filter(ResumeSection.resume_id == r1.id).all()]
    sec2 = [s.section_name for s in db.query(ResumeSection).filter(ResumeSection.resume_id == r2.id).all()]

    return {
        "base_resume": {"id": r1.id, "title": r1.title, "skill_count": len(s1), "sections": sec1, "word_count": len(r1.raw_text.split())},
        "target_resume": {"id": r2.id, "title": r2.title, "skill_count": len(s2), "sections": sec2, "word_count": len(r2.raw_text.split())},
        "skills_added": sorted(s2 - s1),
        "skills_removed": sorted(s1 - s2),
        "common_skills": sorted(s1 & s2),
    }


@router.delete("/resumes/{resume_id}")
def delete_resume(
    resume_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    if resume.file_path and resume.file_path != "builder":
        Path(resume.file_path).unlink(missing_ok=True)

    db.delete(resume)
    db.commit()
    return {"message": "Resume and all associated records securely deleted"}


def _serialize_resume(resume: Resume, db: Session, include_text: bool = False) -> dict:
    skills = db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).all()
    sections = (
        db.query(ResumeSection)
        .filter(ResumeSection.resume_id == resume.id)
        .order_by(ResumeSection.order_index)
        .all()
    )
    data = {
        "id": resume.id,
        "title": resume.title,
        "original_filename": resume.original_filename,
        "file_type": resume.file_type,
        "file_size": resume.file_size,
        "is_scanned": resume.is_scanned,
        "ocr_used": resume.ocr_used,
        "parsed_metadata": resume.parsed_metadata or {},
        "skills": [{"skill_name": s.skill_name, "category": s.category} for s in skills],
        "sections": [{"section_name": s.section_name, "content": s.content} for s in sections],
        "created_at": resume.created_at.isoformat() if resume.created_at else None,
    }
    if include_text:
        data["raw_text"] = resume.raw_text
    return data
