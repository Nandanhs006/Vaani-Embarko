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

    class Config:
        env_file = ".env"
        extra = "ignore"

settings = Settings()
