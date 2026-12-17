"""
Document Exporter Module (Module 8 & Annotated Report PDF)
Exports built resumes to clean PDF (ReportLab) and DOCX (python-docx)
supporting multiple CV designs (modern-sidebar, executive-classic, minimalist-clean, creative-accent)
and optional embedded profile picture (base64 data URL).
"""
import base64
import io
from typing import Any
from PIL import Image as PILImage
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.units import inch
from reportlab.platypus import (
    SimpleDocTemplate,
    Paragraph,
    Spacer,
    HRFlowable,
    Image as RLImage,
    Table,
    TableStyle,
)
import docx
from docx.shared import Inches, Pt, RGBColor


TEMPLATE_PALETTES = {
    "modern-sidebar": {"primary": "#0F172A", "accent": "#10B981", "muted": "#475569"},
    "executive-classic": {"primary": "#1E293B", "accent": "#1D4ED8", "muted": "#475569"},
    "minimalist-clean": {"primary": "#111827", "accent": "#059669", "muted": "#6B7280"},
    "creative-accent": {"primary": "#0F172A", "accent": "#7C3AED", "muted": "#475569"},
    "oxford-executive": {"primary": "#0F172A", "accent": "#B45309", "muted": "#475569"},
    "silicon-tech": {"primary": "#0F172A", "accent": "#0891B2", "muted": "#475569"},
    "swiss-editorial": {"primary": "#18181B", "accent": "#BE123C", "muted": "#52525B"},
    "navy-diplomat": {"primary": "#1E3A8A", "accent": "#0284C7", "muted": "#475569"},
}


def _decode_photo_bytes(photo_data_url: str) -> bytes | None:
    """Safely decode a base64 data URL image into PNG bytes for PDF/DOCX embedding."""
    if not photo_data_url or "base64," not in photo_data_url:
        return None
    try:
        b64_part = photo_data_url.split("base64,", 1)[1]
        raw = base64.b64decode(b64_part)
        img = PILImage.open(io.BytesIO(raw)).convert("RGB")
        img.thumbnail((280, 280))
        out = io.BytesIO()
        img.save(out, format="PNG")
        return out.getvalue()
    except Exception:
        return None


def export_resume_pdf(structured_content: dict[str, Any], template_name: str = "modern-sidebar") -> bytes:
    """Render structured resume JSON into a styled PDF matching the chosen CV template."""
    palette = TEMPLATE_PALETTES.get(template_name, TEMPLATE_PALETTES["modern-sidebar"])
    primary_col = colors.HexColor(palette["primary"])
    accent_col = colors.HexColor(palette["accent"])
    muted_col = colors.HexColor(palette["muted"])

    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=LETTER, leftMargin=38, rightMargin=38, topMargin=34, bottomMargin=34)
    styles = getSampleStyleSheet()

    title_style = ParagraphStyle("TitleStyle", parent=styles["Heading1"], fontSize=19, leading=22, spaceAfter=2, textColor=primary_col)
    headline_style = ParagraphStyle("HeadlineStyle", parent=styles["Normal"], fontSize=10.5, textColor=accent_col, spaceAfter=4)
    contact_style = ParagraphStyle("ContactStyle", parent=styles["Normal"], fontSize=9, textColor=muted_col, spaceAfter=6)
    section_style = ParagraphStyle("SectionStyle", parent=styles["Heading2"], fontSize=11, spaceBefore=10, spaceAfter=4, textColor=accent_col)
    body_style = ParagraphStyle("BodyStyle", parent=styles["Normal"], fontSize=9.5, leading=13.5, spaceAfter=3, textColor=colors.HexColor("#1E293B"))

    name = structured_content.get("full_name", "Candidate Name") or "Candidate Name"
    headline = structured_content.get("headline", "")
    contact_parts = [
        structured_content.get("email", ""),
        structured_content.get("phone", ""),
        structured_content.get("location", ""),
        structured_content.get("linkedin", ""),
        structured_content.get("github", ""),
    ]
    contact_line = " | ".join(p for p in contact_parts if p)
    photo_bytes = _decode_photo_bytes(structured_content.get("photo_data_url", ""))

    story = []

    header_text_flow = [Paragraph(name, title_style)]
    if headline:
        header_text_flow.append(Paragraph(f"<b>{headline}</b>", headline_style))
    if contact_line:
        header_text_flow.append(Paragraph(contact_line, contact_style))

    if photo_bytes:
        rl_img = RLImage(io.BytesIO(photo_bytes), width=0.95 * inch, height=0.95 * inch)
        if template_name == "modern-sidebar":
            header_table = Table([[rl_img, header_text_flow]], colWidths=[1.1 * inch, 6.1 * inch])
        else:
            header_table = Table([[header_text_flow, rl_img]], colWidths=[6.1 * inch, 1.1 * inch])
        header_table.setStyle(TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ]))
        story.append(header_table)
    else:
        story.extend(header_text_flow)

    story.append(Spacer(1, 4))
    story.append(HRFlowable(width="100%", thickness=1.5, color=accent_col))
    story.append(Spacer(1, 6))

    if structured_content.get("summary"):
        story.append(Paragraph("PROFESSIONAL SUMMARY", section_style))
        story.append(Paragraph(structured_content["summary"], body_style))

    if structured_content.get("skills"):
        story.append(Paragraph("SKILLS", section_style))
        story.append(Paragraph(", ".join(structured_content["skills"]), body_style))

    if structured_content.get("certifications"):
        story.append(Paragraph("CERTIFICATIONS", section_style))
        for cert in structured_content["certifications"]:
            if isinstance(cert, dict):
                c_line = f"<b>{cert.get('name', '')}</b> — {cert.get('issuer', '')} ({cert.get('year', '')})"
            else:
                c_line = str(cert)
            story.append(Paragraph(f"• {c_line}", body_style))

    if structured_content.get("experience"):
        story.append(Paragraph("EXPERIENCE", section_style))
        for exp in structured_content["experience"]:
            header = f"<b>{exp.get('role', '')}</b> — {exp.get('company', '')} ({exp.get('duration', '')})"
            story.append(Paragraph(header, body_style))
            for b in exp.get("bullets", []):
                story.append(Paragraph(f"• {b}", body_style))

    if structured_content.get("projects"):
        story.append(Paragraph("PROJECTS", section_style))
        for proj in structured_content["projects"]:
            story.append(Paragraph(f"<b>{proj.get('name', '')}</b>: {proj.get('description', '')}", body_style))

    if structured_content.get("education"):
        story.append(Paragraph("EDUCATION", section_style))
        for edu in structured_content["education"]:
            gpa = f" • GPA/Grade: {edu['gpa']}" if edu.get("gpa") else ""
            story.append(Paragraph(
                f"<b>{edu.get('degree', '')}</b> — {edu.get('institution', '')} ({edu.get('year', '')}){gpa}",
                body_style,
            ))

    doc.build(story)
    return buffer.getvalue()


def export_resume_docx(structured_content: dict[str, Any], template_name: str = "modern-sidebar") -> bytes:
    """Render structured resume JSON into a clean DOCX file with optional photo."""
    document = docx.Document()
    photo_bytes = _decode_photo_bytes(structured_content.get("photo_data_url", ""))
    name = structured_content.get("full_name", "Candidate Name") or "Candidate Name"

    if photo_bytes:
        p_img = document.add_paragraph()
        p_img.add_run().add_picture(io.BytesIO(photo_bytes), width=Inches(1.0))

    h = document.add_heading(name, level=0)
    if template_name == "executive-classic" and h.runs:
        h.runs[0].font.color.rgb = RGBColor(0x1D, 0x4E, 0xD8)

    if structured_content.get("headline"):
        hp = document.add_paragraph()
        hr = hp.add_run(structured_content["headline"])
        hr.bold = True
        hr.font.size = Pt(11)

    contact_parts = [
        structured_content.get("email", ""),
        structured_content.get("phone", ""),
        structured_content.get("location", ""),
        structured_content.get("linkedin", ""),
        structured_content.get("github", ""),
    ]
    contact_line = " | ".join(p for p in contact_parts if p)
    if contact_line:
        document.add_paragraph(contact_line)

    if structured_content.get("summary"):
        document.add_heading("Professional Summary", level=1)
        document.add_paragraph(structured_content["summary"])

    if structured_content.get("skills"):
        document.add_heading("Skills", level=1)
        document.add_paragraph(", ".join(structured_content["skills"]))

    if structured_content.get("certifications"):
        document.add_heading("Certifications", level=1)
        for cert in structured_content["certifications"]:
            if isinstance(cert, dict):
                txt = f"{cert.get('name', '')} — {cert.get('issuer', '')} ({cert.get('year', '')})"
            else:
                txt = str(cert)
            document.add_paragraph(txt, style="List Bullet")

    if structured_content.get("experience"):
        document.add_heading("Experience", level=1)
        for exp in structured_content["experience"]:
            p = document.add_paragraph()
            run = p.add_run(f"{exp.get('role', '')} — {exp.get('company', '')} ({exp.get('duration', '')})")
            run.bold = True
            for b in exp.get("bullets", []):
                document.add_paragraph(b, style="List Bullet")

    if structured_content.get("projects"):
        document.add_heading("Projects", level=1)
        for proj in structured_content["projects"]:
            p = document.add_paragraph()
            r = p.add_run(proj.get("name", ""))
            r.bold = True
            p.add_run(f": {proj.get('description', '')}")

    if structured_content.get("education"):
        document.add_heading("Education", level=1)
        for edu in structured_content["education"]:
            gpa = f" (GPA/Grade: {edu['gpa']})" if edu.get("gpa") else ""
            document.add_paragraph(
                f"{edu.get('degree', '')} — {edu.get('institution', '')} ({edu.get('year', '')}){gpa}"
            )

    buffer = io.BytesIO()
    document.save(buffer)
    return buffer.getvalue()


def export_analysis_pdf(analysis_payload: dict[str, Any]) -> bytes:
    """Export an annotated CareerLens compatibility & ATS report as PDF."""
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=LETTER, leftMargin=44, rightMargin=44, topMargin=40, bottomMargin=40)
    styles = getSampleStyleSheet()
    title_style = ParagraphStyle("RepTitle", parent=styles["Heading1"], fontSize=17, textColor=colors.HexColor("#0F172A"))
    sec_style = ParagraphStyle("RepSec", parent=styles["Heading2"], fontSize=12, spaceBefore=10, textColor=colors.HexColor("#059669"))
    body_style = ParagraphStyle("RepBody", parent=styles["Normal"], fontSize=10, leading=14, spaceAfter=4)

    story = [
        Paragraph("CareerLens — Annotated Resume Analysis Report", title_style),
        Spacer(1, 6),
        Paragraph(f"<b>Job Target:</b> {analysis_payload.get('job_title', 'Target Role')}", body_style),
        Paragraph(f"<b>Overall Match Score:</b> {analysis_payload.get('overall_score', 0)}%", body_style),
        Paragraph(analysis_payload.get("explanation_summary", ""), body_style),
        Spacer(1, 6),
        Paragraph("Strengths", sec_style),
    ]
    for s in analysis_payload.get("strengths", []):
        story.append(Paragraph(f"• {s}", body_style))

    story.append(Paragraph("Weaknesses & Gaps", sec_style))
    for w in analysis_payload.get("weaknesses", []):
        story.append(Paragraph(f"• {w}", body_style))

    story.append(Paragraph("AI Sentence Improvement Suggestions", sec_style))
    for sug in analysis_payload.get("suggestions", []):
        story.append(Paragraph(f"<b>Original:</b> {sug.get('original_sentence', '')}", body_style))
        story.append(Paragraph(f"<b>Suggested:</b> {sug.get('improved_sentence', '')}", body_style))
        story.append(Spacer(1, 4))

    doc.build(story)
    return buffer.getvalue()
