import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse

from app.core.config import settings
from app.db.session import engine, Base
from app.api.endpoints import router as api_router
from app.db.seed import seed_default_data

# Create tables & seed data on boot
Base.metadata.create_all(bind=engine)
seed_default_data()

app = FastAPI(
    title=settings.PROJECT_NAME,
    openapi_url=f"{settings.API_V1_STR}/openapi.json"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Mount uploads directory for audio clips and photos
os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
app.mount("/uploads", StaticFiles(directory=settings.UPLOAD_DIR), name="uploads")

# Mount API Router
app.include_router(api_router, prefix=settings.API_V1_STR)

@app.get("/health", tags=["Status"])
def health_check():
    return {
        "status": "healthy",
        "service": settings.PROJECT_NAME,
        "database": "PostgreSQL" if "postgresql" in settings.DATABASE_URL else "SQLite (Zero-Config)"
    }

# Frontend Serving (Single-service container support)
_possible_dists = [
    os.path.join(os.path.dirname(os.path.dirname(__file__)), "frontend_dist"),
    os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), "frontend", "dist"),
    os.path.join(os.getcwd(), "frontend", "dist"),
    os.path.join(os.getcwd(), "frontend_dist"),
]
_FRONTEND_DIST = next((d for d in _possible_dists if os.path.isdir(d)), None)

if _FRONTEND_DIST:
    @app.get("/{full_path:path}", include_in_schema=False)
    def serve_spa(full_path: str):
        candidate = os.path.normpath(os.path.join(_FRONTEND_DIST, full_path))
        if candidate.startswith(_FRONTEND_DIST) and os.path.isfile(candidate):
            return FileResponse(candidate)
        return FileResponse(os.path.join(_FRONTEND_DIST, "index.html"))
else:
    @app.get("/")
    def read_root():
        return {
            "message": "Vaani: Community Civic Grievance API is online",
            "docs": "/docs",
            "status": "healthy"
        }
