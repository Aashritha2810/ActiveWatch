"""
backend/services/transcript.py
Uses YouTubeTranscriptApi only — no ffmpeg/yt_dlp required.
"""

from youtube_transcript_api import (
    YouTubeTranscriptApi,
    NoTranscriptFound,
    TranscriptsDisabled,
)

PREFERRED_LANGS = ["en", "en-US", "en-GB", "en-IN"]


def _join(snippets) -> str:
    result = []
    for s in snippets:
        if hasattr(s, "text"):
            result.append(s.text.strip())
        elif isinstance(s, dict):
            result.append(s.get("text", "").strip())
    return " ".join(t for t in result if t)


async def get_transcript(video_id: str) -> dict:
    try:
        ytt = YouTubeTranscriptApi()
        transcript_list = ytt.list(video_id)
    except TranscriptsDisabled:
        raise RuntimeError("Transcripts are disabled for this video.")
    except Exception as e:
        raise RuntimeError(f"Could not fetch transcript list: {e}")

    # 1. Try English first
    try:
        transcript = transcript_list.find_transcript(PREFERRED_LANGS)
        fetched = transcript.fetch()
        snippets = fetched.snippets if hasattr(fetched, "snippets") else fetched
        return {
            "text": _join(snippets),
            "language": transcript.language_code,
            "needs_translation": False,
            "source": "captions",
        }
    except NoTranscriptFound:
        pass

    # 2. Try any auto-generated transcript
    try:
        all_codes = [t.language_code for t in transcript_list]
        transcript = transcript_list.find_generated_transcript(all_codes)
        fetched = transcript.fetch()
        snippets = fetched.snippets if hasattr(fetched, "snippets") else fetched
        return {
            "text": _join(snippets),
            "language": transcript.language_code,
            "needs_translation": transcript.language_code not in PREFERRED_LANGS,
            "source": "captions",
        }
    except Exception:
        pass

    # 3. Try any available transcript
    for transcript in transcript_list:
        try:
            fetched = transcript.fetch()
            snippets = fetched.snippets if hasattr(fetched, "snippets") else fetched
            return {
                "text": _join(snippets),
                "language": transcript.language_code,
                "needs_translation": transcript.language_code not in PREFERRED_LANGS,
                "source": "captions",
            }
        except Exception:
            continue

    raise RuntimeError("No transcript available for this video.")