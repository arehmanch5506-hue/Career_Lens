"""
Analysis & Matching Router (Modules 4, 5, 6, 7 unified pipeline + History + PDF Export)
"""
from fastapi import APIRouter, Depends, HTTPException, Response, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    AtsReport,
    ExtractedSkill,
    ImprovementSuggestion,
    JobDescription,
    JobRequirement,
    MatchResult,
    Resume,
    ResumeAnalysis,
    ResumeSection,
    SkillGap,
    User,
    UserProfile,
    UserSetting,
)
from app.schemas.schemas import MatchRequest, SuggestionActionRequest
from app.ai.semantic_matcher import compute_match_analysis
from app.ai.ats_scanner import run_ats_scan
from app.ai.skill_gap_analyzer import analyze_skill_gaps
from app.ai.rewriter import generate_bullet_improvements
from app.ai.exporter import export_analysis_pdf

router = APIRouter(tags=["Analysis & Matching"])


@router.post("/analysis/match", status_code=status.HTTP_201_CREATED)
def run_full_match_analysis(
    payload: MatchRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    resume = db.query(Resume).filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id).first()
    jd = db.query(JobDescription).filter(JobDescription.id == payload.job_id, JobDescription.user_id == current_user.id).first()
    if not resume or not jd:
        raise HTTPException(status_code=404, detail="Resume or Job Description not found")

    resume_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == resume.id).all()]
    sections = {s.section_name: s.content for s in db.query(ResumeSection).filter(ResumeSection.resume_id == resume.id).all()}
    jd_reqs = [
        {"requirement_text": r.requirement_text, "category": r.category, "skill_type": r.skill_type}
        for r in db.query(JobRequirement).filter(JobRequirement.job_id == jd.id).all()
    ]

    profile = db.query(UserProfile).filter(UserProfile.user_id == current_user.id).first()
    user_settings = db.query(UserSetting).filter(UserSetting.user_id == current_user.id).first()
    weights = payload.weights or (user_settings.scoring_weights if user_settings else None)

    meta = resume.parsed_metadata or {}
    exp_years = float(meta.get("experience_years", 0.0))
    education = meta.get("education", [])
    contact = meta.get("contact", {})
    formatting_info = meta.get("formatting_info", {})
    bullets = meta.get("bullets", [])

    # 1. Semantic Match
    match_data = compute_match_analysis(
        resume_text=resume.raw_text,
        resume_skills=resume_skills,
        resume_exp_years=exp_years,
        resume_education=education,
        jd_text=jd.raw_text,
        jd_requirements=jd_reqs,
        jd_exp_years=jd.experience_required_years,
        jd_education=jd.education_required,
        weights=weights,
    )

    # 2. ATS Scan
    jd_keywords = [r["requirement_text"] for r in jd_reqs]
    ats_data = run_ats_scan(
        raw_text=resume.raw_text,
        sections=sections,
        contact=contact,
        formatting_info=formatting_info,
        is_scanned=resume.is_scanned,
        ocr_used=resume.ocr_used,
        jd_keywords=jd_keywords,
    )

    # 3. Skill Gap Analysis
    profile_skills = profile.skills if profile and profile.skills else []
    gap_data = analyze_skill_gaps(
        resume_text=resume.raw_text,
        resume_skills=resume_skills,
        profile_skills=profile_skills,
        jd_requirements=jd_reqs,
    )

    # 4. AI Bullet Improvement Suggestions
    suggestions_data = generate_bullet_improvements(bullets=bullets, jd_keywords=jd_keywords, style="professional")

    # Persist to DB
    analysis = ResumeAnalysis(
        user_id=current_user.id,
        resume_id=resume.id,
        job_id=jd.id,
        overall_score=match_data["overall_score"],
        explanation_summary=match_data["explanation_summary"],
        scoring_weights=match_data["scoring_weights"],
        timeline_data=match_data["timeline_data"],
        sentiment_radar=match_data["sentiment_radar"],
    )
    db.add(analysis)
    db.flush()

    db.add(MatchResult(
        analysis_id=analysis.id,
        skill_score=match_data["skill_score"],
        experience_score=match_data["experience_score"],
        education_score=match_data["education_score"],
        semantic_score=match_data["semantic_score"],
        keyword_coverage=match_data["keyword_coverage"],
        strengths=match_data["strengths"],
        weaknesses=match_data["weaknesses"],
        score_breakdown=match_data["score_breakdown"],
    ))

    db.add(AtsReport(
        analysis_id=analysis.id,
        resume_id=resume.id,
        ats_score=ats_data["ats_score"],
        font_check_passed=ats_data["font_check_passed"],
        header_parsing_score=ats_data["header_parsing_score"],
        table_detection_passed=ats_data["table_detection_passed"],
        keyword_coverage_score=ats_data["keyword_coverage_score"],
        formatting_issues=ats_data["formatting_issues"],
        parsing_issues=ats_data["parsing_issues"],
        missing_sections=ats_data["missing_sections"],
        keyword_gaps=ats_data["keyword_gaps"],
        recommendations=ats_data["recommendations"],
    ))

    for g in gap_data["gaps"]:
        db.add(SkillGap(
            analysis_id=analysis.id,
            skill_name=g["skill_name"],
            status=g["status"],
            category=g["category"],
            priority=g["priority"],
            reason=g["reason"],
            learning_resources=g["learning_resources"],
            project_suggestion=g["project_suggestion"],
        ))

    for sug in suggestions_data:
        db.add(ImprovementSuggestion(
            analysis_id=analysis.id,
            original_sentence=sug["original_sentence"],
            improved_sentence=sug["improved_sentence"],
            style=sug["style"],
            reason=sug["reason"],
            relevant_requirement=sug["relevant_requirement"],
            expected_benefit=sug["expected_benefit"],
        ))

    db.commit()
    return _serialize_analysis(analysis.id, db)


@router.get("/analysis/history")
def list_analysis_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    analyses = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .all()
    )
    items = []
    for a in analyses:
        resume = db.query(Resume).filter(Resume.id == a.resume_id).first()
        jd = db.query(JobDescription).filter(JobDescription.id == a.job_id).first()
        ats = db.query(AtsReport).filter(AtsReport.analysis_id == a.id).first()
        items.append({
            "id": a.id,
            "resume_id": a.resume_id,
            "resume_title": resume.title if resume else "Resume",
            "job_id": a.job_id,
            "job_title": jd.title if jd else "Job",
            "company": jd.company if jd else "",
            "overall_score": a.overall_score,
            "ats_score": ats.ats_score if ats else 0.0,
            "created_at": a.created_at.isoformat() if a.created_at else None,
        })
    return items


@router.get("/analysis/{analysis_id}")
def get_analysis_detail(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.id == analysis_id, ResumeAnalysis.user_id == current_user.id)
        .first()
    )
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis report not found")
    return _serialize_analysis(analysis_id, db)


@router.get("/analysis/{analysis_id}/export-pdf")
def export_analysis_report_pdf(
    analysis_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.id == analysis_id, ResumeAnalysis.user_id == current_user.id)
        .first()
    )
    if not analysis:
        raise HTTPException(status_code=404, detail="Analysis report not found")

    data = _serialize_analysis(analysis_id, db)
    pdf_bytes = export_analysis_pdf({
        "job_title": data["job"]["title"],
        "overall_score": data["overall_score"],
        "explanation_summary": data["explanation_summary"],
        "strengths": data["match_result"]["strengths"],
        "weaknesses": data["match_result"]["weaknesses"],
        "suggestions": data["suggestions"],
    })
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="careerlens-report-{analysis_id}.pdf"'},
    )


@router.patch("/analysis/suggestions/{suggestion_id}")
def update_suggestion_status(
    suggestion_id: int,
    payload: SuggestionActionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    sug = db.query(ImprovementSuggestion).filter(ImprovementSuggestion.id == suggestion_id).first()
    if not sug:
        raise HTTPException(status_code=404, detail="Suggestion not found")
    analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.id == sug.analysis_id, ResumeAnalysis.user_id == current_user.id)
        .first()
    )
    if not analysis:
        raise HTTPException(status_code=403, detail="Not authorized to modify this suggestion")

    sug.status = payload.status
    if payload.edited_sentence:
        sug.improved_sentence = payload.edited_sentence.strip()
    db.commit()
    return {
        "id": sug.id,
        "status": sug.status,
        "improved_sentence": sug.improved_sentence,
    }


def _serialize_analysis(analysis_id: int, db: Session) -> dict:
    a = db.query(ResumeAnalysis).filter(ResumeAnalysis.id == analysis_id).first()
    resume = db.query(Resume).filter(Resume.id == a.resume_id).first()
    jd = db.query(JobDescription).filter(JobDescription.id == a.job_id).first()
    mr = db.query(MatchResult).filter(MatchResult.analysis_id == a.id).first()
    ats = db.query(AtsReport).filter(AtsReport.analysis_id == a.id).first()
    gaps = db.query(SkillGap).filter(SkillGap.analysis_id == a.id).all()
    sugs = db.query(ImprovementSuggestion).filter(ImprovementSuggestion.analysis_id == a.id).all()
    resume_skills = [s.skill_name for s in db.query(ExtractedSkill).filter(ExtractedSkill.resume_id == a.resume_id).all()]

    # Build heatmap
    heatmap = []
    for st_key, label in [
        ("strongly_matched", "Match"),
        ("partially_matched", "Partial Match"),
        ("not_verified", "Profile Only"),
        ("missing", "Missing"),
    ]:
        row = {"status": label, "status_key": st_key, "total": 0}
        for cat in ("technical", "soft", "certification"):
            c = sum(1 for g in gaps if g.status == st_key and g.category == cat)
            row[cat] = c
            row["total"] += c
        heatmap.append(row)

    meta = resume.parsed_metadata or {}
    return {
        "id": a.id,
        "overall_score": a.overall_score,
        "explanation_summary": a.explanation_summary,
        "scoring_weights": a.scoring_weights,
        "timeline_data": a.timeline_data,
        "sentiment_radar": a.sentiment_radar,
        "created_at": a.created_at.isoformat() if a.created_at else None,
        "resume": {
            "id": resume.id,
            "title": resume.title,
            "experience_years": meta.get("experience_years", 0),
            "education": meta.get("education", []),
            "top_skills": resume_skills[:6],
        },
        "job": {
            "id": jd.id,
            "title": jd.title,
            "company": jd.company,
            "industry": jd.industry,
        },
        "match_result": {
            "skill_score": mr.skill_score if mr else 0,
            "experience_score": mr.experience_score if mr else 0,
            "education_score": mr.education_score if mr else 0,
            "semantic_score": mr.semantic_score if mr else 0,
            "keyword_coverage": mr.keyword_coverage if mr else 0,
            "strengths": mr.strengths if mr else [],
            "weaknesses": mr.weaknesses if mr else [],
            "score_breakdown": mr.score_breakdown if mr else {},
        },
        "ats_report": {
            "id": ats.id if ats else None,
            "ats_score": ats.ats_score if ats else 0,
            "font_check_passed": ats.font_check_passed if ats else True,
            "header_parsing_score": ats.header_parsing_score if ats else 0,
            "table_detection_passed": ats.table_detection_passed if ats else True,
            "keyword_coverage_score": ats.keyword_coverage_score if ats else 0,
            "formatting_issues": ats.formatting_issues if ats else [],
            "parsing_issues": ats.parsing_issues if ats else [],
            "missing_sections": ats.missing_sections if ats else [],
            "keyword_gaps": ats.keyword_gaps if ats else [],
            "recommendations": ats.recommendations if ats else [],
        },
        "skill_gaps": [
            {
                "id": g.id,
                "skill_name": g.skill_name,
                "status": g.status,
                "category": g.category,
                "priority": g.priority,
                "reason": g.reason,
                "learning_resources": g.learning_resources,
                "project_suggestion": g.project_suggestion,
            }
            for g in gaps
        ],
        "heatmap": heatmap,
        "suggestions": [
            {
                "id": s.id,
                "original_sentence": s.original_sentence,
                "improved_sentence": s.improved_sentence,
                "style": s.style,
                "reason": s.reason,
                "relevant_requirement": s.relevant_requirement,
                "expected_benefit": s.expected_benefit,
                "status": s.status,
            }
            for s in sugs
        ],
    }
