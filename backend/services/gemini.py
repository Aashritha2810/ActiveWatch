"""
backend/services/gemini.py
Uses the new google-genai SDK (replaces deprecated google-generativeai).
"""

import os
import json
import re
from google import genai

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = "gemini-2.5-flash"

_client = None

def _get_client():
    global _client
    if _client is None:
        _client = genai.Client(api_key=GEMINI_API_KEY)
    return _client

def _generate(prompt: str) -> str:
    client = _get_client()
    response = client.models.generate_content(model=MODEL, contents=prompt)
    return response.text

def _parse_json(text: str):
    clean = re.sub(r"```(?:json)?", "", text).replace("```", "").strip()
    return json.loads(clean)


# ── 1. Translate ──────────────────────────────────────────────────────────────

def translate_to_english(text: str, source_language: str) -> str:
    prompt = f"""Translate the following {source_language} transcript to natural, fluent English.
Return ONLY the translated text, nothing else.

TRANSCRIPT:
{text[:12000]}"""
    return _generate(prompt).strip()


# ── 2. Classify mode ──────────────────────────────────────────────────────────

def classify_mode(title: str, transcript: str) -> str:
    prompt = f"""Classify this YouTube video into exactly one mode.

Modes:
- grow    : Tutorials, courses, how-tos, skill-building, coding, DSA, algorithms, data structures, science, math
- collect : Talks, interviews, podcasts, essays, productivity, self-improvement, ideas
- unwind  : Vlogs, day-in-my-life, gaming, cooking, travel, reactions, entertainment

VIDEO TITLE: {title}

TRANSCRIPT EXCERPT:
{transcript[:3000]}

Respond with ONLY valid JSON:
{{"mode": "grow", "confidence": 0.95, "reason": "one sentence"}}"""

    try:
        text = _generate(prompt)
        print(f"[Gemini classify] raw response: {text[:200]}")
        data = _parse_json(text)
        mode = data.get("mode", "collect")
        print(f"[Gemini classify] mode={mode}")
        return mode
    except Exception as e:
        print(f"[Gemini classify ERROR] {e}")
        raise


# ── 3. Summarize ──────────────────────────────────────────────────────────────

def summarize(title: str, transcript: str) -> dict:
    prompt = f"""Analyze this YouTube video and return structured insights.

VIDEO TITLE: {title}

TRANSCRIPT:
{transcript[:10000]}

Return ONLY valid JSON with these exact keys:
{{
  "summary": "2-3 sentence summary of what this video covers",
  "takeaways": ["insight 1", "insight 2", "insight 3", "insight 4", "insight 5"],
  "concepts": ["concept1", "concept2", "concept3"],
  "actions": ["actionable step 1", "actionable step 2", "actionable step 3"]
}}

No markdown. Pure JSON only."""
    try:
        text = _generate(prompt)
        print(f"[Gemini summarize] raw response: {text[:200]}")
        result = _parse_json(text)
        print(f"[Gemini summarize] summary length={len(result.get('summary',''))}")
        return result
    except Exception as e:
        print(f"[Gemini summarize ERROR] {e}")
        raise


# ── 4. Generate chapters ──────────────────────────────────────────────────────

def generate_chapters(title: str, transcript: str) -> list[dict]:
    prompt = f"""Split this YouTube tutorial into 4-6 logical chapters.

VIDEO TITLE: {title}

TRANSCRIPT:
{transcript[:10000]}

Return ONLY a JSON array. Each chapter:
{{
  "id": 1,
  "title": "Chapter title",
  "duration": "estimated duration e.g. '12 min'",
  "summary": "1-2 sentence summary of this section"
}}

No markdown. Pure JSON array only."""
    try:
        text = _generate(prompt)
        chapters = _parse_json(text)
        for i, ch in enumerate(chapters):
            ch["locked"] = i > 0
        return chapters
    except Exception as e:
        print(f"[Gemini chapters ERROR] {e}")
        raise


# ── 5. Generate MCQs ─────────────────────────────────────────────────────────

def generate_mcqs(title: str, transcript: str, chapter_title: str = "") -> list[dict]:
    context = f"Chapter: {chapter_title}\n\n" if chapter_title else ""
    prompt = f"""Generate 3 multiple-choice questions to test understanding of this content.

VIDEO TITLE: {title}
{context}TRANSCRIPT EXCERPT:
{transcript[:6000]}

Return ONLY a JSON array. Each question:
{{
  "id": 1,
  "question": "Clear question about the content",
  "options": ["Option A", "Option B", "Option C", "Option D"],
  "correct_answer": "Option A",
  "explanation": "Why this is correct in 1-2 sentences"
}}

Rules:
- correct_answer must be word-for-word identical to one of the options
- Make distractors plausible

No markdown. Pure JSON array only."""
    try:
        text = _generate(prompt)
        return _parse_json(text)
    except Exception as e:
        print(f"[Gemini MCQs ERROR] {e}")
        raise


# ── 6. Skip eligibility ───────────────────────────────────────────────────────

def check_skip_eligibility(chapter_summary: str, user_answer: str) -> dict:
    prompt = f"""A user wants to skip a chapter by demonstrating prior knowledge.

CHAPTER SUMMARY:
{chapter_summary}

USER'S EXPLANATION:
{user_answer}

Return ONLY JSON:
{{
  "can_skip": true,
  "confidence": 0.92,
  "feedback": "Brief encouraging feedback"
}}"""
    try:
        return _parse_json(_generate(prompt))
    except Exception as e:
        print(f"[Gemini skip ERROR] {e}")
        passed = len(user_answer.strip()) > 20
        return {"can_skip": passed, "confidence": 0.7 if passed else 0.2,
                "feedback": "Looks good!" if passed else "Give more detail.", "coins_earned": 30 if passed else 0}


# ── 7. Gap detection ──────────────────────────────────────────────────────────

def detect_knowledge_gaps(completed_topics: list[str], current_topic: str) -> dict:
    prompt = f"""A learner has completed: {completed_topics}
They are about to learn: {current_topic}

Return ONLY JSON:
{{
  "gaps": [{{"topic": "gap topic", "description": "why it matters"}}],
  "prerequisites": ["prereq1"],
  "ready": true
}}"""
    try:
        return _parse_json(_generate(prompt))
    except Exception as e:
        print(f"[Gemini gaps ERROR] {e}")
        return {"gaps": [], "prerequisites": [], "ready": True}


# ── 8. Challenge ──────────────────────────────────────────────────────────────

def generate_challenge(title: str, concepts: list[str]) -> dict:
    prompt = f"""Create a practical 72-hour challenge for someone who just watched:
"{title}"
Key concepts: {concepts}

Return ONLY JSON:
{{
  "title": "Challenge title",
  "description": "2-3 sentences",
  "steps": ["Step 1", "Step 2", "Step 3"],
  "success_criteria": "How they know they succeeded",
  "coins_reward": 200
}}"""
    try:
        return _parse_json(_generate(prompt))
    except Exception as e:
        print(f"[Gemini challenge ERROR] {e}")
        return {"title": "Build it in 72 hours", "description": "Apply what you learned.",
                "steps": ["Start simple", "Build it", "Share it"],
                "success_criteria": "A working project.", "coins_reward": 200}


# ── 9. Digest ─────────────────────────────────────────────────────────────────

def generate_digest(watched_titles: list[str]) -> dict:
    prompt = f"""A user watched these videos this week: {watched_titles}

Write a warm, non-judgmental weekly digest.
Return ONLY JSON:
{{
  "headline": "Friendly headline",
  "reflection": "2-3 sentence warm reflection",
  "minutes_well_spent": "A gentle positive note"
}}"""
    try:
        return _parse_json(_generate(prompt))
    except Exception as e:
        print(f"[Gemini digest ERROR] {e}")
        return {"headline": "A good week", "reflection": "You explored great content.",
                "minutes_well_spent": "Every intentional minute counts."}


# ── 10. Verify answer ─────────────────────────────────────────────────────────

def verify_answer(question: str, options: list[str],
                  user_answer: int, correct_answer: int) -> dict:
    is_correct = user_answer == correct_answer
    if is_correct:
        return {"correct": True, "coins_earned": 50, "feedback": "Great job! That's correct.", "note": None}

    prompt = f"""A student answered incorrectly.
QUESTION: {question}
THEIR ANSWER: {options[user_answer] if user_answer < len(options) else "Unknown"}
CORRECT ANSWER: {options[correct_answer] if correct_answer < len(options) else "Unknown"}

Return ONLY JSON:
{{
  "feedback": "Encouraging 2-3 sentence explanation",
  "concept": "Core concept to review"
}}"""
    try:
        data = _parse_json(_generate(prompt))
        return {"correct": False, "coins_earned": 0,
                "feedback": data.get("feedback", "Review and try again."),
                "note": {"concept": data.get("concept", "Review needed"),
                         "explanation": data.get("feedback", "")}}
    except Exception:
        return {"correct": False, "coins_earned": 0,
                "feedback": "Not quite — review the chapter summary.",
                "note": {"concept": "Review needed", "explanation": ""}}