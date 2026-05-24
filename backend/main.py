"""
backend/main.py
FastAPI entry point.
"""

import os
from dotenv import load_dotenv

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from database import init_db, get_streak, get_coins, add_coins, save_video_record
from services import youtube as YT
from services import transcript as TR
from services import gemini as G
from routers import grow, collect, unwind

# ── App setup ─────────────────────────────────────────────────────────────────

app = FastAPI(title="ActiveWatch API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000", "*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(grow.router)
app.include_router(collect.router)
app.include_router(unwind.router)

@app.on_event("startup")
def startup():
    init_db()
    print("[ActiveWatch] Backend ready 🚀")


# ── /health ───────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "service": "ActiveWatch API"}


# ── /streak ───────────────────────────────────────────────────────────────────

@app.get("/streak")
def streak_endpoint(user_id: str = "default"):
    return {
        "streak": get_streak(user_id),
        "coins": get_coins(user_id),
    }


# ── /save  (main pipeline) ────────────────────────────────────────────────────

class SaveRequest(BaseModel):
    url: str
    user_id: str = "default"


@app.post("/save")
async def save_video(req: SaveRequest):
    # 1. Extract video ID
    try:
        video_id = YT.extract_video_id(req.url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # 2. YouTube metadata
    try:
        meta = YT.get_video_metadata(video_id)
    except Exception as e:
        print(f"[ERROR] YouTube metadata failed: {e}")
        raise HTTPException(status_code=502, detail=str(e))

    # 3. Transcript
    try:
        transcript_result = await TR.get_transcript(video_id)
    except Exception as e:
        print(f"[ERROR] Transcript failed: {e}")
        raise HTTPException(status_code=502, detail=f"Transcript failed: {e}")

    text = transcript_result["text"]

    # 4. Translate if not English
    if transcript_result.get("needs_translation"):
        try:
            text = G.translate_to_english(text, transcript_result["language"])
        except Exception as e:
            print(f"[warn] Translation failed: {e}")

    # 5. Classify mode
    try:
        mode = G.classify_mode(meta["title"], text)
    except Exception as e:
        print(f"[warn] Classification failed, defaulting to collect: {e}")
        mode = "collect"

    # 6. Summarize
    try:
        summary_data = G.summarize(meta["title"], text)
    except Exception as e:
        print(f"[warn] Summarize failed: {e}")
        summary_data = {"summary": "Summary unavailable.", "takeaways": [], "concepts": [], "actions": []}

    # 7. Grow-mode extras
    chapters: list = []
    mcqs: list = []

    if mode == "grow":
        try:
            chapters = G.generate_chapters(meta["title"], text)
        except Exception as e:
            print(f"[warn] Chapter generation failed: {e}")
        try:
            chapter_title = chapters[0]["title"] if chapters else ""
            mcqs = G.generate_mcqs(meta["title"], text, chapter_title)
        except Exception as e:
            print(f"[warn] MCQ generation failed: {e}")

    # 8. Coins
    coins_earned = 10
    add_coins(coins_earned, req.user_id)

    # 9. Persist to DB
    record = {
        **meta,
        "mode": mode,
        "transcript": text[:5000],
        "summary": summary_data.get("summary", ""),
        "takeaways": summary_data.get("takeaways", []),
        "concepts": summary_data.get("concepts", []),
        "actions": summary_data.get("actions", []),
        "chapters": chapters,
        "mcqs": mcqs,
        "coins_earned": coins_earned,
    }
    try:
        save_video_record(record, req.user_id)
    except Exception as e:
        print(f"[warn] DB save failed: {e}")

    # 10. Return to frontend
    response = {
        "mode": mode,
        "video_id": video_id,
        "title": meta["title"],
        "thumbnail": meta["thumbnail"],
        "duration": meta["duration"],
        "channel": meta["channel"],
        "summary": summary_data.get("summary", ""),
        "takeaways": summary_data.get("takeaways", []),
        "concepts": summary_data.get("concepts", []),
        "actions": [
            {"id": i + 1, "text": a, "done": False}
            for i, a in enumerate(summary_data.get("actions", []))
        ],
        "coins_earned": coins_earned,
        "transcript_source": transcript_result.get("source", "unknown"),
    }

    if mode == "grow":
        response["chapters"] = chapters
        response["mcqs"] = mcqs
        response["topic"] = (summary_data.get("concepts") or [""])[0]
        response["practice_problems"] = []

    return response