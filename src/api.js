// src/api.js  — ActiveWatch frontend API client
// Tries real backend first; falls back to mock if server is offline.

const BASE = "http://localhost:8000";

async function callBackend(endpoint, body, mockFn, method = "POST") {
  try {
    const options = {
      method,
      headers: { "Content-Type": "application/json" },
    };
    if (body !== undefined && method !== "GET") {
      options.body = JSON.stringify(body);
    }

    const url = method === "GET" && body
      ? `${BASE}${endpoint}?${new URLSearchParams(body)}`
      : `${BASE}${endpoint}`;

    const res = await fetch(url, options);
    if (!res.ok) throw new Error(`Backend error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.warn(`[ActiveWatch] Backend offline — using mock for ${endpoint}`);
    console.error(`[ActiveWatch] Actual error:`, err.message);
    return mockFn(body);
  }
}

// ── /save  (main pipeline) ────────────────────────────────────────────────────

export async function saveVideo(url) {
  return callBackend("/save", { url }, () => {
    const mocks = [
      {
        mode: "grow",
        title: "React Hooks Full Course",
        video_id: "abc123",
        thumbnail: "",
        duration: "1h 4m",
        channel: "Traversy Media",
        summary: "A comprehensive walkthrough of all major React hooks with practical examples.",
        takeaways: [
          "useState is the foundation of all local state in React.",
          "useEffect replaces componentDidMount, didUpdate, and willUnmount.",
          "Custom hooks let you extract and reuse stateful logic.",
          "useMemo and useCallback prevent unnecessary re-renders.",
        ],
        concepts: ["useState", "useEffect", "Custom Hooks"],
        actions: [
          { id: 1, text: "Build a counter with useState", done: false },
          { id: 2, text: "Fetch data with useEffect", done: false },
          { id: 3, text: "Extract a useFetch custom hook", done: false },
        ],
        chapters: [
          { id: 1, title: "useState & useEffect", duration: "12 min", locked: false },
          { id: 2, title: "useContext & useRef",  duration: "14 min", locked: true  },
          { id: 3, title: "Custom Hooks",          duration: "18 min", locked: true  },
          { id: 4, title: "Performance Hooks",     duration: "20 min", locked: true  },
        ],
        coins_earned: 10,
        topic: "useState",
        practice_problems: [],
      },
      {
        mode: "collect",
        title: "How to Build Deep Work Habits — Cal Newport",
        video_id: "def456",
        thumbnail: "",
        duration: "1h 12m",
        channel: "Cal Newport",
        summary: "Newport argues deep focus is the defining skill of knowledge workers and explains how to cultivate it deliberately.",
        takeaways: [
          "Deep work is cognitively demanding work done without distraction.",
          "Schedule focus blocks like meetings — protect them fiercely.",
          "Boredom is training. Resist the urge to reach for your phone.",
          "Email feels productive but rarely creates real value.",
        ],
        concepts: ["deep work", "attention management", "focus blocks"],
        actions: [
          { id: 1, text: "Block 2 hours of deep work tomorrow morning", done: false },
          { id: 2, text: "Turn off all notifications during your next focus block", done: false },
          { id: 3, text: "Pick ONE cognitively demanding task for this week", done: false },
        ],
        coins_earned: 10,
      },
      {
        mode: "unwind",
        title: "A Day in My Life as a Developer",
        video_id: "ghi789",
        thumbnail: "",
        duration: "18 min",
        channel: "TechVlogger",
        summary: "A relaxed vlog following a day in the life of a full-stack developer.",
        takeaways: [],
        concepts: [],
        actions: [],
        coins_earned: 10,
      },
    ];
    return mocks[Math.floor(Math.random() * mocks.length)];
  });
}

// ── /verify-answer ────────────────────────────────────────────────────────────

export async function verifyAnswer({ question, options, userAnswer, correctAnswer }) {
  return callBackend(
    "/verify-answer",
    { question, options, userAnswer, correctAnswer },
    ({ userAnswer, correctAnswer }) => {
      const isCorrect = userAnswer === correctAnswer;
      return {
        correct: isCorrect,
        coins_earned: isCorrect ? 50 : 0,
        feedback: isCorrect
          ? "Great job! That is correct. Make sure you understand why before moving on."
          : "Not quite. Review the chapter summary and look at the correct answer highlighted above.",
        note: isCorrect
          ? null
          : {
              concept: "Review needed",
              explanation: "Re-read the chapter summary and focus on the correct answer.",
            },
      };
    }
  );
}

// ── /skip-check ───────────────────────────────────────────────────────────────

export async function skipCheck({ chapter_summary, user_answer, chapter_topic }) {
  return callBackend(
    "/skip-check",
    { chapter_summary, user_answer, chapter_topic },
    ({ user_answer }) => {
      const passed = user_answer && user_answer.trim().length > 20;
      return {
        can_skip: passed,
        confidence: passed ? 0.8 : 0.3,
        feedback: passed
          ? "Looks like you know your stuff! Chapter skipped."
          : "Give a bit more detail — show you understand the core idea.",
        coins_earned: passed ? 30 : 0,
      };
    }
  );
}

// ── /challenge ────────────────────────────────────────────────────────────────

export async function getChallenge({ title, concepts }) {
  return callBackend("/challenge", { title, concepts }, () => ({
    title: "Build It in 72 Hours",
    description: "Apply what you just learned by building a small working project from scratch.",
    steps: [
      "Pick the simplest version of the idea you can build in a day.",
      "Set a timer and start — no tutorials, no searching.",
      "Deploy or share it somewhere, even just a GitHub repo.",
      "Write one paragraph about what you learned.",
    ],
    success_criteria: "A working project you built yourself, no matter how small.",
    coins_reward: 200,
  }));
}

// ── /save-moment ──────────────────────────────────────────────────────────────

export async function saveMoment({ video_id, timestamp, note, collection }) {
  return callBackend(
    "/save-moment",
    { video_id, timestamp, note, collection },
    () => ({ saved: true, coins_earned: 5 })
  );
}

// ── /shelves ──────────────────────────────────────────────────────────────────

export async function getShelves(video_id) {
  return callBackend(
    "/shelves",
    video_id ? { video_id } : undefined,
    () => ({ shelves: [], total: 0 }),
    "GET"
  );
}

// ── /resurface ────────────────────────────────────────────────────────────────

export async function resurface() {
  return callBackend("/resurface", undefined, () => ({ moment: null }), "GET");
}

// ── /log-watch ────────────────────────────────────────────────────────────────

export async function logWatch({ video_id, title, minutes_watched }) {
  return callBackend(
    "/log-watch",
    { video_id, title, minutes_watched },
    () => ({ logged: true, coins_earned: minutes_watched >= 5 ? 10 : 0 })
  );
}

// ── /digest ───────────────────────────────────────────────────────────────────

export async function getDigest() {
  return callBackend("/digest", undefined, () => ({
    headline: "A good week of watching",
    reflection: "You explored a mix of learning and winding down. That balance matters.",
    minutes_well_spent: "Every minute you spent watching intentionally counts.",
  }), "GET");
}

// ── /mood-queue ───────────────────────────────────────────────────────────────

export async function getMoodQueue(mood) {
  return callBackend("/mood-queue", { mood }, ({ mood }) => {
    const queues = {
      tired:  [{ title: "Relaxing Lo-fi Coding Session", duration: "30 min" }],
      laugh:  [{ title: "Dev Memes Explained",           duration: "12 min" }],
      inspo:  [{ title: "From Bootcamp to Staff Engineer", duration: "22 min" }],
    };
    return { mood, queue: queues[mood] || queues.tired };
  });
}

// ── /gap-detection ────────────────────────────────────────────────────────────

export async function getGapDetection(current_topic) {
  return callBackend(
    "/gap-detection",
    { current_topic },
    () => ({ gaps: [], prerequisites: [], ready: true }),
    "GET"
  );
}

// ── /streak ───────────────────────────────────────────────────────────────────

export async function getStreak() {
  return callBackend("/streak", undefined, () => ({
    streak: parseInt(localStorage.getItem("aw_streak") || "7", 10),
    coins:  parseInt(localStorage.getItem("aw_coins")  || "120", 10),
  }), "GET");
}

// ── /health ───────────────────────────────────────────────────────────────────

export async function checkHealth() {
  return callBackend("/health", undefined, () => ({ status: "mock" }), "GET");
}

// ── Local state helpers (coins / notes / topics) ──────────────────────────────
// These stay client-side; backend is the source of truth for real sessions.

export function getCoins() {
  return parseInt(localStorage.getItem("aw_coins") || "120", 10);
}
export function addCoins(amount) {
  const updated = getCoins() + amount;
  localStorage.setItem("aw_coins", String(updated));
  return updated;
}
export function getStreakLocal() {
  return parseInt(localStorage.getItem("aw_streak") || "7", 10);
}
export function getNotes() {
  try { return JSON.parse(localStorage.getItem("aw_notes") || "[]"); } catch { return []; }
}
export function addNote(note) {
  const notes = getNotes();
  notes.push({ id: Date.now(), ...note });
  localStorage.setItem("aw_notes", JSON.stringify(notes));
  return notes;
}
export function getCompletedTopics() {
  try {
    return JSON.parse(localStorage.getItem("aw_completed_topics") || '["useState","useEffect"]');
  } catch { return []; }
}
export function addCompletedTopic(topic) {
  const topics = getCompletedTopics();
  if (!topics.includes(topic)) {
    topics.push(topic);
    localStorage.setItem("aw_completed_topics", JSON.stringify(topics));
  }
  return topics;
}