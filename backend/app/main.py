"""
CareerLens FastAPI Application Entry Point
Clean separation: HTTP routing in routers/, AI/NLP logic in ai/, ORM in models/.
"""
import time
from collections import defaultdict
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.core.config import get_settings
from app.core.database import Base, engine
from app.routers import auth, resumes, jobs, analysis, ats, ai_tools, builder

settings = get_settings()

# Create all database tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="CareerLens API",
    description="AI-Powered Career Intelligence Platform — Resume Analysis, Semantic Matching, ATS Scanning & Career Roadmaps.",
    version="1.0.0",
    docs_url="/api/docs",
    openapi_url="/api/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Simple in-memory rate limiter (120 requests/minute per IP)
_rate_buckets: dict[str, list[float]] = defaultdict(list)


@app.middleware("http")
async def rate_limit_middleware(request: Request, call_next):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    bucket = [ts for ts in _rate_buckets[client_ip] if now - ts < 60.0]
    if len(bucket) >= 180:
        return JSONResponse(status_code=429, content={"detail": "Rate limit exceeded. Please slow down."})
    bucket.append(now)
    _rate_buckets[client_ip] = bucket
    return await call_next(request)


@app.get("/api/health")
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


app.include_router(auth.router, prefix="/api")
app.include_router(resumes.router, prefix="/api")
app.include_router(jobs.router, prefix="/api")
app.include_router(analysis.router, prefix="/api")
app.include_router(ats.router, prefix="/api")
app.include_router(ai_tools.router, prefix="/api")
app.include_router(builder.router, prefix="/api")

# Serve built React frontend (frontend/dist) from the same FastAPI server for single-link deployment
FRONTEND_DIST = Path(__file__).resolve().parent.parent.parent / "frontend" / "dist"
if FRONTEND_DIST.exists():
    assets_dir = FRONTEND_DIST / "assets"
    if assets_dir.exists():
        app.mount("/assets", StaticFiles(directory=str(assets_dir)), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = FRONTEND_DIST / full_path
        if full_path and file_path.is_file():
            return FileResponse(str(file_path))
        return FileResponse(str(FRONTEND_DIST / "index.html"))
