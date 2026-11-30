# Vaani: Universal Voice-First Community Civic Grievance & Mapping Network

> **A voice-first platform for anyone in any community across India to report, map, and track local civic and infrastructure issues in their native spoken dialect.**

---

## 🌟 Vision & Overview

Every community in India—whether a residential apartment (RWA), university campus, industrial cluster, village panchayat, or municipal ward—faces recurring everyday infrastructure breakdowns (water leakage, sparking transformers, waste piles, broken streetlights, broken lifts).

**Vaani** transforms civic issue resolution by replacing complex digital forms, dropdown menus, and chaotic WhatsApp groups with a seamless **voice-first conversation**. Citizens simply speak naturally in their mother tongue or code-mixed dialects (Hinglish, Tamil, Kannada, Bengali, etc.), attach an optional photo, and the system automatically extracts intent, transcribes, translates, categorizes, and pins the issue to a **live interactive resolution map**.

---

## 🚀 Key Features

1. **Universal Voice-First Ingestion:**
   - One-tap spoken intake: *"Tower C ke paas main water line phat gayi hai..."*
   - Audio transcription, code-switching dialect support, and real-time translation into English/Hindi for resolvers.
   - Text-to-Speech (TTS) conversational audio receipts and spoken status tracking.

2. **Interactive Spatial Map & Voice Pinning:**
   - Powered by Leaflet maps with dynamic category color pins (Red = Hazard, Blue = Water, Green = Resolved, Yellow = Sanitation).
   - Auto-geolocation with soft non-blocking fallbacks if GPS is denied or unavailable.
   - Tapping pins plays the original voice note, shows translations, and displays SLA timers.

3. **Spoken Community Upvotes ("Me Too"):**
   - Neighbors tap "Voice Upvote" to speak confirmation (*"Confirming this, water is flooding my parking too"*).
   - Aggregates severity and community priority without cluttering the map with duplicate pins.

4. **Transparent Before & After Proof of Work:**
   - Field resolvers upload verified "After" photos to resolve tickets.
   - Citizens and admins view side-by-side Before/After proof to confirm actual physical fixes.

5. **Offline & Low-Connectivity Resilience:**
   - Voice notes, photos, and cached coordinates save locally in IndexedDB / LocalStorage during 2G/offline periods.
   - Automatically synchronizes to the server when network connectivity restores.

6. **Dual Database Architecture:**
   - Production PostgreSQL support for real-world deployments.
   - Lightweight SQLite support for rapid prototyping, offline testing, and hackathon demos.

7. **Universal Plug-and-Play Community Setup:**
   - Self-serve community creator: any RWA, college campus, industrial park, or panchayat can launch its own grievance desk in seconds without bureaucratic lock-in.
   - Generic resolver Kanban dashboard (Reported, In Progress, Resolved, Escalated).

---

## 🏗️ Architecture & Tech Stack

- **Frontend:** React 18, TypeScript, Tailwind CSS, Leaflet / React-Leaflet, Lucide Icons, Web Audio API / MediaRecorder.
- **Backend:** Python FastAPI, SQLAlchemy ORM, Pydantic v2.
- **Databases:** PostgreSQL (Production) / SQLite (Local Prototype & Demos).
- **AI & Speech Services:** Whisper / Wispr Flow / Google Gemini Speech & Translation pipeline.

---

## 📁 Repository Structure

```
Vaani/
├── README.md              # Project documentation and architectural overview
├── docs/                  # Design specs, voice flows, and hackathon prompts
│   └── PROMPT_SPEC.md     # Detailed voice-first prototype specification
├── backend/               # FastAPI backend service
│   ├── app/
│   │   ├── api/           # Route handlers & endpoints
│   │   ├── core/          # Config & settings
│   │   ├── db/            # SQLAlchemy models & database session
│   │   └── services/      # Voice STT, translation, AI classification
│   └── requirements.txt
└── frontend/              # React + TypeScript + Vite + Tailwind CSS app
    ├── src/
    │   ├── components/    # Voice recorder, map, cards, layout
    │   ├── pages/         # Citizen Portal, Map View, Resolver Dashboard
    │   └── services/      # API client & audio handlers
    └── package.json
```

---

## 🛣️ Development Roadmap

- [ ] **Phase 1: Project Scaffolding:** Set up React + Vite frontend and FastAPI backend.
- [ ] **Phase 2: Voice Audio Pipeline:** Ingestion, MediaRecorder capture, and STT / translation engine.
- [ ] **Phase 3: Interactive Leaflet Map:** Voice-to-pin dropping, draggable markers, and custom category badges.
- [ ] **Phase 4: Community Creation & Resolver Dashboard:** Plug-and-play community switcher and Kanban view with Before/After proof sliders.
- [ ] **Phase 5: Offline Sync & Polish:** LocalStorage queue for low-connectivity environments and voice upvoting ("Me Too").
