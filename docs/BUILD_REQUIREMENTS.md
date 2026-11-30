# Vaani: Hackathon Build & Submission Requirements

> **Submission Deadline:** 30 Nov, 11:59 PM  
> **Target:** Working prototype, not a full product (the full version is built at the finale).  
> **Submissions:** 3 required items + 1 optional live link. You can submit only once.

---

## 1. 💻 Code on GitHub (Evaluation Checklist)

Evaluators will start the app directly from this repository. If it does not start, the build fails the check.

* [ ] **Public GitHub Repository:** Ensure `https://github.com/chiraghs/Vaani` remains public.
* [ ] **Single-Command Docker Setup (`docker-compose.yml`):**
  - Evaluators will run a single command (`docker compose up` / `docker-compose up`).
  - The compose file must build and orchestrate both the frontend and backend services cleanly.
* [ ] **Exposed Port Access:**
  - Map the application to an accessible host port (e.g., `ports: - "3000:3000"` or `ports: - "8000:8000"` / `ports: - "5173:5173"`).
  - Opening that port in a browser must immediately display the **Vaani main screen**, not a 404, blank page, or default web server splash screen.
* [ ] **Zero-Secret Key Bootstrapping (CRITICAL):**
  - **The app must start and render its main screen without requiring any secret keys** (such as Google Gemini, OpenAI, or Firebase keys).
  - Evaluators do not supply or inject API keys.
  - Features requiring external LLM/STT keys must gracefully fall back to local heuristics/mock audio responses or display a non-blocking *"API Key not configured"* status badge.
* [ ] **Environment Variables & `.env.example`:**
  - Provide a clean `.env.example` with clear placeholder values.
  - The application **must boot cleanly even if no `.env` file exists at all** (using sensible defaults like SQLite and mock AI pipelines).
* [ ] **Original Codebase (300+ Lines):**
  - Must consist of substantial original code written during the hackathon (300+ lines), not just a minor clone or vanilla template.

---

## 2. 🎥 Demo Video (YouTube)

* **Duration:** 3 minutes or less.
* **Privacy:** Public or Unlisted on YouTube.
* **Content:** Demonstrate the core product working end-to-end:
  1. Spoken voice grievance filing in a regional dialect.
  2. Automatic Speech-to-Text, translation, category extraction, and Leaflet voice-to-map pinning.
  3. Interactive community map exploration & audio preview.
  4. Spoken upvoting ("Me Too").
  5. Resolver view with Before/After resolution proof upload.
  6. Demonstration of offline/low-connectivity resilience (saving voice locally and syncing).

---

## 3. 📑 Pitch Deck (PDF)

Evaluators emphasize the written text and clarity in the deck. Key areas to cover explicitly:

1. **Problem and Solution:**
   - Who has the problem, why current text forms/WhatsApp groups fail, and how Vaani's voice-first map solves it.
2. **Who It Is For (Target Audience & TAM):**
   - Universal demographic: residents, students, blue-collar workers, non-English speakers, elderly citizens.
   - Market sizing across India (residential RWAs, campuses, urban wards, gram panchayats).
3. **Dependencies & Contingency Plan:**
   - Voice tools, AI models (Wispr Flow / Whisper / Gemini), and mapping dependencies used.
   - Detailed contingency: what happens if external APIs experience downtime, latency, or become cost-prohibitive (e.g., local Web Audio STT fallbacks, heuristic classification, open-source model routing).
4. **Launch & Growth Plan:**
   - Go-to-market strategy for piloting with early apartment associations (RWAs) and university campuses.
   - Organic word-of-mouth growth via shared community resolution maps.

---

## 4. 🌐 Live Link (Optional Bonus)

* Self-hosted public URL where anyone can test the application live.
* Provides bonus evaluation points if functional.
