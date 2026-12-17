"""
Dedicated ATS Compatibility Scanner Router (Module 5)
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import AtsReport, JobDescription, JobRequirement, Resume, ResumeSection, User
from app.schemas.schemas import AtsScanRequest
from app.ai.ats_scanner import run_ats_scan

router = APIRouter(tags=["ATS Scanner"])


@router.post("/ats/scan", status_code=status.HTTP_201_CREATED)
def scan_resume_ats(
    payload: AtsScanRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found")

    jd_keywords = None
    if payload.job_id:
        jd = db.query(JobDescription).filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id).first()
        if jd:
            jd_keywords = [r.requirement_text for r in db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).all()]

    sections = {s.section_name: s.content for s in db.query(ResumeSection).filter(ResumeSection.resume_id == resume.id).all()}
    meta = resume.parsed_metadata or {}

    report_data = run_ats_scan(
        raw_text=resume.raw_text,
        sections=sections,
        contact=meta.get("contact", {}),
        formatting_info=meta.get("formatting_info", {}),
        is_scanned=resume.is_scanned,
        ocr_used=resume.ocr_used,
        jd_keywords=jd_keywords,
    )

    ats_report = AtsReport(
        resume_id=resume.id,
        ats_score=report_data["ats_score"],
        font_check_passed=report_data["font_check_passed"],
        header_parsing_score=report_data["header_parsing_score"],
        table_detection_passed=report_data["table_detection_passed"],
        keyword_coverage_score=report_data["keyword_coverage_score"],
        formatting_issues=report_data["formatting_issues"],
        parsing_issues=report_data["parsing_issues"],
        missing_sections=report_data["missing_sections"],
        keyword_gaps=report_data["keyword_gaps"],
        recommendations=report_data["recommendations"],
    )
    db.add(ats_report)
    db.commit()
    db.refresh(ats_report)

    return {
        "id": ats_report.id,
        "resume_id": resume.id,
        "resume_title": resume.title,
        **report_data,
    }


@router.get("/ats/report/{report_id}")
def get_ats_report(
    report_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = db.query(AtsReport).filter(AtsReport.id == report_id).first()
    if not report:
        raise HTTPException(status_code=404, detail="ATS report not found")

    resume = db.query(Resume).filter(Resume.id == report.resume_id, Resume.user_id == current_user.id).first()
    if not resume:
        raise HTTPException(status_code=403, detail="Not authorized to access this report")

    return {
        "id": report.id,
        "resume_id": report.resume_id,
        "resume_title": resume.title,
        "ats_score": report.ats_score,
        "font_check_passed": report.font_check_passed,
        "header_parsing_score": report.header_parsing_score,
        "table_detection_passed": report.table_detection_passed,
        "keyword_coverage_score": report.keyword_coverage_score,
        "formatting_issues": report.formatting_issues,
        "parsing_issues": report.parsing_issues,
        "missing_sections": report.missing_sections,
        "keyword_gaps": report.keyword_gaps,
        "recommendations": report.recommendations,
    }
