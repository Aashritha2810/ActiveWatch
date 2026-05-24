"""routers/collect.py — /save-moment, /shelves, /resurface"""
from fastapi import APIRouter
from pydantic import BaseModel
from database import save_moment, get_moments, get_resurface_candidate

router = APIRouter()

class MomentRequest(BaseModel):
    video_id: str
    timestamp: str = ""
    note: str = ""
    collection: str = "General"
    user_id: str = "default"

@router.post("/save-moment")
def save_moment_endpoint(req: MomentRequest):
    try:
        save_moment(req.video_id, req.timestamp, req.note, req.collection, req.user_id)
        return {"saved": True, "coins_earned": 5}
    except Exception as e:
        return {"saved": False, "error": str(e)}

@router.get("/shelves")
def shelves(user_id: str = "default", video_id: str = ""):
    try:
        moments = get_moments(user_id, video_id or None)
        return {"shelves": moments, "total": len(moments)}
    except Exception as e:
        return {"shelves": [], "total": 0}

@router.get("/resurface")
def resurface(user_id: str = "default"):
    try:
        moment = get_resurface_candidate(user_id)
        return {"moment": moment}
    except Exception as e:
        return {"moment": None}