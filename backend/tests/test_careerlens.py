"""
CareerLens Automated Test Suite (Pytest)
Covers Auth, Upload Validation, PDF/DOCX Extraction, JD Analysis, Semantic Matching
(with Precision/Recall evaluation), ATS Scanning, Skill Gap, Rewriter, Export, and User Isolation.
"""
import io
import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from reportlab.pdfgen import canvas
import docx

# Ensure backend/ is on sys.path and use an isolated test DB
BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))
os.environ["DATABASE_URL"] = f"sqlite:///{BACKEND_DIR / 'test_careerlens.db'}"

from app.main import app  # noqa: E402
from app.core.database import Base, engine  # noqa: E402
from app.ai.semantic_matcher import compute_match_analysis  # noqa: E402
from app.ai.jd_analyzer import analyze_job_description  # noqa: E402
from app.ai.rewriter import rewrite_single_sentence  # noqa: E402


@pytest.fixture(scope="module", autouse=True)
def setup_test_db():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)
    engine.dispose()
    db_file = BACKEND_DIR / "test_careerlens.db"
    if db_file.exists():
        db_file.unlink()


client = TestClient(app)


def _make_sample_pdf_bytes() -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.drawString(50, 760, "Artificial Intelligence")
    c.drawString(50, 740, "a_rehman@example.com | +1 555-234-5678")
    c.drawString(50, 710, "SUMMARY")
    c.drawString(50, 695, "Computer Science graduate skilled in Python, FastAPI, Machine Learning, SQL, and Git.")
    c.drawString(50, 665, "EXPERIENCE")
    c.drawString(50, 650, "AI Intern - TechLab (2024 - 2026)")
    c.drawString(50, 635, "- Worked on a Flutter application and REST API integration.")
    c.drawString(50, 620, "- Managed a team of 3 students for ML classification project using Scikit-learn.")
    c.drawString(50, 590, "EDUCATION")
    c.drawString(50, 575, "Bachelor of Science in Computer Science - State University (2025)")
    c.drawString(50, 545, "SKILLS")
    c.drawString(50, 530, "Python, FastAPI, Scikit-learn, SQL, Git, React, Teamwork")
    c.save()
    return buf.getvalue()


def _make_sample_docx_bytes() -> bytes:
    doc = docx.Document()
    doc.add_heading("ME", level=0)
    doc.add_paragraph("me@example.com | 555-987-6543")
    doc.add_heading("Summary", level=1)
    doc.add_paragraph("Full-stack developer experienced in React, TypeScript, Python, and PostgreSQL.")
    doc.add_heading("Experience", level=1)
    doc.add_paragraph("Software Engineer - CloudApp (2022 - 2025)")
    doc.add_paragraph("- Built responsive dashboards with React and Tailwind CSS.", style="List Bullet")
    doc.add_heading("Education", level=1)
    doc.add_paragraph("Bachelor of Science in Software Engineering (2022)")
    doc.add_heading("Skills", level=1)
    doc.add_paragraph("React, TypeScript, Python, PostgreSQL, Docker")
    buf = io.BytesIO()
    doc.save(buf)
    return buf.getvalue()


def test_auth_and_user_isolation():
    # Register User A
    r1 = client.post("/api/auth/register", json={
        "email": "usera@test.com",
        "full_name": "User A",
        "password": "password123",
    })
    assert r1.status_code == 201
    token_a = r1.json()["access_token"]

    # Register User B
    r2 = client.post("/api/auth/register", json={
        "email": "userb@test.com",
        "full_name": "User B",
        "password": "password123",
    })
    assert r2.status_code == 201
    token_b = r2.json()["access_token"]

    # Unauthorized request blocked
    assert client.get("/api/resumes").status_code == 401

    # Upload PDF for User A
    pdf_bytes = _make_sample_pdf_bytes()
    up = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token_a}"},
        files={"file": ("alex_resume.pdf", pdf_bytes, "application/pdf")},
        data={"title": "Alex AI Resume"},
    )
    assert up.status_code == 201
    resume_id = up.json()["id"]
    assert any(s["skill_name"] == "Python" for s in up.json()["skills"])

    # User B cannot access User A's resume
    iso = client.get(f"/api/resumes/{resume_id}", headers={"Authorization": f"Bearer {token_b}"})
    assert iso.status_code == 404


def test_upload_validation():
    login = client.post("/api/auth/login", json={"email": "usera@test.com", "password": "password123"})
    token = login.json()["access_token"]

    # Reject unsupported extension
    bad_ext = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert bad_ext.status_code == 400

    # Reject spoofed PDF signature
    bad_sig = client.post(
        "/api/resumes/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("fake.pdf", b"NOT_A_PDF", "application/pdf")},
    )
    assert bad_sig.status_code == 400


def test_docx_jd_match_ats_skill_gap_and_export():
    login = client.post("/api/auth/login", json={"email": "usera@test.com", "password": "password123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # Upload DOCX
    docx_bytes = _make_sample_docx_bytes()
    up_docx = client.post(
        "/api/resumes/upload",
        headers=headers,
        files={"file": ("jordan.docx", docx_bytes, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")},
        data={"title": "Jordan Fullstack"},
    )
    assert up_docx.status_code == 201
    resume_id = up_docx.json()["id"]

    # Analyze JD
    jd_res = client.post(
        "/api/jobs/analyze",
        headers=headers,
        json={
            "title": "Full-Stack Developer",
            "company": "CloudWave",
            "raw_text": (
                "Required: Bachelor's degree in Computer Science, 2+ years of experience with "
                "React, TypeScript, Python, PostgreSQL, and Docker. Preferred: AWS and CI/CD."
            ),
        },
    )
    assert jd_res.status_code == 201
    job_id = jd_res.json()["id"]

    # Run full match
    match_res = client.post("/api/analysis/match", headers=headers, json={"resume_id": resume_id, "job_id": job_id})
    assert match_res.status_code == 201
    data = match_res.json()
    assert data["overall_score"] > 60
    assert data["ats_report"]["ats_score"] > 50

    # Export PDF & DOCX via builder
    build_res = client.post(
        "/api/builder/create",
        headers=headers,
        json={
            "title": "Built Test Resume",
            "template_name": "modern-clean",
            "structured_content": {
                "full_name": "Jordan Lee",
                "email": "jordan@example.com",
                "summary": "Full-stack engineer.",
                "skills": ["React", "Python"],
                "experience": [],
                "education": [],
            },
        },
    )
    assert build_res.status_code == 201
    built_id = build_res.json()["id"]

    pdf_exp = client.get(f"/api/builder/{built_id}/export?format=pdf", headers=headers)
    assert pdf_exp.status_code == 200 and pdf_exp.content.startswith(b"%PDF")

    docx_exp = client.get(f"/api/builder/{built_id}/export?format=docx", headers=headers)
    assert docx_exp.status_code == 200 and docx_exp.content.startswith(b"PK")


def test_image_cv_upload():
    from PIL import Image

    login = client.post("/api/auth/login", json={"email": "usera@test.com", "password": "password123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    buf = io.BytesIO()
    Image.new("RGB", (200, 100), color="white").save(buf, format="PNG")
    up_img = client.post(
        "/api/resumes/upload",
        headers=headers,
        files={"file": ("cv_photo.png", buf.getvalue(), "image/png")},
        data={"title": "Image CV"},
    )
    assert up_img.status_code == 201
    assert up_img.json()["file_type"] == "png"
    assert up_img.json()["is_scanned"] is True


def test_rewriter_never_invents_metrics():
    res = rewrite_single_sentence("Worked on a Flutter application.", style="achievement")
    assert "Worked on" not in res["improved_sentence"]
    assert "clarification_needed" in res and len(res["clarification_needed"]) > 0


def test_matching_evaluation_precision_recall():
    """
    Evaluate the semantic matching system on a labeled dataset of (resume, JD, expected_relevant)
    and verify precision, recall, and ranking quality.
    """
    jd = analyze_job_description(
        "AI Engineer",
        "Required: Python, Machine Learning, Scikit-learn, SQL, FastAPI, Docker. Bachelor's degree in CS.",
    )

    dataset = [
        {
            "label": 1,
            "text": "Python Machine Learning Scikit-learn SQL FastAPI Docker Bachelor of Science in Computer Science",
            "skills": ["Python", "Machine Learning", "Scikit-learn", "SQL", "FastAPI", "Docker"],
            "exp": 2.0,
        },
        {
            "label": 1,
            "text": "Data Scientist skilled in Python, Machine Learning, Scikit-learn, and SQL. BS Computer Science.",
            "skills": ["Python", "Machine Learning", "Scikit-learn", "SQL"],
            "exp": 2.0,
        },
        {
            "label": 0,
            "text": "Graphic Designer skilled in Photoshop, Illustrator, Typography, and Branding.",
            "skills": ["Figma"],
            "exp": 1.0,
        },
        {
            "label": 0,
            "text": "Retail Store Cashier with customer service and inventory stocking experience.",
            "skills": ["Communication"],
            "exp": 1.0,
        },
    ]

    scores = []
    for item in dataset:
        m = compute_match_analysis(
            resume_text=item["text"],
            resume_skills=item["skills"],
            resume_exp_years=item["exp"],
            resume_education=["Bachelor of Science"],
            jd_text="Python Machine Learning Scikit-learn SQL FastAPI Docker",
            jd_requirements=jd["requirements"],
            jd_exp_years=1.0,
            jd_education="Bachelor's degree",
        )
        scores.append((m["overall_score"], item["label"]))

    # Threshold at 60% for relevant vs non-relevant
    tp = sum(1 for sc, lbl in scores if sc >= 60 and lbl == 1)
    fp = sum(1 for sc, lbl in scores if sc >= 60 and lbl == 0)
    fn = sum(1 for sc, lbl in scores if sc < 60 and lbl == 1)

    precision = tp / max(1, tp + fp)
    recall = tp / max(1, tp + fn)
    assert precision == 1.0
    assert recall == 1.0


def test_cv_builder_polish_and_template_export():
    login = client.post("/api/auth/login", json={"email": "usera@test.com", "password": "password123"})
    token = login.json()["access_token"]
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Test AI Polish on rough user details
    polish_res = client.post(
        "/api/builder/polish",
        headers=headers,
        json={
            "headline": "AI Engineer",
            "summary": "i am a cs student good at python and react",
            "skills": ["Python", "React", "FastAPI"],
            "experience": [{"role": "Intern", "company": "TechLab", "duration": "2025", "bullets": ["worked on flutter app"]}],
            "projects": [{"name": "CareerLens", "description": "made a resume analyzer"}],
        },
    )
    assert polish_res.status_code == 200
    polished = polish_res.json()
    assert "i am" not in polished["summary"].lower()
    assert "Worked on" not in polished["experience"][0]["bullets"][0]

    # 2. Save CV with template & export PDF/DOCX
    create_res = client.post(
        "/api/builder/create",
        headers=headers,
        json={
            "title": "Modern Sidebar CV",
            "template_name": "creative-accent",
            "structured_content": {
                "full_name": "Alex Morgan",
                "headline": "AI Engineer",
                "email": "alex@example.com",
                "phone": "555-1234",
                "summary": polished["summary"],
                "skills": ["Python", "React"],
                "certifications": [{"name": "AWS Cloud Practitioner", "issuer": "AWS", "year": "2025"}],
                "experience": polished["experience"],
                "projects": polished["projects"],
                "education": [{"degree": "BS Computer Science", "institution": "State University", "year": "2025"}],
            },
        },
    )
    assert create_res.status_code == 201
    cv_id = create_res.json()["id"]
    pdf_exp = client.get(f"/api/builder/{cv_id}/export?format=pdf", headers=headers)
    assert pdf_exp.status_code == 200 and pdf_exp.content.startswith(b"%PDF")
