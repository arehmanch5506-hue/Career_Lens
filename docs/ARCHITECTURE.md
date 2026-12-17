# CareerLens Architecture & AI Methodology

## 1. Separation of Concerns (Logic vs UI)
- **Frontend UI (`frontend/src/pages/`, `frontend/src/components/`)**: Renders charts, gauges, heatmaps, and forms. Contains zero business or AI logic.
- **Frontend API Layer (`frontend/src/api/client.ts`)**: Handles HTTP requests, JWT headers, and file downloads.
- **Backend HTTP Layer (`backend/app/routers/`)**: Validates requests with Pydantic, enforces JWT user isolation, and persists results via SQLAlchemy.
- **AI & NLP Logic Layer (`backend/app/ai/`)**: Pure Python functions that can be tested independently of FastAPI or React.

## 2. Explainable Scoring Methodology
The Overall Estimated Job-Match Score is a configurable weighted sum:

`Overall = 0.35 * Skill + 0.25 * Experience + 0.15 * Education + 0.15 * Semantic + 0.10 * KeywordCoverage`

- **Skill Score**: Percentage of JD technical/soft requirements matched in the candidate's resume (using canonical alias normalization).
- **Experience Score**: Ratio of candidate's parsed years of experience to JD target years (capped at 100%).
- **Education Score**: Degree hierarchy comparison (Diploma=1, Bachelor=2, Master=3, PhD=4).
- **Semantic Score**: `scikit-learn` `TfidfVectorizer(ngram_range=(1, 2))` + Cosine Similarity between full resume text and JD text.
- **Keyword Coverage**: Percentage of extracted JD requirement terms present in the resume.

> **Disclaimer**: CareerLens scores are AI-assisted readiness estimates, **not** an employer's proprietary ATS score, and ATS checks do not guarantee acceptance.

## 3. Model Limitations & Known Failure Cases
1. **Scanned PDFs without Tesseract**: If a PDF is a pure image scan and Tesseract OCR is not installed on the host OS, text extraction will be minimal and flagged as `is_scanned=true`.
2. **TF-IDF vs Deep Embeddings**: The default offline semantic matcher uses TF-IDF n-grams rather than a large transformer model so it runs fast on CPU without 2GB+ model downloads. Synonyms outside `SKILL_ALIASES` may score lower.
3. **Rule-Based Rewriter**: Without an external `OPENAI_API_KEY` or `GEMINI_API_KEY`, bullet rewrites use deterministic action-verb templates and intentionally avoid fabricating metrics.
