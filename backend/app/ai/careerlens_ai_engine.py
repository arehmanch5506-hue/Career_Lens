
import math
import re
from collections import Counter
from pathlib import Path
from typing import Any

import docx
import pdfplumber
from pypdf import PdfReader

from app.ai.skills_catalog import (
    SKILL_ALIASES,
    SKILL_RESOURCES,
    SOFT_SKILLS,
    TECHNICAL_SKILLS,
)


# SECTION 1: RESUME PARSER & OCR FALLBACK
SECTION_HEADERS = {
    "contact": ["contact", "contact info", "contact information", "personal details"],
    "summary": ["summary", "professional summary", "profile", "objective", "about me", "career objective"],
    "experience": [
        "experience", "work experience", "employment", "professional experience",
        "work history", "internships", "experience & projects", "experience&projects",
    ],
    "education": ["education", "academic background", "qualifications", "degrees"],
    "skills": [
        "skills", "technical skills", "core competencies", "technologies", "tools",
        "skills & tech stack", "skills&techstack", "tech stack",
    ],
    "projects": ["projects", "key projects", "academic projects", "personal projects"],
    "certifications": ["certifications", "certificates", "licenses", "awards", "achievements"],
}


def extract_resume_data(file_path: str, file_type: str) -> dict[str, Any]:
    path = Path(file_path)
    if not path.exists():
        raise FileNotFoundError(f"Resume file not found: {file_path}")

    ft = file_type.lower()
    if ft == "pdf":
        extraction = _extract_pdf(path)
    elif ft == "docx":
        extraction = _extract_docx(path)
    elif ft in {"png", "jpg", "jpeg", "webp"}:
        extraction = _extract_image(path)
    else:
        raise ValueError(f"Unsupported file type: {file_type}")

    raw_text = extraction["raw_text"].strip()

    sections = _segment_sections(raw_text)
    contact = _extract_contact_info(raw_text)
    skills = _extract_skills(raw_text)
    experience_years = _estimate_experience_years(raw_text, sections.get("experience", ""))
    education_entries = _extract_education(sections.get("education", "") or raw_text)
    bullets = _extract_bullet_lines(raw_text)

    return {
        "raw_text": raw_text,
        "is_scanned": extraction["is_scanned"],
        "ocr_used": extraction["ocr_used"],
        "formatting_info": extraction["formatting_info"],
        "sections": sections,
        "contact": contact,
        "skills": skills,
        "experience_years": experience_years,
        "education": education_entries,
        "bullets": bullets,
    }


def _extract_pdf(path: Path) -> dict[str, Any]:
    """Extract text, tables, columns, and font names from a PDF file."""
    pages_text: list[str] = []
    has_tables = False
    has_multi_column = False
    fonts_used: set[str] = set()
    page_count = 0

    try:
        with pdfplumber.open(str(path)) as pdf:
            page_count = len(pdf.pages)
            for page in pdf.pages:
                text = page.extract_text() or ""
                pages_text.append(text)

                if page.extract_tables():
                    has_tables = True

                if hasattr(page, "chars") and page.chars:
                    for ch in page.chars[:300]:
                        if ch.get("fontname"):
                            fonts_used.add(str(ch["fontname"]))

                    words = page.extract_words() or []
                    if len(words) > 20 and page.width:
                        mid = page.width * 0.48
                        left_tops = {round(w["top"], -1) for w in words if w["x1"] < mid}
                        right_tops = {round(w["top"], -1) for w in words if w["x0"] > mid}
                        if len(left_tops & right_tops) >= 4:
                            has_multi_column = True
    except Exception:
        # Fallback reader if pdfplumber fails
        reader = PdfReader(str(path))
        page_count = len(reader.pages)
        for p in reader.pages:
            pages_text.append(p.extract_text() or "")

    raw_text = "\n".join(pages_text).strip()

    # If very little text was found, treat PDF as scanned image and try OCR
    is_scanned = len(raw_text) < 80
    ocr_used = False
    if is_scanned:
        ocr_text = _try_ocr_pdf(path)
        if ocr_text.strip():
            raw_text = ocr_text.strip()
            ocr_used = True

    return {
        "raw_text": raw_text,
        "is_scanned": is_scanned,
        "ocr_used": ocr_used,
        "formatting_info": {
            "page_count": page_count,
            "has_tables": has_tables,
            "has_multi_column": has_multi_column,
            "has_headers_footers": False,
            "fonts": sorted(fonts_used)[:10],
            "unusual_fonts": _check_unusual_fonts(fonts_used),
        },
    }


try:
    from rapidocr_onnxruntime import RapidOCR as _RapidOCRClass
except Exception:
    _RapidOCRClass = None

_RAPID_OCR_INSTANCE = None


def _get_rapid_ocr():
    global _RAPID_OCR_INSTANCE
    if _RAPID_OCR_INSTANCE is None and _RapidOCRClass is not None:
        _RAPID_OCR_INSTANCE = _RapidOCRClass()
    return _RAPID_OCR_INSTANCE


def _match_heading_key(text: str) -> str | None:
    clean = re.sub(r"[:\-_|]+$", "", text.strip()).strip().lower()
    if len(clean.split()) <= 4:
        for sec_key, aliases in SECTION_HEADERS.items():
            if clean in aliases:
                return sec_key
    return None


def _sort_ocr_boxes_reading_order(result: list, img_width: int) -> list[str]:
    """
    Order OCR text boxes in natural human reading order.
    Keeps top header/summary above the first section heading together,
    and assigns lower boxes to the nearest matching column section heading.
    """
    items = []
    for entry in result:
        if len(entry) < 2 or not str(entry[1]).strip():
            continue
        box = entry[0]
        xs = [pt[0] for pt in box]
        ys = [pt[1] for pt in box]
        text = str(entry[1]).strip()
        items.append({
            "text": text,
            "x_min": min(xs),
            "x_max": max(xs),
            "x_mid": (min(xs) + max(xs)) / 2.0,
            "y_min": min(ys),
            "y_mid": (min(ys) + max(ys)) / 2.0,
            "heading": _match_heading_key(text),
        })

    if not items:
        return []

    items.sort(key=lambda it: (it["y_mid"], it["x_min"]))
    headings = [it for it in items if it["heading"] is not None]

    # If no headings or single-column layout, return top-to-bottom order
    if len(headings) < 2:
        return [it["text"] for it in items]

    first_heading_y = min(h["y_min"] for h in headings) - 8

    # 1. Top Header / Summary (everything above the first section heading)
    header_items = [it for it in items if it["y_mid"] < first_heading_y]
    body_items = [it for it in items if it["y_mid"] >= first_heading_y and it["heading"] is None]

    # 2. Assign each body item to the best matching section heading above it
    #    (closest in Y, while respecting X-column alignment when two headings sit side-by-side)
    grouped: dict[int, list[dict]] = {idx: [] for idx in range(len(headings))}
    for it in body_items:
        candidates = [(idx, h) for idx, h in enumerate(headings) if h["y_min"] <= it["y_mid"] + 10]
        if not candidates:
            header_items.append(it)
            continue

        # Score each candidate heading: prefer headings aligned in the same column (x_min) and closest above (y_mid)
        best_idx = candidates[0][0]
        best_score = float("inf")
        for idx, h in candidates:
            dy = max(0.0, it["y_mid"] - h["y_mid"])
            # Penalize heavily if item starts far to the left/right of the heading's column
            dx = abs(it["x_min"] - h["x_min"])
            # If item starts well to the left of a right-column heading, it belongs to the left column
            col_penalty = dx * 1.4 if it["x_min"] < h["x_min"] - (img_width * 0.12) else dx * 0.5
            score = dy + col_penalty
            if score < best_score:
                best_score = score
                best_idx = idx

        grouped[best_idx].append(it)

    # 3. Rebuild clean sequential text: Header first, then each Heading + its own items
    ordered_lines = [it["text"] for it in header_items]
    for idx, h in enumerate(headings):
        ordered_lines.append(h["text"])
        sec_items = sorted(grouped[idx], key=lambda it: (round(it["y_mid"] / 12), it["x_min"]))
        ordered_lines.extend(it["text"] for it in sec_items)

    return ordered_lines


def _ocr_image_object(pil_image) -> str:
    """Run built-in RapidOCR first, then pytesseract fallback if available."""
    try:
        import numpy as np

        rgb = pil_image.convert("RGB")
        ocr = _get_rapid_ocr()
        result, _ = ocr(np.array(rgb))
        if result:
            lines = _sort_ocr_boxes_reading_order(result, rgb.width)
            return "\n".join(lines).strip()
    except Exception:
        pass

    try:
        import pytesseract
        return pytesseract.image_to_string(pil_image).strip()
    except Exception:
        return ""


def _try_ocr_pdf(path: Path) -> str:
    """Convert PDF pages to images and run OCR."""
    try:
        import pypdfium2 as pdfium

        doc = pdfium.PdfDocument(str(path))
        ocr_pages = []
        for i in range(min(len(doc), 5)):
            pil_image = doc[i].render(scale=2).to_pil()
            txt = _ocr_image_object(pil_image)
            if txt:
                ocr_pages.append(txt)
        return "\n".join(ocr_pages)
    except Exception:
        return ""


def _extract_image(path: Path) -> dict[str, Any]:
    """Extract text from a CV image (PNG/JPG/WEBP) using built-in RapidOCR."""
    ocr_text = ""
    ocr_used = False
    try:
        from PIL import Image

        img = Image.open(str(path)).convert("RGB")
        ocr_text = _ocr_image_object(img)
        if ocr_text:
            ocr_used = True
    except Exception:
        ocr_text = ""

    return {
        "raw_text": ocr_text,
        "is_scanned": True,
        "ocr_used": ocr_used,
        "formatting_info": {
            "page_count": 1,
            "has_tables": False,
            "has_multi_column": False,
            "has_headers_footers": False,
            "fonts": [],
            "unusual_fonts": [],
        },
    }


def _extract_docx(path: Path) -> dict[str, Any]:
    """Extract paragraphs, tables, headers/footers, and fonts from a DOCX file."""
    document = docx.Document(str(path))

    paragraphs = []
    for p in document.paragraphs:
        if p.text.strip():
            paragraphs.append(p.text.strip())

    has_tables = len(document.tables) > 0
    table_texts = []
    for table in document.tables:
        for row in table.rows:
            row_cells = [cell.text.strip() for cell in row.cells if cell.text.strip()]
            if row_cells:
                table_texts.append(" | ".join(row_cells))

    has_headers_footers = False
    for sec in document.sections:
        header_has_text = any(p.text.strip() for p in sec.header.paragraphs)
        footer_has_text = any(p.text.strip() for p in sec.footer.paragraphs)
        if header_has_text or footer_has_text:
            has_headers_footers = True

    fonts_used: set[str] = set()
    for p in document.paragraphs[:80]:
        for run in p.runs:
            if run.font and run.font.name:
                fonts_used.add(run.font.name)

    full_text = "\n".join(paragraphs + table_texts)
    return {
        "raw_text": full_text,
        "is_scanned": False,
        "ocr_used": False,
        "formatting_info": {
            "page_count": max(1, len(paragraphs) // 35),
            "has_tables": has_tables,
            "has_multi_column": False,
            "has_headers_footers": has_headers_footers,
            "fonts": sorted(fonts_used)[:10],
            "unusual_fonts": _check_unusual_fonts(fonts_used),
        },
    }


def _check_unusual_fonts(fonts: set[str]) -> list[str]:
    """Flag non-standard fonts that ATS parsers or recruiters may dislike."""
    standard_fonts = (
        "arial", "calibri", "cambria", "georgia", "helvetica", "inter",
        "lato", "montserrat", "open sans", "roboto", "times", "verdana", "garamond", "tahoma",
    )
    unusual = []
    for font in fonts:
        clean_name = font.lower().split("+")[-1]
        is_standard = any(std in clean_name for std in standard_fonts)
        if not is_standard:
            unusual.append(font)
    return unusual[:5]


def _segment_sections(raw_text: str) -> dict[str, str]:
    """Group resume lines under standard section headings."""
    sections: dict[str, list[str]] = {"header": []}
    current_section = "header"

    for line in raw_text.splitlines():
        stripped = line.strip()
        if not stripped:
            continue

        # Check if this line is a short heading like "EXPERIENCE" or "Skills:"
        clean_heading = re.sub(r"[:\-_|]+$", "", stripped).strip().lower()
        matched_section = None
        if len(clean_heading.split()) <= 4:
            for sec_key, aliases in SECTION_HEADERS.items():
                if clean_heading in aliases:
                    matched_section = sec_key
                    break

        if matched_section:
            current_section = matched_section
            if current_section not in sections:
                sections[current_section] = []
        else:
            sections[current_section].append(stripped)

    result = {}
    for key, lines in sections.items():
        if lines:
            result[key] = "\n".join(lines).strip()
    return result


def _extract_contact_info(raw_text: str) -> dict[str, str]:
    """Use Regular Expressions (Regex) to find email, phone, LinkedIn, and GitHub."""
    email_m = re.search(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}", raw_text)
    phone_m = re.search(r"\b0\d{10}\b|(\+?\d{1,3}[\s.-]?)?(\(?\d{3}\)?[\s.-]?)?\d{3}[\s.-]?\d{4}", raw_text)
    li_m = re.search(r"(https?://)?(www\.)?linkedin\.com/in/[a-zA-Z0-9_-]+", raw_text, re.I)
    gh_m = re.search(r"(https?://)?(www\.)?github\.com/[a-zA-Z0-9_-]+", raw_text, re.I)
    return {
        "email": email_m.group(0) if email_m else "",
        "phone": phone_m.group(0).strip() if phone_m else "",
        "linkedin": li_m.group(0) if li_m else "",
        "github": gh_m.group(0) if gh_m else "",
    }


def _word_in_text(word: str, lower_text: str) -> bool:
    """Check if a skill appears as a whole word (not inside another word)."""
    pattern = r"(?<![a-zA-Z0-9])" + re.escape(word.lower()) + r"(?![a-zA-Z0-9])"
    return bool(re.search(pattern, lower_text))


def _extract_skills(raw_text: str) -> list[dict[str, Any]]:
    """Find technical and soft skills in resume text using our skills catalog."""
    lower_text = raw_text.lower()
    found: dict[str, dict[str, Any]] = {}

    for alias, canonical in SKILL_ALIASES.items():
        if _word_in_text(alias, lower_text):
            found[canonical] = {"skill_name": canonical, "category": "technical", "confidence": 0.95}

    for skill in TECHNICAL_SKILLS:
        if skill not in found and _word_in_text(skill, lower_text):
            found[skill] = {"skill_name": skill, "category": "technical", "confidence": 0.92}

    for skill in SOFT_SKILLS:
        if skill not in found and _word_in_text(skill, lower_text):
            found[skill] = {"skill_name": skill, "category": "soft", "confidence": 0.88}

    return list(found.values())


def _estimate_experience_years(raw_text: str, experience_section: str) -> float:
    """Estimate years of experience from 'X years/months' text or date ranges like 2022 - 2025."""
    for target in (experience_section, raw_text):
        if not target:
            continue

        explicit = re.findall(r"(\d+(?:\.\d+)?)\+?\s*years?\s+of\s+(?:\w+\s+){0,3}?experience", target, re.I)
        if explicit:
            return max(float(x) for x in explicit)

        months = re.findall(r"(\d+)\s*months?\s+of\s+(?:\w+\s+){0,3}?experience", target, re.I)
        if months:
            return round(max(int(m) for m in months) / 12.0, 1)

        year_ranges = re.findall(r"(20\d{2}|19\d{2})\s*[-–—to]+\s*(20\d{2}|present|current)", target, re.I)
        if year_ranges:
            total = 0.0
            for start_str, end_str in year_ranges:
                start = int(start_str)
                end = 2026 if end_str.lower() in {"present", "current"} else int(end_str)
                diff = end - start
                if 0 <= diff <= 40:
                    total += max(0.5, float(diff))
            return round(min(total, 35.0), 1)

    return 0.0


def _extract_education(education_text: str) -> list[str]:
    """Return lines that mention degrees or universities."""
    degree_words = ("bachelor", "master", "phd", "b.sc", "m.sc", "bs ", "ms ", "b.tech", "mba", "diploma", "university", "college")
    results = []
    for line in education_text.splitlines():
        if any(w in line.lower() for w in degree_words):
            results.append(line.strip())
    return results[:6]


def _extract_bullet_lines(raw_text: str) -> list[str]:
    """Extract bullet point sentences from the resume."""
    bullets = []
    for line in raw_text.splitlines():
        s = line.strip()
        if s.startswith(("•", "-", "*", "▪")) and len(s) > 15:
            bullets.append(s.lstrip("•-*▪ ").strip())
    return bullets[:25]


# ==============================================================================
# SECTION 2: JOB DESCRIPTION (JD) ANALYZER
# ==============================================================================
INDUSTRY_KEYWORDS = {
    "AI & Data Science": ["machine learning", "ai", "data science", "nlp", "deep learning", "pytorch", "llm"],
    "Software Engineering": ["software", "backend", "frontend", "full-stack", "fastapi", "react", "api", "microservices"],
    "Cloud & DevOps": ["aws", "azure", "gcp", "docker", "kubernetes", "ci/cd", "devops", "terraform"],
    "Product & Project Management": ["agile", "scrum", "roadmap", "stakeholder", "project manager", "jira"],
    "Cybersecurity": ["security", "penetration", "siem", "soc", "owasp", "encryption"],
}


def analyze_job_description(title: str, raw_text: str, company: str = "") -> dict[str, Any]:
    """Parse a job description into mandatory/preferred skills, experience, and industry."""
    lines = [ln.strip() for ln in raw_text.splitlines() if ln.strip()]
    industry = _detect_industry(title + " " + raw_text)
    exp_years = _extract_required_years(raw_text)
    education = _extract_education_requirement(raw_text)

    # Split JD into Mandatory vs Preferred sections
    mandatory_text, preferred_text = _split_requirement_sections(lines)

    requirements: list[dict[str, str]] = []
    seen_skills: set[str] = set()

    def scan_for_skills(text_block: str, category: str):
        block_lower = text_block.lower()
        for alias, canonical in SKILL_ALIASES.items():
            if canonical not in seen_skills and _word_in_text(alias, block_lower):
                seen_skills.add(canonical)
                requirements.append({"requirement_text": canonical, "category": category, "skill_type": "technical"})

        for skill in TECHNICAL_SKILLS:
            if skill not in seen_skills and _word_in_text(skill, block_lower):
                seen_skills.add(skill)
                requirements.append({"requirement_text": skill, "category": category, "skill_type": "technical"})

        for skill in SOFT_SKILLS:
            if skill not in seen_skills and _word_in_text(skill, block_lower):
                seen_skills.add(skill)
                requirements.append({"requirement_text": skill, "category": category, "skill_type": "soft"})

    scan_for_skills(mandatory_text, "mandatory")
    scan_for_skills(preferred_text, "preferred")
    if not requirements:
        scan_for_skills(raw_text, "mandatory")

    # Also detect certifications mentioned in JD
    cert_matches = re.findall(r"(AWS Certified[^\n,;.]*|PMP|Scrum Master|CSM|Google Cloud[^\n,;.]*|Azure[^\n,;.]*Certified)", raw_text, re.I)
    for cert in set(c.strip() for c in cert_matches):
        requirements.append({"requirement_text": cert, "category": "preferred", "skill_type": "certification"})

    responsibilities = _extract_responsibilities(lines)

    return {
        "title": title.strip(),
        "company": company.strip(),
        "industry": industry,
        "experience_required_years": exp_years,
        "education_required": education,
        "requirements": requirements,
        "responsibilities": responsibilities[:10],
        "parsed_summary": {
            "total_requirements": len(requirements),
            "mandatory_count": sum(1 for r in requirements if r["category"] == "mandatory"),
            "preferred_count": sum(1 for r in requirements if r["category"] == "preferred"),
            "technical_count": sum(1 for r in requirements if r["skill_type"] == "technical"),
            "soft_count": sum(1 for r in requirements if r["skill_type"] == "soft"),
        },
    }


def _detect_industry(text: str) -> str:
    lower = text.lower()
    best_industry = "Technology"
    best_hits = 0
    for industry, keywords in INDUSTRY_KEYWORDS.items():
        hits = sum(1 for kw in keywords if kw in lower)
        if hits > best_hits:
            best_hits = hits
            best_industry = industry
    return best_industry


def _extract_required_years(text: str) -> float:
    matches = re.findall(r"(\d+)\+?\s*(?:to\s*\d+\s*)?years?\s+(?:of\s+)?(?:relevant\s+)?experience", text, re.I)
    if matches:
        return float(max(int(m) for m in matches))
    if any(w in text.lower() for w in ("intern", "internship", "entry-level", "entry level", "fresh graduate")):
        return 0.0
    return 1.0


def _extract_education_requirement(text: str) -> str:
    patterns = (
        r"(Ph\.?D\.?[^\n.;]*)",
        r"(Master'?s?\s+(?:degree|in)[^\n.;]*)",
        r"(Bachelor'?s?\s+(?:degree|in)[^\n.;]*)",
        r"(B\.?S\.?/B\.?Tech[^\n.;]*)",
    )
    for pat in patterns:
        m = re.search(pat, text, re.I)
        if m:
            return m.group(1).strip()[:140]
    return "Not specified"


def _split_requirement_sections(lines: list[str]) -> tuple[str, str]:
    mandatory, preferred = [], []
    mode = "mandatory"
    for line in lines:
        ll = line.lower()
        if any(k in ll for k in ("preferred", "nice to have", "bonus", "plus", "additional")):
            mode = "preferred"
        elif any(k in ll for k in ("required", "requirements", "must have", "qualifications")):
            mode = "mandatory"

        if mode == "preferred":
            preferred.append(line)
        else:
            mandatory.append(line)
    return "\n".join(mandatory), "\n".join(preferred)


def _extract_responsibilities(lines: list[str]) -> list[str]:
    resps = []
    in_section = False
    for line in lines:
        ll = line.lower()
        if "responsibilities" in ll or "what you will do" in ll or "duties" in ll:
            in_section = True
            continue
        if in_section and any(k in ll for k in ("requirements", "qualifications", "skills", "benefits")):
            in_section = False
        if in_section or line.startswith(("•", "-", "*")):
            cleaned = line.lstrip("•-* ").strip()
            if len(cleaned) > 18:
                resps.append(cleaned)
    return resps


# ==============================================================================
# SECTION 3: SEMANTIC MATCHER (TF-IDF + COSINE SIMILARITY + WEIGHTED SCORING)
# ==============================================================================
DEFAULT_WEIGHTS = {
    "skills": 0.35,
    "experience": 0.25,
    "education": 0.15,
    "semantic": 0.15,
    "keywords": 0.10,
}

DEGREE_RANK = {
    "phd": 4, "doctorate": 4,
    "master": 3, "m.sc": 3, "ms ": 3, "mba": 3,
    "bachelor": 2, "b.sc": 2, "bs ": 2, "b.tech": 2,
    "diploma": 1, "associate": 1,
}


def compute_match_analysis(
    resume_text: str,
    resume_skills: list[str],
    resume_exp_years: float,
    resume_education: list[str],
    jd_text: str,
    jd_requirements: list[dict[str, str]],
    jd_exp_years: float,
    jd_education: str,
    weights: dict[str, float] | None = None,
) -> dict[str, Any]:
    """Calculate an explainable compatibility score between Resume and Job Description."""
    # Step 1: Normalize weights so they always add up to 1.0
    w = weights or DEFAULT_WEIGHTS
    total_w = sum(w.values()) or 1.0
    w = {k: v / total_w for k, v in w.items()}

    # Step 2: Skill Match Score
    resume_skill_set = {s.lower() for s in resume_skills}
    req_skills = [r["requirement_text"] for r in jd_requirements if r.get("skill_type") in ("technical", "soft")]
    if req_skills:
        matched_reqs = [s for s in req_skills if s.lower() in resume_skill_set or s.lower() in resume_text.lower()]
        skill_score = round((len(matched_reqs) / len(req_skills)) * 100.0, 1)
    else:
        matched_reqs = []
        skill_score = 70.0

    # Step 3: Experience Match Score
    if jd_exp_years <= 0 or resume_exp_years >= jd_exp_years:
        experience_score = 100.0
    else:
        experience_score = round(max(20.0, (resume_exp_years / jd_exp_years) * 100.0), 1)

    # Step 4: Education, Semantic Similarity (TF-IDF), and Keyword Coverage
    education_score = _score_education(resume_education, resume_text, jd_education)
    semantic_score = _compute_tfidf_similarity(resume_text, jd_text)
    keyword_coverage, missing_keywords = _compute_keyword_coverage(resume_text, jd_requirements)

    # Step 5: Weighted Overall Score
    overall_score = round(
        skill_score * w.get("skills", 0.35)
        + experience_score * w.get("experience", 0.25)
        + education_score * w.get("education", 0.15)
        + semantic_score * w.get("semantic", 0.15)
        + keyword_coverage * w.get("keywords", 0.10),
        1,
    )

    return {
        "overall_score": overall_score,
        "skill_score": skill_score,
        "experience_score": experience_score,
        "education_score": education_score,
        "semantic_score": semantic_score,
        "keyword_coverage": keyword_coverage,
        "matched_skills": matched_reqs,
        "missing_keywords": missing_keywords,
        "strengths": _build_strengths(matched_reqs, resume_exp_years, jd_exp_years, semantic_score),
        "weaknesses": _build_weaknesses(missing_keywords, resume_exp_years, jd_exp_years, education_score),
        "explanation_summary": (
            f"Estimated compatibility is {overall_score}% based on weighted NLP evaluation "
            f"(Skills {skill_score}%, Experience {experience_score}%, Education {education_score}%, "
            f"Semantic Similarity {semantic_score}%, Keyword Coverage {keyword_coverage}%). "
            "Note: This is an AI-assisted readiness estimate, not an employer's proprietary ATS score."
        ),
        "scoring_weights": w,
        "score_breakdown": {
            "skills": {"score": skill_score, "weight": round(w.get("skills", 0.35), 2)},
            "experience": {"score": experience_score, "weight": round(w.get("experience", 0.25), 2)},
            "education": {"score": education_score, "weight": round(w.get("education", 0.15), 2)},
            "semantic": {"score": semantic_score, "weight": round(w.get("semantic", 0.15), 2)},
            "keywords": {"score": keyword_coverage, "weight": round(w.get("keywords", 0.10), 2)},
        },
        "sentiment_radar": _compute_sentiment_radar(resume_text),
        "timeline_data": _build_timeline_data(resume_exp_years, overall_score),
    }


def _compute_tfidf_similarity(text_a: str, text_b: str) -> float:
    """
    Compute TF-IDF + Cosine Similarity between Resume (text_a) and JD (text_b).
    Uses unigrams (1 word) and bigrams (2 words) and returns a 0-100 score.
    """
    if not text_a.strip() or not text_b.strip():
        return 0.0

    stop_words = {
        "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
        "have", "has", "had", "not", "but", "you", "your", "our", "in", "on", "at",
        "to", "of", "a", "an", "is", "as", "by", "or", "be",
    }

    def tokenize(text: str) -> list[str]:
        words = [w for w in re.findall(r"[a-z0-9+#.]+", text.lower()) if w not in stop_words and len(w) > 1]
        bigrams = [f"{words[i]} {words[i + 1]}" for i in range(len(words) - 1)]
        return words + bigrams

    doc_a = tokenize(text_a)
    doc_b = tokenize(text_b)
    vocab = set(doc_a) | set(doc_b)
    if not vocab:
        return 0.0

    # Term Frequency (TF) for each document
    counts_a, counts_b = Counter(doc_a), Counter(doc_b)
    len_a, len_b = len(doc_a) or 1, len(doc_b) or 1

    vec_a: dict[str, float] = {}
    vec_b: dict[str, float] = {}
    for term in vocab:
        # Inverse Document Frequency (IDF): log((1 + 2) / (1 + doc_freq)) + 1
        doc_freq = (1 if term in counts_a else 0) + (1 if term in counts_b else 0)
        idf = math.log(3.0 / (1.0 + doc_freq)) + 1.0
        vec_a[term] = (counts_a[term] / len_a) * idf
        vec_b[term] = (counts_b[term] / len_b) * idf

    # Cosine Similarity = (A . B) / (||A|| * ||B||)
    dot_product = sum(vec_a[t] * vec_b[t] for t in vocab)
    norm_a = math.sqrt(sum(v * v for v in vec_a.values()))
    norm_b = math.sqrt(sum(v * v for v in vec_b.values()))
    if norm_a == 0 or norm_b == 0:
        return 0.0

    similarity = dot_product / (norm_a * norm_b)
    return min(100.0, round(similarity * 165.0, 1))


def _score_education(resume_edu: list[str], resume_text: str, jd_education: str) -> float:
    if not jd_education or jd_education.lower() == "not specified":
        return 100.0 if resume_edu else 75.0

    combined = (" ".join(resume_edu) + " " + resume_text).lower()
    req_rank = 0
    for kw, rank in DEGREE_RANK.items():
        if kw in jd_education.lower():
            req_rank = max(req_rank, rank)

    cand_rank = 0
    for kw, rank in DEGREE_RANK.items():
        if kw in combined:
            cand_rank = max(cand_rank, rank)

    if req_rank == 0:
        return 85.0
    if cand_rank >= req_rank:
        return 100.0
    return round((cand_rank / req_rank) * 100.0, 1) if cand_rank > 0 else 40.0


def _compute_keyword_coverage(resume_text: str, jd_requirements: list[dict[str, str]]) -> tuple[float, list[str]]:
    if not jd_requirements:
        return 75.0, []
    lower = resume_text.lower()
    present = []
    missing = []
    for req in jd_requirements:
        kw = req["requirement_text"]
        if kw.lower() in lower:
            present.append(kw)
        else:
            missing.append(kw)
    coverage = round((len(present) / len(jd_requirements)) * 100.0, 1)
    return coverage, missing


def _build_strengths(matched_reqs: list[str], cand_exp: float, req_exp: float, semantic: float) -> list[str]:
    out = []
    if matched_reqs:
        out.append(f"Demonstrates {len(matched_reqs)} key required skills: {', '.join(matched_reqs[:6])}.")
    if cand_exp >= req_exp:
        out.append(f"Meets experience target ({cand_exp} yrs vs {req_exp} yrs required).")
    if semantic >= 60:
        out.append(f"Strong semantic alignment ({semantic}%) with job responsibilities.")
    return out or ["Resume contains foundational transferable background."]


def _build_weaknesses(missing_kws: list[str], cand_exp: float, req_exp: float, edu_score: float) -> list[str]:
    out = []
    if missing_kws:
        out.append(f"Missing {len(missing_kws)} job keywords/skills: {', '.join(missing_kws[:6])}.")
    if cand_exp < req_exp:
        out.append(f"Experience ({cand_exp} yrs) is below target ({req_exp} yrs).")
    if edu_score < 70:
        out.append("Education section does not clearly show the requested degree level.")
    return out


def _compute_sentiment_radar(resume_text: str) -> dict[str, float]:
    """Count action words to score Leadership, Technical, and Collaborative tone."""
    tl = resume_text.lower()
    buckets = {
        "Leadership": ["led", "managed", "mentored", "directed", "spearheaded", "architected", "owned", "coordinated"],
        "Technical": ["developed", "engineered", "built", "deployed", "implemented", "api", "algorithm", "model", "database"],
        "Collaborative": ["collaborated", "team", "cross-functional", "partnered", "agile", "scrum", "stakeholder", "supported"],
    }
    scores = {}
    for category, words in buckets.items():
        hits = sum(tl.count(w) for w in words)
        scores[category] = round(min(100.0, 35.0 + hits * 11.0), 1)
    return scores


def _build_timeline_data(exp_years: float, overall_score: float) -> list[dict[str, Any]]:
    years = max(1, min(6, int(round(exp_years)) or 3))
    base_year = 2026 - years
    timeline = []
    for i in range(years):
        timeline.append({
            "year": str(base_year + i),
            "readiness": round(min(98.0, max(40.0, overall_score - (years - 1 - i) * 7.5)), 1),
            "milestone": "Promotion / Growth" if i % 2 == 1 else "Role Progression",
            "has_gap": i == 1 and exp_years < 3,
        })
    return timeline


# ==============================================================================
# SECTION 4: ATS COMPATIBILITY SCANNER
# ==============================================================================
STANDARD_SECTIONS = ["summary", "experience", "education", "skills"]


def run_ats_scan(
    raw_text: str,
    sections: dict[str, str],
    contact: dict[str, str],
    formatting_info: dict[str, Any],
    is_scanned: bool,
    ocr_used: bool,
    jd_keywords: list[str] | None = None,
) -> dict[str, Any]:
    """Run deterministic checks for ATS readability (headings, contact, tables, fonts, keywords)."""
    formatting_issues, parsing_issues, recommendations = [], [], []

    # 1. Check missing standard sections
    missing_sections = [s.title() for s in STANDARD_SECTIONS if s not in sections]
    if missing_sections:
        recommendations.append(f"Add clear standard headings for missing sections: {', '.join(missing_sections)}.")

    # 2. Check contact info
    if not contact.get("email"):
        parsing_issues.append("No readable email address detected in the document body.")
        recommendations.append("Place your email address in plain text near the top of the resume.")
    if not contact.get("phone"):
        parsing_issues.append("No phone number detected.")

    # 3. Check scanned PDF
    if is_scanned:
        msg = "OCR extracted text." if ocr_used else "No selectable text found."
        parsing_issues.append(f"Document appears to be a scanned image PDF. {msg}")
        recommendations.append("Export your resume directly as a text-based PDF or DOCX.")

    # 4. Check layout & fonts
    has_tables = formatting_info.get("has_tables", False)
    has_multi_col = formatting_info.get("has_multi_column", False)
    has_headers_footers = formatting_info.get("has_headers_footers", False)
    unusual_fonts = formatting_info.get("unusual_fonts", [])

    if has_tables:
        formatting_issues.append("Tables detected — some legacy ATS parsers scramble table cell order.")
        recommendations.append("Replace layout tables with clean single-column bullet lists.")
    if has_multi_col:
        formatting_issues.append("Multi-column layout detected — columns can merge out of order.")
        recommendations.append("Use a single-column layout for maximum ATS reliability.")
    if has_headers_footers:
        formatting_issues.append("Document headers/footers detected — contact info inside headers is often skipped.")
    if unusual_fonts:
        formatting_issues.append(f"Non-standard fonts detected: {', '.join(unusual_fonts)}.")

    # 5. Check JD keywords
    keyword_gaps = []
    keyword_coverage_score = 80.0
    if jd_keywords:
        lower = raw_text.lower()
        matched = [kw for kw in jd_keywords if kw.lower() in lower]
        keyword_gaps = [kw for kw in jd_keywords if kw.lower() not in lower]
        keyword_coverage_score = round((len(matched) / max(1, len(jd_keywords))) * 100.0, 1)

    font_ok = len(unusual_fonts) == 0
    table_ok = not has_tables and not has_multi_col
    header_score = max(30.0, 100.0 - len(missing_sections) * 15.0 - (15.0 if not contact.get("email") else 0.0))

    ats_score = (
        (100.0 if font_ok else 65.0) * 0.20
        + header_score * 0.30
        + (100.0 if table_ok else 60.0) * 0.25
        + keyword_coverage_score * 0.25
        - (20.0 if is_scanned and not ocr_used else 0.0)
    )
    ats_score = max(0.0, min(100.0, round(ats_score, 1)))

    return {
        "ats_score": ats_score,
        "font_check_passed": font_ok,
        "header_parsing_score": round(header_score, 1),
        "table_detection_passed": table_ok,
        "keyword_coverage_score": keyword_coverage_score,
        "formatting_issues": formatting_issues,
        "parsing_issues": parsing_issues,
        "missing_sections": missing_sections,
        "keyword_gaps": keyword_gaps,
        "recommendations": recommendations or ["Document structure and formatting look clean for standard ATS parsers."],
        "disclaimer": "ATS checks evaluate common parsing best practices and do not guarantee acceptance by any specific employer ATS.",
    }


# ==============================================================================
# SECTION 5: INTELLIGENT SKILL GAP ANALYZER
# ==============================================================================
RELATED_CLUSTERS = {
    "PostgreSQL": {"SQL", "MySQL", "Database"},
    "MySQL": {"SQL", "PostgreSQL"},
    "SQL": {"PostgreSQL", "MySQL", "MongoDB"},
    "React": {"JavaScript", "TypeScript", "HTML", "CSS"},
    "TypeScript": {"JavaScript", "React"},
    "FastAPI": {"Python", "REST APIs", "Django", "Flask"},
    "Django": {"Python", "Flask", "FastAPI"},
    "PyTorch": {"Python", "Machine Learning", "Deep Learning"},
    "TensorFlow": {"Python", "Machine Learning", "Deep Learning"},
    "Natural Language Processing": {"Python", "Machine Learning", "Hugging Face Transformers"},
    "Kubernetes": {"Docker", "Cloud", "AWS"},
    "CI/CD": {"Git", "GitHub", "Docker"},
}


def analyze_skill_gaps(
    resume_text: str,
    resume_skills: list[str],
    profile_skills: list[str],
    jd_requirements: list[dict[str, str]],
) -> dict[str, Any]:
    """Compare JD skills against Resume & Profile to find matched, partial, profile-only, and missing skills."""
    resume_set = {s.lower() for s in resume_skills}
    profile_set = {s.lower() for s in profile_skills}
    lower_text = resume_text.lower()

    gaps = []
    counts = {"strongly_matched": 0, "partially_matched": 0, "missing": 0, "not_verified": 0}

    for req in jd_requirements:
        skill = req["requirement_text"]
        sl = skill.lower()
        cat = req.get("skill_type", "technical")
        prio = "high" if req.get("category") == "mandatory" else "medium"

        if sl in resume_set:
            status = "strongly_matched"
            reason = f"'{skill}' is explicitly listed in your resume."
        elif sl in lower_text:
            status = "partially_matched"
            reason = f"'{skill}' appears in context, but not in your skills section."
        elif sl in profile_set:
            status = "not_verified"
            reason = f"'{skill}' is in your user profile, but omitted from this resume."
        else:
            related = RELATED_CLUSTERS.get(skill, set())
            matched_rel = [r for r in related if r.lower() in resume_set]
            if matched_rel:
                status = "partially_matched"
                reason = f"Related skill found ({', '.join(matched_rel)}), but '{skill}' is not explicit."
            else:
                status = "missing"
                reason = f"'{skill}' is requested ({req.get('category', 'mandatory')}) and not found."

        counts[status] += 1
        res_info = SKILL_RESOURCES.get(skill, {
            "description": f"Core competency in {skill} relevant to this role.",
            "resources": [f"{skill} Official Documentation", f"Coursera / edX {skill} Fundamentals"],
            "project": f"Build a documented mini-project demonstrating {skill}.",
        })

        gaps.append({
            "skill_name": skill,
            "status": status,
            "category": cat,
            "priority": prio if status != "strongly_matched" else "low",
            "reason": reason,
            "description": res_info["description"],
            "learning_resources": res_info["resources"] if status != "strongly_matched" else [],
            "project_suggestion": res_info["project"] if status != "strongly_matched" else "",
        })

    # Build Heatmap table counts for the Dashboard
    heatmap = []
    status_labels = [
        ("strongly_matched", "Match"),
        ("partially_matched", "Partial Match"),
        ("not_verified", "Profile Only"),
        ("missing", "Missing"),
    ]
    for st_key, label in status_labels:
        row = {
            "status": label,
            "status_key": st_key,
            "total": sum(1 for g in gaps if g["status"] == st_key),
            "technical": sum(1 for g in gaps if g["status"] == st_key and g["category"] == "technical"),
            "soft": sum(1 for g in gaps if g["status"] == st_key and g["category"] == "soft"),
            "certification": sum(1 for g in gaps if g["status"] == st_key and g["category"] == "certification"),
        }
        heatmap.append(row)

    return {"summary_counts": counts, "gaps": gaps, "heatmap": heatmap}


# ==============================================================================
# SECTION 6: AI SENTENCE REWRITER & CV POLISHER (NEVER INVENTS METRICS)
# ==============================================================================
WEAK_STARTERS = (
    "worked on", "helped with", "assisted in", "responsible for",
    "managed a", "did ", "made ", "handled ", "participated in", "involved in",
)

ACTION_VERBS = {
    "worked on": ("Developed", "Engineered"),
    "helped with": ("Contributed to", "Collaborated on"),
    "assisted in": ("Supported", "Facilitated"),
    "responsible for": ("Owned", "Directed"),
    "managed a": ("Led a", "Coordinated a"),
    "did": ("Executed", "Delivered"),
    "made": ("Built", "Created"),
    "handled": ("Resolved", "Administered"),
    "participated in": ("Collaborated in", "Contributed to"),
    "involved in": ("Contributed to", "Executed"),
}


def generate_bullet_improvements(bullets: list[str], jd_keywords: list[str] | None = None, style: str = "professional") -> list[dict[str, Any]]:
    """Find weak resume bullets and suggest stronger rewrites."""
    suggestions = []
    jd_kws = jd_keywords or []

    for bullet in bullets[:8]:
        bl = bullet.lower().strip()
        is_weak = any(bl.startswith(w) for w in WEAK_STARTERS) or len(bullet.split()) < 7
        has_numbers = bool(re.search(r"\d+", bullet))
        if not is_weak and has_numbers and len(suggestions) >= 3:
            continue

        rewritten, reason, benefit = _rewrite_sentence(bullet, style, jd_kws, has_numbers)
        relevant_req = next((kw for kw in jd_kws if kw.lower() in bl), jd_kws[0] if jd_kws else "Role Alignment")

        suggestions.append({
            "original_sentence": bullet,
            "improved_sentence": rewritten,
            "style": style,
            "reason": reason,
            "relevant_requirement": relevant_req,
            "expected_benefit": benefit,
            "clarification_needed": "Add a real metric (e.g., team size, latency reduction) if available." if not has_numbers else "",
        })
    return suggestions[:6]


def rewrite_single_sentence(sentence: str, style: str = "professional", target_requirement: str = "") -> dict[str, Any]:
    """Rewrite one resume sentence in the chosen style without fabricating metrics."""
    has_numbers = bool(re.search(r"\d+", sentence))
    req_list = [target_requirement] if target_requirement else []
    rewritten, reason, benefit = _rewrite_sentence(sentence, style, req_list, has_numbers)

    return {
        "original_sentence": sentence,
        "improved_sentence": rewritten,
        "style": style,
        "reason": reason,
        "relevant_requirement": target_requirement or "General Clarity & Impact",
        "expected_benefit": benefit,
        "clarification_needed": "Consider adding a verified number or outcome without inventing facts." if not has_numbers else "",
    }


def polish_cv_details(
    headline: str = "",
    summary: str = "",
    skills: list[str] | None = None,
    experience: list[dict[str, Any]] | None = None,
    projects: list[dict[str, Any]] | None = None,
) -> dict[str, Any]:
    """Upgrade rough user CV notes into clean, professional CV text."""
    skills_list = [s.strip() for s in (skills or []) if s.strip()]
    top_skills = ", ".join(skills_list[:5])
    role_label = headline.strip() or "Dedicated Professional"
    raw_summary = summary.strip()

    # 1. Polish Summary
    if raw_summary:
        cleaned = re.sub(r"^(hi,?\s*|hello,?\s*)?(i am|i'm|my name is)\s+(a\s+|an\s+)?", "", raw_summary, flags=re.I).strip()
        cleaned = re.sub(r"\bgood at\b", "skilled in", cleaned, flags=re.I)
        cleaned = re.sub(r"\bmaking\b", "building", cleaned, flags=re.I)
        if cleaned:
            cleaned = cleaned[0].upper() + cleaned[1:]
        if cleaned and not cleaned.endswith("."):
            cleaned += "."

        if top_skills and not any(sk.lower() in cleaned.lower() for sk in skills_list[:3]):
            polished_summary = f"{role_label} — {cleaned} Core competencies include {top_skills}, with a strong commitment to clean engineering and collaborative delivery."
        else:
            polished_summary = f"{role_label} — {cleaned} Focused on delivering scalable, maintainable solutions across cross-functional teams."
    else:
        if top_skills:
            polished_summary = f"{role_label} with hands-on proficiency in {top_skills}. Focused on building reliable solutions."
        else:
            polished_summary = f"{role_label} focused on delivering high-quality outcomes and continuous learning."

    # 2. Polish Experience Bullets
    polished_experience = []
    for exp in (experience or []):
        new_bullets = []
        for b in exp.get("bullets", []):
            if b.strip():
                has_num = bool(re.search(r"\d+", b))
                rewritten, _, _ = _rewrite_sentence(b.strip(), "professional", skills_list[:3], has_num)
                new_bullets.append(rewritten)
        polished_experience.append({**exp, "bullets": new_bullets})

    # 3. Polish Projects
    polished_projects = []
    for proj in (projects or []):
        desc = (proj.get("description") or "").strip()
        if desc:
            has_num = bool(re.search(r"\d+", desc))
            rewritten, _, _ = _rewrite_sentence(desc, "technical", skills_list[:3], has_num)
            polished_projects.append({**proj, "description": rewritten})
        else:
            polished_projects.append(proj)

    return {
        "summary": polished_summary,
        "experience": polished_experience,
        "projects": polished_projects,
    }


def _rewrite_sentence(sentence: str, style: str, jd_kws: list[str], has_numbers: bool) -> tuple[str, str, str]:
    """Replace weak starters with strong action verbs according to the selected style."""
    clean = sentence.strip().rstrip(".")
    lower = clean.lower()
    body = clean
    v_prof, v_tech = "", ""

    for weak, (vp, vt) in ACTION_VERBS.items():
        if lower.startswith(weak):
            body = clean[len(weak):].strip()
            v_prof, v_tech = vp, vt
            break

    core = f"{v_prof} {body}".strip() if v_prof else clean
    tech_core = f"{v_tech} {body}".strip() if v_tech else clean

    if style == "concise":
        return f"{core}.", "Replaced passive phrasing with a direct action verb.", "Improves scannability."
    if style == "technical":
        return f"{tech_core}, focusing on modular architecture and reliable integration.", "Highlighted engineering execution without inventing tools.", "Strengthens technical alignment."
    if style == "achievement":
        if has_numbers:
            out = f"{core}, delivering measurable improvements in workflow efficiency."
        else:
            out = f"{core}, achieving [insert verified outcome/metric] for the team."
        return out, "Structured around action + outcome without fabricating metrics.", "Demonstrates impact clearly."

    return f"{core} in collaboration with cross-functional stakeholders to meet project milestones.", "Upgraded passive wording to active professional language.", "Increases clarity and leadership tone."


# ==============================================================================
# SECTION 7: CAREER RECOMMENDATIONS, ROADMAP GENERATOR & WHAT-IF SIMULATOR
# ==============================================================================
CURATED_CAREER_ROLES = [
    {"role_title": "AI / Machine Learning Engineer", "level": "Entry to Mid-Level", "source": "CareerLens Curated Role Benchmark", "required_skills": ["Python", "Machine Learning", "Scikit-learn", "PyTorch", "Natural Language Processing", "SQL", "Git"], "description": "Designs, trains, and deploys machine learning and NLP models."},
    {"role_title": "Backend Python / FastAPI Developer", "level": "Junior to Mid-Level", "source": "CareerLens Curated Role Benchmark", "required_skills": ["Python", "FastAPI", "PostgreSQL", "SQL", "REST APIs", "Docker", "Git", "Unit Testing"], "description": "Builds scalable REST APIs and backend business logic."},
    {"role_title": "Full-Stack Web Developer (React + Python)", "level": "Junior to Mid-Level", "source": "CareerLens Curated Role Benchmark", "required_skills": ["React", "TypeScript", "Tailwind CSS", "Python", "FastAPI", "PostgreSQL", "Git"], "description": "Develops end-to-end web applications with React and REST APIs."},
    {"role_title": "Data Analyst / BI Specialist", "level": "Internship / Entry-Level", "source": "CareerLens Curated Role Benchmark", "required_skills": ["Python", "SQL", "Pandas", "Data Analysis", "Excel", "Power BI", "Communication"], "description": "Transforms datasets into dashboards and actionable insights."},
    {"role_title": "Software Engineering Intern", "level": "University Internship", "source": "CareerLens Curated Role Benchmark", "required_skills": ["Python", "JavaScript", "Git", "SQL", "Problem Solving", "Teamwork"], "description": "Collaborates with engineering teams on features and testing."},
    {"role_title": "Technical Project Manager", "level": "Mid to Senior", "source": "CareerLens Curated Role Benchmark", "required_skills": ["Project Management", "Agile", "Scrum", "Leadership", "Stakeholder Management", "Jira", "Communication"], "description": "Leads cross-functional technical teams and sprint delivery."},
]

ROADMAP_TEMPLATES = {
    "AI Engineer": [
        {"stage": "1. Python & Data Foundations", "skills": ["Python", "NumPy", "Pandas", "Git"], "project": "Build a clean EDA & data-cleaning pipeline.", "resources": ["Python Official Docs", "Kaggle Pandas"], "milestone": "Complete 2 data notebooks on GitHub."},
        {"stage": "2. Mathematics & Classical ML", "skills": ["Statistics", "Scikit-learn", "Machine Learning"], "project": "Train a classification model with precision/recall evaluation.", "resources": ["Scikit-learn User Guide", "Andrew Ng ML"], "milestone": "Achieve >0.85 F1 score on a benchmark dataset."},
        {"stage": "3. Deep Learning & NLP", "skills": ["PyTorch", "Deep Learning", "Natural Language Processing", "Hugging Face Transformers"], "project": "Build an NLP resume-to-job matcher.", "resources": ["Hugging Face NLP Course", "PyTorch Blitz"], "milestone": "Deploy an NLP endpoint using FastAPI."},
        {"stage": "4. Production AI & Portfolio", "skills": ["FastAPI", "Docker", "PostgreSQL", "Unit Testing"], "project": "Package AI system with React dashboard and tests.", "resources": ["FastAPI Docs", "Full Stack Deep Learning"], "milestone": "Publish complete portfolio with README."},
    ],
    "Full-Stack Developer": [
        {"stage": "1. Web Fundamentals & TypeScript", "skills": ["HTML", "CSS", "JavaScript", "TypeScript", "Git"], "project": "Build a responsive TypeScript portfolio.", "resources": ["MDN Web Docs", "TypeScript Handbook"], "milestone": "Deploy static portfolio and master Git."},
        {"stage": "2. Modern Frontend with React", "skills": ["React", "Tailwind CSS"], "project": "Create an interactive dashboard with charts.", "resources": ["react.dev", "Tailwind CSS Docs"], "milestone": "Build reusable component library."},
        {"stage": "3. Backend APIs & Databases", "skills": ["Python", "FastAPI", "PostgreSQL", "SQL", "REST APIs"], "project": "Implement a JWT-authenticated REST API.", "resources": ["FastAPI Tutorial", "SQLBolt"], "milestone": "Write pytest integration tests."},
        {"stage": "4. Deployment & DevOps", "skills": ["Docker", "CI/CD", "AWS"], "project": "Containerize frontend + backend with Docker.", "resources": ["Docker Guide", "GitHub Actions Docs"], "milestone": "Automate test runs on every push."},
    ],
}


def recommend_roles(user_skills: list[str], career_interests: list[str] | None = None) -> list[dict[str, Any]]:
    """Match user skills against curated career roles and sort by readiness."""
    skill_set = {s.lower() for s in user_skills}
    interests = {i.lower() for i in (career_interests or [])}
    recs = []

    for role in CURATED_CAREER_ROLES:
        req = role["required_skills"]
        matched = [s for s in req if s.lower() in skill_set]
        missing = [s for s in req if s.lower() not in skill_set]
        readiness = round((len(matched) / max(1, len(req))) * 100.0, 1)
        boost = 5.0 if any(i in role["role_title"].lower() for i in interests) else 0.0

        recs.append({
            **role,
            "readiness_score": min(100.0, round(readiness + boost, 1)),
            "matched_skills": matched,
            "missing_skills": missing,
            "note": "Role benchmark based on your verified profile (not a live job posting).",
        })

    recs.sort(key=lambda r: r["readiness_score"], reverse=True)
    return recs


def generate_career_roadmap(target_role: str, current_skills: list[str]) -> dict[str, Any]:
    """Generate a personalized stage-by-stage roadmap based on user's current skills."""
    current_set = {s.lower() for s in current_skills}
    is_ai = any(k in target_role.lower() for k in ("ai", "ml", "machine learning", "data", "nlp"))
    template = ROADMAP_TEMPLATES["AI Engineer"] if is_ai else ROADMAP_TEMPLATES["Full-Stack Developer"]

    stages = []
    for idx, st in enumerate(template):
        have = [s for s in st["skills"] if s.lower() in current_set]
        to_learn = [s for s in st["skills"] if s.lower() not in current_set]
        pct = round((len(have) / max(1, len(st["skills"]))) * 100.0, 1)

        stages.append({
            "stage_index": idx,
            "stage_title": st["stage"],
            "recommended_skills": st["skills"],
            "already_possessed": have,
            "skills_to_learn": to_learn,
            "practical_project": st["project"],
            "learning_resources": st["resources"],
            "milestone": st["milestone"],
            "initial_completion_pct": pct,
        })
    return {"target_role": target_role, "stages": stages}


def simulate_what_if(
    resume_text: str, resume_skills: list[str], resume_exp_years: float, resume_education: list[str],
    jd_text: str, jd_requirements: list[dict[str, str]], jd_exp_years: float, jd_education: str,
    added_skills: list[str], added_project_text: str = "", added_exp_years: float = 0.0,
) -> dict[str, Any]:
    """Temporarily add hypothetical skills/projects and recalculate match score."""
    baseline = compute_match_analysis(
        resume_text, resume_skills, resume_exp_years, resume_education,
        jd_text, jd_requirements, jd_exp_years, jd_education,
    )

    sim_text = resume_text + "\n" + " ".join(added_skills) + "\n" + added_project_text
    sim_skills = list(dict.fromkeys(resume_skills + added_skills))
    sim_exp = resume_exp_years + max(0.0, added_exp_years)

    simulated = compute_match_analysis(
        sim_text, sim_skills, sim_exp, resume_education,
        jd_text, jd_requirements, jd_exp_years, jd_education,
    )

    newly_matched = [s for s in simulated["matched_skills"] if s not in baseline["matched_skills"]]

    return {
        "is_simulation": True,
        "simulation_notice": "SIMULATED RESULT: Hypothetical additions are for planning only and are not saved as real qualifications.",
        "added_skills": added_skills,
        "added_project_text": added_project_text,
        "previous_score": baseline["overall_score"],
        "simulated_score": simulated["overall_score"],
        "score_delta": round(simulated["overall_score"] - baseline["overall_score"], 1),
        "previous_breakdown": baseline["score_breakdown"],
        "simulated_breakdown": simulated["score_breakdown"],
        "newly_matched_requirements": newly_matched,
    }
