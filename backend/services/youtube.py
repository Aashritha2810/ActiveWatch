"""
backend/services/youtube.py
Fetch video metadata via YouTube Data API v3.
"""

import os
import re
from googleapiclient.discovery import build

YOUTUBE_API_KEY = os.getenv("YOUTUBE_API_KEY")


def extract_video_id(url: str) -> str:
    """Extract video ID from any YouTube URL format."""
    patterns = [
        r"(?:v=)([A-Za-z0-9_-]{11})",
        r"(?:youtu\.be/)([A-Za-z0-9_-]{11})",
        r"(?:embed/)([A-Za-z0-9_-]{11})",
        r"(?:shorts/)([A-Za-z0-9_-]{11})",
    ]
    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            return match.group(1)
    raise ValueError(f"Could not extract video ID from URL: {url}")


def _parse_duration(iso_duration: str) -> str:
    """Convert ISO 8601 duration (PT1H12M34S) to human-readable (1h 12m)."""
    match = re.match(
        r"PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?", iso_duration or ""
    )
    if not match:
        return "Unknown"
    hours, minutes, seconds = (int(x or 0) for x in match.groups())
    if hours:
        return f"{hours}h {minutes}m"
    if minutes:
        return f"{minutes}m {seconds}s" if seconds else f"{minutes}m"
    return f"{seconds}s"


def get_video_metadata(video_id: str) -> dict:
    """
    Returns:
    {
        "video_id": str,
        "title": str,
        "thumbnail": str,
        "duration": str,      # e.g. "1h 12m"
        "channel": str,
        "description": str,
        "view_count": int,
    }
    Raises RuntimeError if video not found or API key missing.
    """
    if not YOUTUBE_API_KEY:
        raise RuntimeError("YOUTUBE_API_KEY not set in .env")

    youtube = build("youtube", "v3", developerKey=YOUTUBE_API_KEY)

    response = (
        youtube.videos()
        .list(part="snippet,contentDetails,statistics", id=video_id)
        .execute()
    )

    items = response.get("items", [])
    if not items:
        raise RuntimeError(f"Video not found: {video_id}")

    item = items[0]
    snippet = item.get("snippet", {})
    details = item.get("contentDetails", {})
    stats   = item.get("statistics", {})

    # Best available thumbnail (high > medium > default)
    thumbs = snippet.get("thumbnails", {})
    thumbnail = (
        thumbs.get("maxres", {}).get("url")
        or thumbs.get("high", {}).get("url")
        or thumbs.get("medium", {}).get("url")
        or thumbs.get("default", {}).get("url")
        or ""
    )

    return {
        "video_id":    video_id,
        "title":       snippet.get("title", "Untitled"),
        "thumbnail":   thumbnail,
        "duration":    _parse_duration(details.get("duration", "")),
        "channel":     snippet.get("channelTitle", "Unknown"),
        "description": snippet.get("description", "")[:1000],  # cap length
        "view_count":  int(stats.get("viewCount", 0)),
    }