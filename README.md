# CareerLens – AI-Powered Career Intelligence Platform

> **"Understand your potential. Improve your profile. Find your direction."**

CareerLens is a full-stack AI-powered career intelligence platform built with a **clean separation between UI (`frontend/`) and AI/Backend Logic (`backend/app/ai/`, `backend/app/routers/`)**.

---

## Project Structure

```text
AI_LABPROJ/
├── backend/
│   ├── app/
│   │   ├── ai/                  # Pure AI & NLP Logic Layer (no HTTP/UI coupling)
│   │   │   ├── skills_catalog.py
│   │   │   ├── resume_parser.py
│   │   │   ├── jd_analyzer.py
│   │   │   ├── semantic_matcher.py
│   │   │   ├── ats_scanner.py
│   │   │   ├── skill_gap_analyzer.py
│   │   │   ├── rewriter.py
│   │   │   ├── career_engine.py
│   │   │   └── exporter.py
│   │   ├── core/                # Config, Database, JWT & bcrypt Security
│   │   ├── models/              # 17 Normalized SQLAlchemy ORM Tables
│   │   ├── routers/             # FastAPI REST Endpoints
│   │   ├── schemas/             # Pydantic Validation Schemas
│   │   └── main.py              # FastAPI App Entry Point
│   ├── database/schema.sql      # PostgreSQL DDL Schema
│   ├── tests/test_careerlens.py # Automated Pytest Suite + ML Evaluation
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── api/client.ts        # Pure API Client (separated from UI)
│   │   ├── context/             # AuthContext & ThemeContext (Dark/Light)
│   │   ├── components/          # MatchGauge, SkillGapHeatmap, FeedbackLoopTable, etc.
│   │   └── pages/               # 11 Modular Pages matching Sidebar Navigation
│   └── package.json
├── sample_data/                 # Sample JDs and Resume Generator
├── docs/ARCHITECTURE.md         # Architecture, Scoring Formula & Limitations
└── .env.example
```

---

## Quick Start (Local Development)

### 1. Backend Setup
```powershell
cd f:\AI_LABPROJ\backend
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```
- Interactive OpenAPI docs: `http://127.0.0.1:8000/api/docs`

### 2. Frontend Setup
```powershell
cd f:\AI_LABPROJ\frontend
npm install
npm run dev
```
- Open `http://localhost:5173` in your browser.

### 3. Running Tests
```powershell
cd f:\AI_LABPROJ\backend
pytest -v
```

### 4. PostgreSQL Setup (Optional for Production)
Copy `.env.example` to `.env` and set `DATABASE_URL=postgresql+psycopg2://user:pass@localhost:5432/careerlens`. Apply `backend/database/schema.sql` or let SQLAlchemy create tables on startup.
