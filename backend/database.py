"""
backend/database.py
SQLite database — 5 tables:
  users, knowledge_nodes, knowledge_edges, collect_moments, video_history
"""

import sqlite3
import os
from contextlib import contextmanager

DB_PATH = os.path.join(os.path.dirname(__file__), "activewatch.db")


def get_connection():
    conn = sqlite3.connect(DB_PATH, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


@contextmanager
def db():
    conn = get_connection()
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()


def init_db():
    with db() as conn:
        conn.executescript("""
        -- ── users ────────────────────────────────────────────────────────────
        CREATE TABLE IF NOT EXISTS users (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     TEXT    UNIQUE NOT NULL DEFAULT 'default',
            coins       INTEGER NOT NULL DEFAULT 0,
            streak      INTEGER NOT NULL DEFAULT 0,
            last_active TEXT,                          -- ISO date string
            created_at  TEXT    DEFAULT (datetime('now'))
        );

        -- Seed a default user so we never have to check for existence
        INSERT OR IGNORE INTO users (user_id, coins, streak)
        VALUES ('default', 120, 7);

        -- ── video_history ─────────────────────────────────────────────────────
        CREATE TABLE IF NOT EXISTS video_history (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     TEXT    NOT NULL DEFAULT 'default',
            video_id    TEXT    NOT NULL,
            title       TEXT,
            mode        TEXT    CHECK(mode IN ('grow','collect','unwind')),
            thumbnail   TEXT,
            duration    TEXT,
            channel     TEXT,
            transcript  TEXT,
            summary     TEXT,
            chapters    TEXT,   -- JSON string
            mcqs        TEXT,   -- JSON string
            concepts    TEXT,   -- JSON string (list of strings)
            takeaways   TEXT,   -- JSON string
            actions     TEXT,   -- JSON string
            coins_earned INTEGER DEFAULT 0,
            completed   INTEGER DEFAULT 0,   -- 0/1 boolean
            watched_at  TEXT    DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );

        -- ── knowledge_nodes ───────────────────────────────────────────────────
        CREATE TABLE IF NOT EXISTS knowledge_nodes (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     TEXT    NOT NULL DEFAULT 'default',
            node_id     TEXT    NOT NULL,               -- e.g. "useState"
            label       TEXT    NOT NULL,
            topic       TEXT,                           -- e.g. "react"
            completed   INTEGER DEFAULT 0,
            completed_at TEXT,
            UNIQUE(user_id, node_id),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );

        -- ── knowledge_edges ───────────────────────────────────────────────────
        CREATE TABLE IF NOT EXISTS knowledge_edges (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     TEXT    NOT NULL DEFAULT 'default',
            source      TEXT    NOT NULL,
            target      TEXT    NOT NULL,
            UNIQUE(user_id, source, target),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );

        -- ── collect_moments ───────────────────────────────────────────────────
        CREATE TABLE IF NOT EXISTS collect_moments (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     TEXT    NOT NULL DEFAULT 'default',
            video_id    TEXT    NOT NULL,
            timestamp   TEXT,                           -- e.g. "4:22"
            note        TEXT,
            collection  TEXT    DEFAULT 'General',
            resurfaced  INTEGER DEFAULT 0,
            saved_at    TEXT    DEFAULT (datetime('now')),
            FOREIGN KEY (user_id) REFERENCES users(user_id)
        );
        """)
    print(f"[DB] Initialised → {DB_PATH}")


# ── Coin helpers ──────────────────────────────────────────────────────────────

def get_coins(user_id: str = "default") -> int:
    with db() as conn:
        row = conn.execute("SELECT coins FROM users WHERE user_id=?", (user_id,)).fetchone()
        return row["coins"] if row else 0


def add_coins(amount: int, user_id: str = "default") -> int:
    with db() as conn:
        conn.execute(
            "UPDATE users SET coins = coins + ? WHERE user_id = ?",
            (amount, user_id),
        )
        row = conn.execute("SELECT coins FROM users WHERE user_id=?", (user_id,)).fetchone()
        return row["coins"] if row else amount


def get_streak(user_id: str = "default") -> int:
    with db() as conn:
        row = conn.execute("SELECT streak FROM users WHERE user_id=?", (user_id,)).fetchone()
        return row["streak"] if row else 0


# ── Video history helpers ─────────────────────────────────────────────────────

def save_video_record(data: dict, user_id: str = "default"):
    import json
    with db() as conn:
        conn.execute("""
            INSERT INTO video_history
              (user_id, video_id, title, mode, thumbnail, duration, channel,
               transcript, summary, chapters, mcqs, concepts, takeaways, actions, coins_earned)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
        """, (
            user_id,
            data.get("video_id"),
            data.get("title"),
            data.get("mode"),
            data.get("thumbnail"),
            data.get("duration"),
            data.get("channel"),
            data.get("transcript", ""),
            data.get("summary", ""),
            json.dumps(data.get("chapters", [])),
            json.dumps(data.get("mcqs", [])),
            json.dumps(data.get("concepts", [])),
            json.dumps(data.get("takeaways", [])),
            json.dumps(data.get("actions", [])),
            data.get("coins_earned", 0),
        ))


def get_video_history(user_id: str = "default", limit: int = 20) -> list:
    import json
    with db() as conn:
        rows = conn.execute(
            "SELECT * FROM video_history WHERE user_id=? ORDER BY watched_at DESC LIMIT ?",
            (user_id, limit),
        ).fetchall()
    result = []
    for row in rows:
        d = dict(row)
        for field in ("chapters", "mcqs", "concepts", "takeaways", "actions"):
            try:
                d[field] = json.loads(d[field] or "[]")
            except Exception:
                d[field] = []
        result.append(d)
    return result


# ── Collect moments helpers ───────────────────────────────────────────────────

def save_moment(video_id: str, timestamp: str, note: str,
                collection: str = "General", user_id: str = "default"):
    with db() as conn:
        conn.execute(
            "INSERT INTO collect_moments (user_id, video_id, timestamp, note, collection) VALUES (?,?,?,?,?)",
            (user_id, video_id, timestamp, note, collection),
        )


def get_moments(user_id: str = "default", video_id: str | None = None) -> list:
    with db() as conn:
        if video_id:
            rows = conn.execute(
                "SELECT * FROM collect_moments WHERE user_id=? AND video_id=? ORDER BY saved_at DESC",
                (user_id, video_id),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM collect_moments WHERE user_id=? ORDER BY saved_at DESC",
                (user_id,),
            ).fetchall()
    return [dict(r) for r in rows]


def get_resurface_candidate(user_id: str = "default") -> dict | None:
    """Return an old moment the user hasn't seen recently."""
    with db() as conn:
        row = conn.execute("""
            SELECT * FROM collect_moments
            WHERE user_id=? AND resurfaced=0
            ORDER BY saved_at ASC
            LIMIT 1
        """, (user_id,)).fetchone()
        if row:
            conn.execute(
                "UPDATE collect_moments SET resurfaced=1 WHERE id=?", (row["id"],)
            )
    return dict(row) if row else None


# ── Knowledge graph helpers ───────────────────────────────────────────────────

def mark_node_complete(node_id: str, label: str,
                       topic: str = "general", user_id: str = "default"):
    with db() as conn:
        conn.execute("""
            INSERT INTO knowledge_nodes (user_id, node_id, label, topic, completed, completed_at)
            VALUES (?,?,?,?,1, datetime('now'))
            ON CONFLICT(user_id, node_id) DO UPDATE SET completed=1, completed_at=datetime('now')
        """, (user_id, node_id, label, topic))


def get_completed_nodes(user_id: str = "default") -> list[str]:
    with db() as conn:
        rows = conn.execute(
            "SELECT node_id FROM knowledge_nodes WHERE user_id=? AND completed=1",
            (user_id,),
        ).fetchall()
    return [r["node_id"] for r in rows]