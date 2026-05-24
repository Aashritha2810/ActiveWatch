"""routers/grow.py — /challenge, /skip-check, /verify-answer, /gap-detection"""
from fastapi import APIRouter
from pydantic import BaseModel
from services import gemini as G

router = APIRouter()

class SkipRequest(BaseModel):
    chapter_summary: str
    user_answer: str
    chapter_topic: str = ""

class VerifyRequest(BaseModel):
    question: str
    options: list[str]
    userAnswer: int
    correctAnswer: int

class ChallengeRequest(BaseModel):
    title: str
    concepts: list[str] = []

class GapRequest(BaseModel):
    current_topic: str

@router.post("/skip-check")
def skip_check(req: SkipRequest):
    try:
        return G.check_skip_eligibility(req.chapter_summary, req.user_answer)
    except Exception as e:
        passed = len(req.user_answer.strip()) > 20
        return {"can_skip": passed, "confidence": 0.7 if passed else 0.2,
                "feedback": "Looks good!" if passed else "Give a bit more detail.", "coins_earned": 30 if passed else 0}

@router.post("/verify-answer")
def verify_answer(req: VerifyRequest):
    try:
        return G.verify_answer(req.question, req.options, req.userAnswer, req.correctAnswer)
    except Exception as e:
        correct = req.userAnswer == req.correctAnswer
        return {"correct": correct, "coins_earned": 50 if correct else 0,
                "feedback": "Correct!" if correct else "Not quite — review the summary.", "note": None}

@router.post("/challenge")
def challenge(req: ChallengeRequest):
    try:
        return G.generate_challenge(req.title, req.concepts)
    except Exception as e:
        return {"title": "Build it in 72 hours", "description": "Apply what you learned.",
                "steps": ["Start simple", "Build it", "Share it"], "success_criteria": "A working project.", "coins_reward": 200}

@router.get("/gap-detection")
def gap_detection(current_topic: str = ""):
    try:
        from database import get_completed_nodes
        completed = get_completed_nodes()
        return G.detect_knowledge_gaps(completed, current_topic)
    except Exception as e:
        return {"gaps": [], "prerequisites": [], "ready": True}