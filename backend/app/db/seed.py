from datetime import datetime
from app.core.config import settings
from app.db.session import SessionLocal, engine, Base
from app.db.models import Community, Grievance, RoutingRule

def seed_default_data():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        if db.query(Community).count() > 0:
            first_comm = db.query(Community).first()
            if first_comm and db.query(RoutingRule).filter(RoutingRule.community_id == first_comm.id).count() == 0:
                seed_routing_rules(db, first_comm.id)
            return

        # Case 1: Env-configured single-community deployment
        if settings.COMMUNITY_NAME:
            slug = settings.COMMUNITY_NAME.lower().strip().replace(" ", "-")
            c = Community(
                slug=slug,
                name=settings.COMMUNITY_NAME.strip(),
                category=settings.COMMUNITY_CATEGORY,
                latitude=settings.COMMUNITY_LAT,
                longitude=settings.COMMUNITY_LNG,
                radius_meters=settings.COMMUNITY_RADIUS,
            )
            db.add(c)
            db.commit()
            db.refresh(c)
            seed_routing_rules(db, c.id)
            if settings.DEMO_MODE:
                seed_demo_grievances(db, c.id, c.latitude, c.longitude)
            print(f"[Vaani Seed] Initialized single community: {c.name}")
            return

        # Case 2: Unconfigured fresh deployment (DEMO_MODE=false) -> wait for First-Run Setup Wizard
        if not settings.DEMO_MODE:
            print("[Vaani Seed] Fresh instance ready for First-Run Community Setup.")
            return

        # Case 3: Demo Mode (multi-community showcase)
        c1 = Community(
            slug="city-ward-14",
            name="City Municipal Ward 14 (Public Infrastructure)",
            category="City Municipal Ward",
            latitude=12.9784,
            longitude=77.6408,
            radius_meters=3500
        )
        c2 = Community(
            slug="greenwood-rwa",
            name="Greenwood Heights RWA",
            category="Apartment RWA",
            latitude=12.9716,
            longitude=77.5946,
            radius_meters=1500
        )
        c3 = Community(
            slug="iit-campus-zone",
            name="Green Valley University Campus",
            category="University Campus",
            latitude=12.9249,
            longitude=77.6780,
            radius_meters=2500
        )
        db.add_all([c1, c2, c3])
        db.commit()
        db.refresh(c1)
        db.refresh(c2)
        db.refresh(c3)

        seed_routing_rules(db, c1.id)
        seed_demo_grievances(db, c1.id, c1.latitude, c1.longitude)
        print("[Vaani Seed] Successfully initialized Demo Mode data.")
    except Exception as e:
        print(f"[Vaani Seed] Error seeding data: {e}")
        db.rollback()
    finally:
        db.close()


def seed_demo_grievances(db, community_id: int, base_lat: float = 12.9784, base_lng: float = 77.6408):
    g1 = Grievance(
        community_id=community_id,
        content="100 Feet Road junction pe bohot gehra pothole hai, do bike girte girte bachi hain aur traffic jam ho raha hai.",
        spoken_language="Hinglish",
        translated_content="[Translated]: Deep dangerous pothole on 100 Feet Road junction, causing two-wheelers to slip and heavy traffic.",
        category="Roads",
        urgency="Critical",
        urgency_score=95,
        landmarks="100 Feet Road Metro Pillar 42",
        latitude=base_lat + 0.0006,
        longitude=base_lng + 0.0007,
        assigned_resolver="PWD Road Infrastructure Division / Contractor Verma",
        escalation_contact="Assistant Executive Engineer (AEE) PWD (+91 9822334455)",
        citizen_phone="9988776655",
        before_image_url="https://images.unsplash.com/photo-1515162816999-a0c47dc192f7?auto=format&fit=crop&w=600&q=80",
        status="Reported",
        upvotes_count=24
    )

    g2 = Grievance(
        community_id=community_id,
        content="Main Ring Road bus stop aur underpass ke paas saari street lights band hain, raat ko pura andhera rehta hai aur safe nahi hai.",
        spoken_language="Hinglish",
        translated_content="[Translated]: All streetlights on Ring Road bus stop and underpass are out, causing pitch darkness and safety hazard.",
        category="Streetlights",
        urgency="High",
        urgency_score=85,
        landmarks="Ring Road Bus Stop Pole #18",
        latitude=base_lat - 0.0012,
        longitude=base_lng - 0.0023,
        assigned_resolver="City Electrical Inspectorate / Wireman Suresh",
        escalation_contact="Executive Engineer Electrical (+91 9845054321)",
        citizen_phone="9811223344",
        before_image_url="https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=600&q=80",
        after_image_url="https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?auto=format&fit=crop&w=600&q=80",
        resolver_note="Replaced 6 burnt LED luminaires, restored junction box feeder, and confirmed illumination levels.",
        status="Resolved",
        upvotes_count=18,
        resolved_at=datetime.utcnow()
    )

    g3 = Grievance(
        community_id=community_id,
        content="Vegetable market corner ke paas municipal waste dump 4 din se overflowing hai, sadak pe kachra faila hai aur badboo aa rahi hai.",
        spoken_language="Hinglish",
        translated_content="[Translated]: Municipal waste dump overflowing for 4 days near vegetable market corner, foul smell and rotting garbage.",
        category="Waste",
        urgency="High",
        urgency_score=80,
        landmarks="Market Corner Junction",
        latitude=base_lat - 0.0006,
        longitude=base_lng - 0.0013,
        assigned_resolver="Solid Waste Management (SWM) / Health Inspector Mohan",
        escalation_contact="Chief Health Officer (CHO) Municipal Corp (+91 9811002233)",
        citizen_phone="9744332211",
        before_image_url="https://images.unsplash.com/photo-1605600659908-0ef719419d41?auto=format&fit=crop&w=600&q=80",
        status="In Progress",
        upvotes_count=11
    )

    g4 = Grievance(
        community_id=community_id,
        content="Main underground drinking water pipeline leak ho gayi hai, 5th Main road pe lakho liter paani beh raha hai aur supply band hai.",
        spoken_language="Hinglish",
        translated_content="[Translated]: Major drinking water pipeline leak flooding 5th Main Road, municipal supply disrupted to surrounding homes.",
        category="Water",
        urgency="Critical",
        urgency_score=92,
        landmarks="5th Main Road Pipeline Valve",
        latitude=base_lat + 0.0014,
        longitude=base_lng + 0.0017,
        assigned_resolver="Municipal Water Supply & Sewerage Board / Engineer Ramesh",
        escalation_contact="Executive Engineer Water Supply (+91 9845012345)",
        citizen_phone="9876543210",
        before_image_url="https://images.unsplash.com/photo-1542013936693-884638332954?auto=format&fit=crop&w=600&q=80",
        status="In Progress",
        upvotes_count=15
    )

    g5 = Grievance(
        community_id=community_id,
        content="Govt Model School ke samne footpath poora toota hua hai, pedestrian aur school bachon ko heavy road traffic pe chalna pad raha hai.",
        spoken_language="Hinglish",
        translated_content="[Translated]: Footpath completely broken and missing opposite Govt Model School, forcing children and pedestrians into oncoming traffic.",
        category="Footpath",
        urgency="High",
        urgency_score=78,
        landmarks="Opposite Govt Model School",
        latitude=base_lat - 0.0019,
        longitude=base_lng + 0.0024,
        assigned_resolver="Pedestrian Infrastructure Cell / Contractor Sharma",
        escalation_contact="Ward Infrastructure Committee (+91 9833445566)",
        citizen_phone="9988112233",
        before_image_url="https://images.unsplash.com/photo-1578991624414-276ef23a534f?auto=format&fit=crop&w=600&q=80",
        status="Reported",
        upvotes_count=19
    )

    g6 = Grievance(
        community_id=community_id,
        content="Metro station Gate 2 aur public park ke paas 8-10 street dogs ka aggressive pack hai, aane jaane walon aur delivery boys ko chase kar rahe hain.",
        spoken_language="Hinglish",
        translated_content="[Translated]: Aggressive pack of 8-10 stray dogs near Metro Station Gate 2 and park, chasing commuters and two-wheeler delivery riders.",
        category="Stray Animals",
        urgency="High",
        urgency_score=88,
        landmarks="Metro Station Gate 2 Park Exit",
        latitude=base_lat + 0.0026,
        longitude=base_lng - 0.0028,
        assigned_resolver="Municipal Animal Control & Rabies Squad / Dr. Khan",
        escalation_contact="Chief Veterinary Officer (+91 9900112233)",
        citizen_phone="9911223344",
        before_image_url="https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=600&q=80",
        status="In Progress",
        upvotes_count=32
    )

    db.add_all([g1, g2, g3, g4, g5, g6])
    db.commit()

def seed_routing_rules(db, community_id: int):
    rules = [
        RoutingRule(
            community_id=community_id,
            category="Roads",
            assigned_resolver="PWD Road Infrastructure Division / Contractor Verma",
            resolver_role="Civil Highway Contractor",
            resolver_phone="+91 9822334455",
            escalation_contact="Assistant Executive Engineer (AEE) PWD",
            escalation_hours=24,
            is_active=True
        ),
        RoutingRule(
            community_id=community_id,
            category="Waste",
            assigned_resolver="Solid Waste Management (SWM) / Health Inspector Mohan",
            resolver_role="Waste Management Supervisor",
            resolver_phone="+91 9811002233",
            escalation_contact="Chief Health Officer (CHO) Municipal Corp",
            escalation_hours=12,
            is_active=True
        ),
        RoutingRule(
            community_id=community_id,
            category="Water",
            assigned_resolver="Municipal Water Supply & Sewerage Board / Engineer Ramesh",
            resolver_role="Water Works Engineer",
            resolver_phone="+91 9845012345",
            escalation_contact="Executive Engineer (Water Supply)",
            escalation_hours=8,
            is_active=True
        ),
        RoutingRule(
            community_id=community_id,
            category="Streetlights",
            assigned_resolver="City Electrical Inspectorate / Wireman Suresh",
            resolver_role="Municipal Electrician",
            resolver_phone="+91 9845054321",
            escalation_contact="Executive Engineer Electrical / Ward Nodal",
            escalation_hours=12,
            is_active=True
        ),
        RoutingRule(
            community_id=community_id,
            category="Footpath",
            assigned_resolver="Pedestrian Infrastructure Cell / Contractor Sharma",
            resolver_role="Sidewalk & Pavement Engineer",
            resolver_phone="+91 9833445566",
            escalation_contact="Ward Infrastructure Safety Committee",
            escalation_hours=24,
            is_active=True
        ),
        RoutingRule(
            community_id=community_id,
            category="Stray Animals",
            assigned_resolver="Municipal Animal Control & Rabies Squad / Dr. Khan",
            resolver_role="Veterinary Field Officer",
            resolver_phone="+91 9900112233",
            escalation_contact="Chief Veterinary Officer BBMP",
            escalation_hours=6,
            is_active=True
        ),
    ]
    db.add_all(rules)
    db.commit()
