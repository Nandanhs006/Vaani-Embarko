import os
import shutil
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form, Query
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Community, Grievance, Upvote, RoutingRule
from app.db.seed import seed_routing_rules, seed_demo_grievances
from app.schemas import (
    CommunityCreate, CommunityResponse,
    RoutingRuleCreate, RoutingRuleResponse,
    GrievanceCreate, GrievanceResponse,
    VoiceTranscriptionResponse,
    UpvoteRequest, ResolverUpdateRequest,
    AdminLoginRequest, AdminLoginResponse,
    BootstrapResponse, BootstrapSetupRequest
)
from app.services.voice_service import process_voice_content
from app.core.config import settings

router = APIRouter()

# ----------------- SINGLE-COMMUNITY BOOTSTRAP -----------------

@router.get("/bootstrap", response_model=BootstrapResponse)
def get_bootstrap_status(db: Session = Depends(get_db)):
    communities = db.query(Community).order_by(Community.id.asc()).all()
    return BootstrapResponse(
        is_configured=len(communities) > 0,
        demo_mode=settings.DEMO_MODE,
        community=communities[0] if communities else None,
        communities=communities
    )

@router.post("/bootstrap/setup", response_model=BootstrapResponse)
def setup_community(payload: BootstrapSetupRequest, db: Session = Depends(get_db)):
    existing = db.query(Community).first()
    if existing:
        communities = db.query(Community).order_by(Community.id.asc()).all()
        return BootstrapResponse(
            is_configured=True,
            demo_mode=settings.DEMO_MODE,
            community=existing,
            communities=communities
        )

    slug = payload.name.lower().strip().replace(" ", "-")
    comm = Community(
        slug=slug,
        name=payload.name.strip(),
        category=payload.category,
        latitude=payload.latitude,
        longitude=payload.longitude,
        radius_meters=payload.radius_meters
    )
    db.add(comm)
    db.commit()
    db.refresh(comm)

    seed_routing_rules(db, comm.id)

    # Optionally customize default resolver contact on seeded rules
    if payload.default_resolver_name or payload.default_resolver_phone:
        rules = db.query(RoutingRule).filter(RoutingRule.community_id == comm.id).all()
        for r in rules:
            if payload.default_resolver_name:
                r.assigned_resolver = f"{payload.default_resolver_name} ({r.category})"
            if payload.default_resolver_phone:
                r.resolver_phone = payload.default_resolver_phone
        db.commit()

    if payload.seed_sample_data:
        seed_demo_grievances(db, comm.id, comm.latitude, comm.longitude)

    return BootstrapResponse(
        is_configured=True,
        demo_mode=settings.DEMO_MODE,
        community=comm,
        communities=[comm]
    )

# ----------------- ADMIN AUTHENTICATION -----------------

@router.post("/admin/login", response_model=AdminLoginResponse)
def admin_login(payload: AdminLoginRequest):
    if payload.username == settings.ADMIN_USERNAME and payload.password == settings.ADMIN_PASSWORD:
        return AdminLoginResponse(
            success=True,
            role="Community SuperAdmin",
            name="Administrator (Community Desk)",
            token="vaani_auth_token_secret_admin"
        )
    if settings.DEMO_MODE and payload.username.lower() in ["admin", "rwa", "wardadmin"] and payload.password in ["admin123", "vaani123", "admin"]:
        return AdminLoginResponse(
            success=True,
            role="Community SuperAdmin",
            name="Administrator (Demo Mode)",
            token="vaani_auth_token_secret_admin"
        )
    raise HTTPException(status_code=401, detail="Invalid username or password")

# ----------------- ROUTING RULES & CONFIG -----------------

@router.get("/routing-rules", response_model=List[RoutingRuleResponse])
def get_routing_rules(community_id: Optional[int] = Query(None), db: Session = Depends(get_db)):
    query = db.query(RoutingRule)
    if community_id:
        query = query.filter(RoutingRule.community_id == community_id)
    return query.all()

@router.post("/routing-rules", response_model=RoutingRuleResponse)
def create_or_update_routing_rule(payload: RoutingRuleCreate, db: Session = Depends(get_db)):
    existing = db.query(RoutingRule).filter(
        RoutingRule.community_id == payload.community_id,
        RoutingRule.category == payload.category
    ).first()

    if existing:
        existing.assigned_resolver = payload.assigned_resolver
        existing.resolver_role = payload.resolver_role or existing.resolver_role
        existing.resolver_phone = payload.resolver_phone or existing.resolver_phone
        existing.escalation_contact = payload.escalation_contact or existing.escalation_contact
        existing.escalation_hours = payload.escalation_hours or existing.escalation_hours
        existing.is_active = payload.is_active if payload.is_active is not None else existing.is_active
        db.commit()
        db.refresh(existing)
        return existing

    rule = RoutingRule(
        community_id=payload.community_id,
        category=payload.category,
        assigned_resolver=payload.assigned_resolver,
        resolver_role=payload.resolver_role,
        resolver_phone=payload.resolver_phone,
        escalation_contact=payload.escalation_contact,
        escalation_hours=payload.escalation_hours,
        is_active=payload.is_active
    )
    db.add(rule)
    db.commit()
    db.refresh(rule)
    return rule

@router.delete("/routing-rules/{id}")
def delete_routing_rule(id: int, db: Session = Depends(get_db)):
    rule = db.query(RoutingRule).filter(RoutingRule.id == id).first()
    if not rule:
        raise HTTPException(status_code=404, detail="Rule not found")
    db.delete(rule)
    db.commit()
    return {"status": "deleted", "id": id}

# ----------------- COMMUNITIES -----------------

@router.get("/communities", response_model=List[CommunityResponse])
def get_communities(db: Session = Depends(get_db)):
    return db.query(Community).all()

@router.post("/communities", response_model=CommunityResponse)
def create_community(payload: CommunityCreate, db: Session = Depends(get_db)):
    slug = payload.name.lower().replace(" ", "-")
    existing = db.query(Community).filter(Community.slug == slug).first()
    if existing:
        return existing
    comm = Community(
        slug=slug,
        name=payload.name,
        category=payload.category,
        latitude=payload.latitude,
        longitude=payload.longitude,
        radius_meters=payload.radius_meters
    )
    db.add(comm)
    db.commit()
    db.refresh(comm)
    return comm

# ----------------- VOICE TRANSCRIPTION & INGESTION -----------------

@router.post("/transcribe", response_model=VoiceTranscriptionResponse)
async def transcribe_voice(
    audio: UploadFile = File(None),
    text_content: Optional[str] = Form(None)
):
    raw_text = (text_content or "").strip()
    audio_path: Optional[str] = None
    
    if audio:
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        filename = f"audio_{int(datetime.utcnow().timestamp())}_{audio.filename}"
        audio_path = os.path.join(settings.UPLOAD_DIR, filename)
        with open(audio_path, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)

    if not raw_text and not settings.GEMINI_API_KEY:
        raw_text = "Tower C ke paas main water line phat gayi hai, basement pura flood ho raha hai aur lift band hone ka khatra hai."

    result = process_voice_content(raw_text, audio_path=audio_path)
    final_transcript = result.get("transcript") or raw_text or "Voice grievance recorded."
    return VoiceTranscriptionResponse(
        transcript=final_transcript,
        translated_text=result["translated_text"],
        detected_language=result["detected_language"],
        category=result["category"],
        urgency=result["urgency"],
        landmarks=result["landmarks"],
        suggested_coords=None,
        ai_status=result["ai_status"]
    )

# ----------------- GRIEVANCES -----------------

@router.get("/grievances", response_model=List[GrievanceResponse])
def get_grievances(
    community_id: Optional[int] = Query(None),
    category: Optional[str] = Query(None),
    status: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    query = db.query(Grievance)
    if community_id:
        query = query.filter(Grievance.community_id == community_id)
    if category and category != "All":
        query = query.filter(Grievance.category == category)
    if status and status != "All":
        query = query.filter(Grievance.status == status)
    return query.order_by(Grievance.created_at.desc()).all()

@router.post("/grievances", response_model=GrievanceResponse)
async def submit_grievance(
    community_id: int = Form(...),
    content: str = Form(...),
    spoken_language: str = Form("Hinglish"),
    category: Optional[str] = Form(None),
    urgency: Optional[str] = Form(None),
    landmarks: Optional[str] = Form(None),
    latitude: Optional[float] = Form(None),
    longitude: Optional[float] = Form(None),
    citizen_phone: Optional[str] = Form(None),
    audio: Optional[UploadFile] = File(None),
    image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    audio_url = None
    if audio:
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        filename = f"audio_{int(datetime.utcnow().timestamp())}_{audio.filename}"
        filepath = os.path.join(settings.UPLOAD_DIR, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(audio.file, buffer)
        audio_url = f"/uploads/{filename}"

    image_url = None
    if image:
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        filename = f"before_{int(datetime.utcnow().timestamp())}_{image.filename}"
        filepath = os.path.join(settings.UPLOAD_DIR, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)
        image_url = f"/uploads/{filename}"

    # Auto-extract if category or urgency wasn't passed
    ai_metrics = process_voice_content(content)
    final_category = category or ai_metrics["category"]
    final_urgency = urgency or ai_metrics["urgency"]
    final_landmarks = landmarks or ai_metrics["landmarks"]

    # Match Routing Rule to find assigned resolver & escalation authority
    rule = db.query(RoutingRule).filter(
        RoutingRule.community_id == community_id,
        RoutingRule.category == final_category,
        RoutingRule.is_active == True
    ).first()

    assigned_resolver = rule.assigned_resolver if rule else "Community Maintenance General Desk"
    escalation_contact = rule.escalation_contact if rule else "RWA / Ward Secretariat"

    grievance = Grievance(
        community_id=community_id,
        content=content,
        spoken_language=spoken_language,
        translated_content=ai_metrics["translated_text"],
        category=final_category,
        urgency=final_urgency,
        urgency_score=ai_metrics["urgency_score"],
        landmarks=final_landmarks,
        latitude=latitude,
        longitude=longitude,
        assigned_resolver=assigned_resolver,
        escalation_contact=escalation_contact,
        citizen_phone=citizen_phone,
        audio_url=audio_url,
        before_image_url=image_url,
        status="Reported"
    )
    db.add(grievance)
    db.commit()
    db.refresh(grievance)
    return grievance

@router.post("/grievances/{id}/upvote", response_model=GrievanceResponse)
def upvote_grievance(id: int, payload: UpvoteRequest, db: Session = Depends(get_db)):
    gr = db.query(Grievance).filter(Grievance.id == id).first()
    if not gr:
        raise HTTPException(status_code=404, detail="Grievance not found")
    
    gr.upvotes_count += 1
    gr.urgency_score = min(100, gr.urgency_score + 10)
    
    upvote = Upvote(grievance_id=id, spoken_note=payload.spoken_note)
    db.add(upvote)
    db.commit()
    db.refresh(gr)
    return gr

@router.patch("/grievances/{id}/resolve", response_model=GrievanceResponse)
async def update_resolver_status(
    id: int,
    status: str = Form(...),
    resolver_note: Optional[str] = Form(None),
    after_image: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db)
):
    gr = db.query(Grievance).filter(Grievance.id == id).first()
    if not gr:
        raise HTTPException(status_code=404, detail="Grievance not found")
    
    gr.status = status
    if resolver_note:
        gr.resolver_note = resolver_note
    if status == "Resolved":
        gr.resolved_at = datetime.utcnow()
        
    if after_image:
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        filename = f"after_{int(datetime.utcnow().timestamp())}_{after_image.filename}"
        filepath = os.path.join(settings.UPLOAD_DIR, filename)
        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(after_image.file, buffer)
        gr.after_image_url = f"/uploads/{filename}"

    db.commit()
    db.refresh(gr)
    return gr
