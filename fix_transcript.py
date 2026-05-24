import os

path = r"C:\Aashu's Educational Catalog\CODING\PROJECTS\ACTIVEWATCH\ActiveWatch-main\backend\services\transcript.py"

new_code = '''from youtube_transcript_api import YouTubeTranscriptApi
from youtube_transcript_api._errors import TranscriptsDisabled, NoTranscriptFound


def get_transcript(video_id: str, lang: str = "en") -> dict:
    try:
        api = YouTubeTranscriptApi()
        transcript_list = api.list(video_id)

        # Try requested lang first, then fall back to any available
        try:
            transcript = transcript_list.find_transcript([lang])
        except NoTranscriptFound:
            transcript = transcript_list.find_transcript(
                [t.language_code for t in transcript_list]
            )

        fetched = transcript.fetch()
        full_text = " ".join([entry.text for entry in fetched])

        return {
            "video_id": video_id,
            "language": transcript.language_code,
            "transcript": full_text,
            "segments": [
                {"start": entry.start, "duration": entry.duration, "text": entry.text}
                for entry in fetched
            ],
        }

    except TranscriptsDisabled:
        return {"error": "Transcripts are disabled for this video."}
    except NoTranscriptFound:
        return {"error": f"No transcript found for video {video_id}."}
    except Exception as e:
        return {"error": str(e)}
'''

os.makedirs(os.path.dirname(path), exist_ok=True)
with open(path, "w", encoding="utf-8") as f:
    f.write(new_code)

print("✅ transcript.py written successfully!")

# Verify
with open(path, "r") as f:
    content = f.read()
print("First 100 chars:", content[:100])