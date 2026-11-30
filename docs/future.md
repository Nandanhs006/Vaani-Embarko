# Future Roadmap & Architectural Evolution: Vaani

This document outlines the planned future capabilities and architectural roadmap for **Vaani: Community Civic Grievance**. These features represent the next generation of voice-first civic governance, designed to transition the prototype into a production-grade, nationwide community infrastructure platform.

---

## 1. Intent-Based Identification

### Objective
Move beyond keyword-based NLP classification to deep semantic intent extraction that understands colloquial, emotional, and code-mixed Indian dialect speech (Hinglish, Tanglish, Kanglish, etc.).

### Key Capabilities
- **Multi-Intent Decomposition:**
  - Citizen speech often conflates multiple infrastructure failures into a single utterance (e.g., *"Lift band hai aur paani meter room me ghus raha hai"*).
  - Intent recognition models will split multi-problem utterances into distinct sub-tickets linked to the same location, routing each to its respective domain team.
- **Implicit Urgency & Hazard Detection:**
  - Detect panic, urgency markers, and safety threats even when the user speaks calmly or uses informal language (e.g., children playing near exposed live wires, sparking transformers near dry vegetation).
- **Dialect & Accent Normalization:**
  - Custom fine-tuned models trained on hyper-local vernacular vocabularies, handling variations in phrasing across Indian states and Tier 2/3 towns without requiring clean standard Hindi or English.

---

## 2. Spatial & Semantic Deduplication

### Objective
Prevent "complaint storms" during major neighborhood disruptions (e.g., a burst water main affecting an entire block) by collapsing duplicate reports into a single canonical map ticket.

### Key Capabilities
- **Geospatial Proximity Clustering:**
  - Group incoming tickets within a dynamic radius (e.g., 25m–100m) using PostGIS spatial clustering (ST_DWithin, DBSCAN).
- **Semantic Text & Voice Embeddings:**
  - Compute vector embeddings of spoken audio transcripts using Indic sentence transformers.
  - Compute cosine similarity across nearby active tickets; if similarity exceeds 0.82 within the spatial window, flag as a duplicate.
- **Automated Aggregation & Voice "Me Too":**
  - Instead of spawning redundant tickets and dispatching multiple crews, subsequent reports are automatically attached as upvotes / witness confirmations to the master ticket.
  - Automatically raises the urgency score and moves the master ticket up the resolver queue.
  - Notifies all subscribed witnesses upon resolution with Before/After proof.

---

## 3. Explanatory & Interactive Map Pins ("Answerable Map")

### Objective
Transform passive Leaflet pins into interactive, conversational nodes that answer citizen and administrator questions directly from the map interface.

### Key Capabilities
- **Conversational Pin Inquiries:**
  - Citizens clicking a pin can ask natural voice questions:
    - *"Yeh problem kab se hai?"* (Since when has this been broken?)
    - *"Resolver assign hua kya?"* (Has a technician been dispatched?)
    - *"Kab tak theek hone ki umeed hai?"* (What is the expected resolution time?)
  - An embedded local agent synthesizes ticket history, technician dispatch status, and SLA timelines to answer in real-time.
- **Rich Multi-Modal Contextual Cards:**
  - Deep inspect panel showing original raw audio note, auto-translated transcript, confidence score, and verified landmarks.
  - Side-by-side Before/After photo comparison with timestamp and technician geo-verification.
- **Neighborhood Impact Heatmaps:**
  - Dynamic overlay showing recurrent breakdown zones (e.g., chronic water stagnation, frequent power tripping) to guide capital budgeting and infrastructure upgrades for RWAs and municipal councils.

---

## 4. Voice-Driven Admin & App Building

### Objective
Empower non-technical community administrators (RWA presidents, village panchayat heads, campus wardens) to configure and customize their grievance system entirely using natural voice commands.

### Key Capabilities
- **Conversational Rule Creation:**
  - Administrators can speak to configure routing:
    - *"Sanitation tickets in Sector 4 ko Mohan contractor ko bhejo, aur SLA 12 ghante ka rakho."*
    - Automatically parses the command into a structured `RoutingRule` with category, resolver, phone, and SLA window.
- **Voice-Driven Desk Provisioning:**
  - Launch an entire community desk via speech:
    - *"Naya community desk banao: Silver Oak Apartments, category Apartment RWA, aur center coordinates map se lo."*
- **Spoken Telemetry & Shift Summaries:**
  - Spoken executive briefings for morning committee meetings:
    - *"Tell me the top 3 unresolved issues from yesterday night."*
    - Synthesizes an audio executive brief on critical open hazards, overdue SLAs, and resolved counts.

---

## 5. Intelligent Multi-Tier Dynamic Routing & Escalation

### Objective
Build an adaptive dispatch engine that automatically routes, monitors, and escalates tickets across hierarchical community governance structures.

### Key Capabilities
- **Workload & Skill-Aware Dispatch:**
  - Route tasks based on real-time technician availability, on-duty shift schedules, active ticket volume, and historical completion ratings.
- **Automated Omnichannel Notifications:**
  - Automatic dispatch of localized WhatsApp and SMS notifications with deep-links directly to the resolver's mobile task card with spoken audio playback.
- **Automated Hierarchical Escalation Ladders:**
  - If a critical hazard (e.g., exposed sparking wire) remains unacknowledged within its SLA window (e.g., 4 hours):
    - **Tier 1 (Hour 0):** On-ground technician (e.g., Wireman Suresh).
    - **Tier 2 (Hour 4):** Facility Manager / Electrical Supervisor.
    - **Tier 3 (Hour 8):** RWA President / Ward Councillor / Municipal Nodal Officer.
  - Automated escalation logged in the public audit trail, ensuring complete accountability.

---

## Summary Timeline & Architecture Alignment

| Feature Track | Technology Stack | Impact on Civic Trust |
| :--- | :--- | :--- |
| **Intent Identification** | IndicBERT, Whisper fine-tunes, Gemini API Fallback | Enables senior citizens & vernacular speakers to be understood instantly |
| **Deduplication** | PostGIS, Vector embeddings, Cosine thresholding | Eliminates redundant dispatches and focuses workforce on single canonical issues |
| **Answerable Map** | Leaflet, Vector search, Conversational LLM RAG | Replaces opaque complaint status with complete, transparent spatial dialogue |
| **Voice Admin Studio** | Web Speech API, Voice action parser, SQLite/PostgreSQL | Zero learning curve for non-tech RWA and Panchayat administrators |
| **Dynamic Routing** | Celery / Temporal workflows, Twilio / WhatsApp Business API | Guarantees operational follow-through and eliminates "forgotten" tickets |
