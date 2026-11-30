import os
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Vaani: Community Civic Grievance"
    API_V1_STR: str = "/api/v1"
    
    # Dual database: uses PostgreSQL if DATABASE_URL is set, else defaults to local SQLite
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./vaani.db")
    
    # AI / Speech configuration (Graceful zero-key fallback)
    GEMINI_API_KEY: str | None = os.getenv("GEMINI_API_KEY", None)
    
    # Uploads directory
    UPLOAD_DIR: str = os.getenv("UPLOAD_DIR", "uploads")

    # Single-Community Deployment Configuration
    COMMUNITY_NAME: str | None = os.getenv("COMMUNITY_NAME", None)
    COMMUNITY_CATEGORY: str = os.getenv("COMMUNITY_CATEGORY", "Apartment RWA")
    COMMUNITY_LAT: float = float(os.getenv("COMMUNITY_LAT", "12.9784"))
    COMMUNITY_LNG: float = float(os.getenv("COMMUNITY_LNG", "77.6408"))
    COMMUNITY_RADIUS: int = int(os.getenv("COMMUNITY_RADIUS", "2000"))

    # Admin Credentials (override via env for production deployments)
    ADMIN_USERNAME: str = os.getenv("ADMIN_USERNAME", "admin")
    ADMIN_PASSWORD: str = os.getenv("ADMIN_PASSWORD", "admin123")

    # When true (or when COMMUNITY_NAME is unset and DEMO_MODE is true), seeds sample data
    DEMO_MODE: bool = os.getenv("DEMO_MODE", "false").lower() in ("1", "true", "yes")

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
