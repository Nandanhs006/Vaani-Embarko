# Vaani: Voice-First Prototype Specification

This specification serves as the design prompt and architectural blueprint for building the Vaani prototype.

```markdown
Build a working, voice-first web and mobile app called "Vaani: Community Civic Grievance" (Frontend: React 18, TypeScript, Tailwind CSS, Leaflet maps, Lucide icons, Web Audio API; Backend: Python FastAPI with PostgreSQL for production and SQLite for prototyping via SQLAlchemy ORM) for universal community civic grievance intake and resolution mapping.

### 1. TARGET USERS & MULTILINGUAL SCOPE
Vaani is built for anyone in any community:
- Community Demographic: Residents, apartment owners, students, vendors, delivery workers, elderly citizens, and maintenance staff.
- Linguistic Spectrum: Covers Indian languages (Hindi, Tamil, Kannada, Bengali, Marathi), regional accents, and code-mixed speech (Hinglish, Tanglish, Kanglish).
- Community Resolvers: Maintenance contractors, facility management desks, panchayats, and campus administrators managing resolution.

### 2. VOICE-FIRST CONVERSATIONAL FLOW & UI
The UI implements the reference portal card layout: community navigation breadcrumbs, location auto-fetch, large voice record card, transcribed description textarea, image attachment, and quick action buttons.

Step 1: Location Fetch & Voice Activation
- On launch, the client requests GPS permissions. If approved, it displays: "📍 GPS captured" and selects the nearest community.
- User taps the blue banner: "Tap to record (Hindi, Tamil, Bengali, English & more)".
- App Response: Speaks: "Namaste! Batayein, kya pareshani hai?" Waveform visualizer pulses with a recording timer.

Step 2: Spoken Grievance & Transcription
- User Speech: "Tower C ke paas main water line phat gayi hai, basement pura flood ho raha hai aur lift band hone ka khatra hai."
- App Response: Transcribes audio into the "Issue description" box. Extracts category (Plumbing/Water), assigns urgency (High), and identifies landmarks ("Near Tower C basement").
- Spoken Follow-up: Speaks back: "Tower C basement water leak note ho gaya hai. Kripya photo attach karein."

Step 3: Image & Submission
- User Action: Taps "Attach Image" to upload a photo (optional) and enters a phone number (optional).
- Submission: User taps "Submit Grievance" or says "Submit karo".
- App Response: Speaks: "Aapki community grievance Maintenance Team ko bhej di gayi hai. Ticket #104." Issue pins onto the community map.

### 3. ERROR HANDLING & LOW CONNECTIVITY
1. Offline & Low-Connectivity Mode:
   - When offline or on 2G, voice notes, photos, and GPS are saved locally in IndexedDB/LocalStorage.
   - App speaks: "Offline mode. Aapki complaint phone par save ho gayi hai; network aate hi sync ho jayegi." Auto-syncs once connection restores.
2. Background Noise (Traffic, Wind):
   - When noise is high or silence exceeds 4 seconds, app pauses and speaks: "Aas-paas shor zyada hai. Kripya thoda paas aakar boliye." Displays a "Retry Voice" button without clearing the form.
3. Dialect Ambiguity:
   - If confidence is low, app retains raw audio and asks: "Mujhe laga aapne 'water line leak' kaha. Kya yeh sahi hai? Boliye Haan ya Nahi."
4. Missing Location:
   - Missing GPS is never a hard stop. It pins to the community center coordinates: "GPS not detected — set to community center." Users can adjust the Leaflet pin or submit as-is.

### 4. BUILD SPECIFICATIONS & PROTOTYPE
1. Backend & Data Layer (Python FastAPI):
   - Configured with PostgreSQL for production and lightweight SQLite for local prototyping and demos.
   - Handles audio streaming, auto-classification, multilingual translations, offline sync, and coordinate storage.
2. Unified Intake Screen:
   - Header with active Community breadcrumb.
   - Verification banner ("Verify with OTP").
   - Location banner with GPS coordinate badge.
   - Voice intake card ("Tap to record").
   - Auto-filled Issue Description box.
   - "Attach Image" file picker and optional Phone input.
   - Floating "Track" and "SOS" emergency buttons.
3. Interactive Leaflet Map: Color-coded pins (Red = Hazard, Blue = Water, Green = Resolved, Yellow = Sanitation). Tapping a pin plays the voice note, shows translations, and displays a "Voice Upvote" button.
4. Spoken Upvote ("Me Too"): Neighbors tap "Voice Upvote" to speak: "Confirming this, paani mere yahan bhi aa gaya hai." Increases severity without duplicating pins.
5. Generic Resolver Dashboard: Header toggle switches to a plug-and-play Kanban view (Reported, In Progress, Resolved, Escalated) with an automated "Generate Audio Brief" button giving 30-second spoken shift summaries.
```
