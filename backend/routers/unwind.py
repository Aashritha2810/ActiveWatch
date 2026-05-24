"""routers/unwind.py — /log-watch, /digest, /mood-queue"""
from fastapi import APIRouter
from pydantic import BaseModel
from database import add_coins, get_video_history

router = APIRouter()

class WatchRequest(BaseModel):
    video_id: str
    title: str = ""
    minutes_watched: int = 0
    user_id: str = "default"

class DigestRequest(BaseModel):
    user_id: str = "default"

@router.post("/log-watch")
def log_watch(req: WatchRequest):
    try:
        coins = 10 if req.minutes_watched >= 5 else 0
        if coins:
            add_coins(coins, req.user_id)
        return {"logged": True, "coins_earned": coins}
    except Exception as e:
        return {"logged": False, "error": str(e)}

@router.get("/digest")
def digest(user_id: str = "default"):
    try:
        from services import gemini as G
        history = get_video_history(user_id, limit=10)
        titles = [v["title"] for v in history if v.get("title")]
        if titles:
            return G.generate_digest(titles)
    except Exception:
        pass
    return {"headline": "A good week of watching",
            "reflection": "You explored a mix of learning and winding down.",
            "minutes_well_spent": "Every intentional minute counts."}

@router.post("/mood-queue")
def mood_queue(mood: str = "tired"):
    queues = {
        "tired": [{"title": "Relaxing Lo-fi Coding Session", "duration": "30 min"}],
        "laugh": [{"title": "Dev Memes Explained",            "duration": "12 min"}],
        "inspo": [{"title": "From Bootcamp to Staff Engineer","duration": "22 min"}],
    }
    return {"mood": mood, "queue": queues.get(mood, queues["tired"])}