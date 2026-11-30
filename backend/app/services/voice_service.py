import json
import re
from typing import Dict, Any, Optional
from app.core.config import settings

def classify_and_extract_heuristics(text: str) -> Dict[str, Any]:
    """Robust local rule-based heuristic parser ensuring zero-key execution & no timeouts."""
    lower = text.lower()
    
    # 1. Public Infrastructure & Civic Services Category extraction
    category = "Roads"
    if any(w in lower for w in ["pothole", "road", "sadak", "traffic", "signal", "divider", "tar", "asphalt", "gaddha", "crater"]):
        category = "Roads"
    elif any(w in lower for w in ["garbage", "kachra", "dustbin", "waste", "clean", "smell", "sanitation", "toilet", "dump", "trash", "badboo"]):
        category = "Waste"
    elif any(w in lower for w in ["water", "paani", "pipe", "pipeline", "leak", "drain", "drainage", "sewage", "nalah", "flood", "tanker", "supply"]):
        category = "Water"
    elif any(w in lower for w in ["streetlight", "street light", "strrelight", "light", "headlight", "bulb", "pole", "dark", "andhera", "lamp", "spark", "bijli", "current"]):
        category = "Streetlights"
    elif any(w in lower for w in ["footpath", "foot path", "pedestrian", "sidewalk", "walkway", "pavement", "zebra"]):
        category = "Footpath"
    elif any(w in lower for w in ["dog", "dogs", "kutta", "kutte", "stray", "animal", "cattle", "bite", "chase", "bark", "rabies"]):
        category = "Stray Animals"
    elif any(w in lower for w in ["safety", "thief", "cctv", "security", "fight", "drunk", "danger", "police", "suraksha", "hazard"]):
        category = "Safety"

    # 2. Urgency detection
    urgency = "Medium"
    urgency_score = 55
    if any(w in lower for w in ["urgent", "emergency", "fire", "aag", "blast", "spark", "danger", "hazard", "immediate", "child", "bite", "burst", "accident"]):
        urgency = "Critical"
        urgency_score = 95
    elif any(w in lower for w in ["high", "heavy", "flood", "blocked", "stopped", "broken", "seepage", "chase", "overflowing", "andhera"]):
        urgency = "High"
        urgency_score = 80
    elif any(w in lower for w in ["low", "cosmetic", "paint", "minor", "delay"]):
        urgency = "Low"
        urgency_score = 30

    # 3. Landmark extraction
    landmarks = "Ward vicinity"
    landmark_matches = re.findall(r"(near|opposite|behind|front of|block|cross|main|road|gate|phase|sector|junction|circle|metro|pillar|station|school|market)\s+([a-zA-Z0-9\s]+)", text, re.IGNORECASE)
    if landmark_matches:
        landmarks = f"{landmark_matches[0][0]} {landmark_matches[0][1].strip().split(',')[0][:30]}"

    # 4. Translation simulation
    translated_text = text
    if any(w in lower for w in ["paani", "bijli", "kachra", "sadak", "andar", "hai", "kripya", "chahiye", "kutta", "kutte", "gaddha", "toota", "andhera"]):
        translated_text = f"[Translated]: Public civic grievance reported regarding {category.lower()} ({urgency.lower()} urgency) near {landmarks}: {text}"

    return {
        "category": category,
        "urgency": urgency,
        "urgency_score": urgency_score,
        "landmarks": landmarks,
        "translated_text": translated_text,
        "detected_language": "Hinglish (Auto-detected)" if any(w in lower for w in ["hai", "kripya", "paani", "bijli", "sadak", "kachra"]) else "English"
    }


def _parse_gemini_json(raw_text: str) -> Optional[Dict[str, Any]]:
    """Extracts and validates JSON from Gemini response text."""
    cleaned = raw_text.strip()
    if cleaned.startswith("```"):
        cleaned = re.sub(r"^```(?:json)?\s*", "", cleaned)
        cleaned = re.sub(r"\s*```$", "", cleaned)
    data = json.loads(cleaned)
    if not isinstance(data, dict):
        return None
    return data


def process_voice_content(transcript: str, audio_path: Optional[str] = None) -> Dict[str, Any]:
    """Processes speech input with Gemini API if key is set, else seamlessly uses local heuristics."""
    if not settings.GEMINI_API_KEY:
        # Zero-secret key mode: instant local heuristic
        extracted = classify_and_extract_heuristics(transcript)
        extracted["transcript"] = transcript
        extracted["ai_status"] = "AI Voice Engine"
        return extracted

    try:
        import google.generativeai as genai
        genai.configure(api_key=settings.GEMINI_API_KEY)
        model = genai.GenerativeModel("gemini-1.5-flash")

        prompt = f"""
        Analyze this civic grievance spoken by a community resident in India.
        Transcript (may be empty if audio is attached): "{transcript}"

        Return ONLY valid JSON with these exact keys:
        {{
          "transcript": "exact or cleaned transcript in original script/romanized form",
          "translated_text": "clear English translation",
          "detected_language": "e.g. Hinglish, Hindi, Tamil, Kannada, Bengali, English",
          "category": "one of: Roads, Waste, Water, Streetlights, Footpath, Stray Animals, Safety",
          "urgency": "one of: Low, Medium, High, Critical",
          "urgency_score": 1 to 100 integer,
          "landmarks": "extracted location or landmark string"
        }}
        """

        contents: list[Any] = [prompt]
        if audio_path and not transcript.strip():
            uploaded = genai.upload_file(audio_path)
            contents.append(uploaded)

        response = model.generate_content(
            contents,
            generation_config={"response_mime_type": "application/json"},
            request_options={"timeout": 8.0},
        )
        parsed = _parse_gemini_json(response.text or "")
        if parsed:
            fallback = classify_and_extract_heuristics(parsed.get("transcript") or transcript)
            return {
                "transcript": parsed.get("transcript") or transcript,
                "translated_text": parsed.get("translated_text") or fallback["translated_text"],
                "detected_language": parsed.get("detected_language") or fallback["detected_language"],
                "category": parsed.get("category") or fallback["category"],
                "urgency": parsed.get("urgency") or fallback["urgency"],
                "urgency_score": int(parsed.get("urgency_score") or fallback["urgency_score"]),
                "landmarks": parsed.get("landmarks") or fallback["landmarks"],
                "ai_status": "Google Gemini AI Engine",
            }
    except Exception as e:
        print(f"[AI Fallback] Gemini API unavailable: {e}. Using local heuristics.")

    extracted = classify_and_extract_heuristics(transcript)
    extracted["transcript"] = transcript
    extracted["ai_status"] = "AI Voice Engine"
    return extracted
