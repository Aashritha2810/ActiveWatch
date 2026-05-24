import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Nav from "../Nav.jsx";
import { verifyAnswer, getCoins, addCoins, addNote, getNotes, addCompletedTopic } from "../api.js";

const LEVEL_COLORS    = { Easy: "#5A7A5C", Medium: "#C9952A", Hard: "#C4622D" };
const PLATFORM_COLORS = { LeetCode: "#F89F1B", HackerRank: "#2EC866", GFG: "#2F8D46" };

export default function GrowMode() {
  const navigate = useNavigate();
  const location = useLocation();

  // Get real video data from navigation state OR sessionStorage fallback
  const raw = location.state?.video
    || (() => { try { return JSON.parse(sessionStorage.getItem("aw_video_result") || "null"); } catch { return null; } })();

  const video = raw || {
    title: "No video loaded",
    chapters: [],
    mcqs: [],
    summary: "Paste a YouTube URL on the home page and click Analyse first.",
    takeaways: [],
    concepts: [],
  };

  // Build chapters from backend data, or empty
  const [chapters, setChapters] = useState(() => {
    const chs = video.chapters || [];
    return chs.map((c, i) => ({ ...c, id: c.id || i + 1, locked: i > 0 }));
  });

  const [activeId, setActiveId]   = useState(chapters[0]?.id || 1);
  const [coins, setCoins]         = useState(getCoins());
  const [coinPop, setCoinPop]     = useState(null);
  const [selected, setSelected]   = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [feedback, setFeedback]   = useState(null);
  const [codeVal, setCodeVal]     = useState("");
  const [codeSubmitted, setCodeSubmitted] = useState(false);
  const [unlockBanner, setUnlockBanner]   = useState(false);
  const [activeTab, setActiveTab] = useState("learn");
  const [notes, setNotes]         = useState(getNotes());

  const chapter = chapters.find(c => c.id === activeId) || chapters[0];

  // Get MCQ for current chapter
  const mcqs   = video.mcqs || [];
  const chIdx  = chapters.findIndex(c => c.id === activeId);
  const mcq    = mcqs[chIdx] || mcqs[0] || null;

  useEffect(() => {
    setSelected(null); setSubmitted(false); setFeedback(null);
    setCodeVal(""); setCodeSubmitted(false);
    setUnlockBanner(false);
  }, [activeId]);

  function popCoins(amount) {
    const updated = addCoins(amount);
    setCoins(updated);
    setCoinPop(`+${amount}`);
    setTimeout(() => setCoinPop(null), 1400);
  }

  async function handleMCQ() {
    if (selected === null || !mcq) return;
    const correctIdx = mcq.options.indexOf(mcq.correct_answer);
    const res = await verifyAnswer({
      question: mcq.question,
      options: mcq.options,
      userAnswer: selected,
      correctAnswer: correctIdx,
    });
    setFeedback(res); setSubmitted(true);
    if (res.correct) { popCoins(50); }
    else {
      const updated = addNote({
        chapter: chapter?.title || "",
        concept: mcq.question,
        explanation: res.feedback,
        correct: mcq.correct_answer,
      });
      setNotes(updated);
    }
    if (res.correct) triggerUnlock();
  }

  function handleCodeSubmit() {
    setCodeSubmitted(true); popCoins(50);
    triggerUnlock();
  }

  function triggerUnlock() {
    if (chapter?.topic) addCompletedTopic(chapter.topic);
    setUnlockBanner(true);
    const nextId = (chapter?.id || 1) + 1;
    setChapters(prev => prev.map(c => c.id === nextId ? { ...c, locked: false } : c));
  }

  if (!raw) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
        <Nav />
        <div style={{ maxWidth: 600, margin: "80px auto", textAlign: "center", padding: "0 24px" }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>🌱</div>
          <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 24, color: "#2C1810", marginBottom: 12 }}>No video loaded</h2>
          <p style={{ color: "#8C7B6B", fontSize: 15, marginBottom: 24 }}>Paste a YouTube tutorial URL on the home page and click Analyse first.</p>
          <button onClick={() => navigate("/")} style={{ background: "#C4622D", border: "none", borderRadius: 10, padding: "12px 24px", color: "white", fontSize: 14, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>Go Home →</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes coinFloat{0%{opacity:1;transform:translateY(0)}100%{opacity:0;transform:translateY(-52px)}}
        @keyframes unlock{0%{opacity:0;transform:scale(0.94)}100%{opacity:1;transform:scale(1)}}
        .aw-chapter-btn:hover{background:#F3EDE3!important;}
        .aw-option:hover{border-color:#C4622D!important;background:#FDF0E8!important;}
        .aw-tab-btn{background:none;border:none;font-family:'DM Sans',sans-serif;font-size:14px;cursor:pointer;padding:8px 18px;border-bottom:2px solid transparent;color:#8C7B6B;transition:all 0.2s;}
        .aw-tab-btn.active{color:#C4622D;border-bottom-color:#C4622D;font-weight:500;}
        .aw-tab-btn:hover{color:#2C1810;}
      `}</style>

      <Nav />

      <div style={{ display: "flex", minHeight: "calc(100vh - 57px)" }}>

        {/* SIDEBAR */}
        <aside style={{ width: 260, flexShrink: 0, borderRight: "1px solid var(--border)", background: "white", padding: "28px 16px", position: "sticky", top: 57, height: "calc(100vh - 57px)", overflowY: "auto" }}>
          <div style={{ fontSize: 10, color: "#B5A898", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 6 }}>Grow Mode</div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 20, lineHeight: 1.4 }}>{video.title}</div>

          {chapters.length === 0 && (
            <p style={{ color: "#B5A898", fontSize: 13, fontStyle: "italic" }}>No chapters generated.</p>
          )}

          {chapters.map(c => (
            <div key={c.id} className="aw-chapter-btn"
              onClick={() => !c.locked && setActiveId(c.id)}
              style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 10px", borderRadius: 10, cursor: c.locked ? "not-allowed" : "pointer", background: c.id === activeId ? "#FDF0E8" : "transparent", borderLeft: `3px solid ${c.id === activeId ? "#C4622D" : "transparent"}`, opacity: c.locked ? 0.45 : 1, transition: "all 0.15s", marginBottom: 4 }}>
              <div style={{ width: 22, height: 22, borderRadius: "50%", flexShrink: 0, background: c.locked ? "#F3EDE3" : c.id < activeId ? "#5A7A5C" : c.id === activeId ? "#FDF0E8" : "#F3EDE3", border: `1.5px solid ${c.locked ? "#E2D9CE" : c.id < activeId ? "#5A7A5C" : c.id === activeId ? "#C4622D" : "#E2D9CE"}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10 }}>
                {c.locked ? "🔒" : c.id < activeId
                  ? <span style={{ color: "white", fontSize: 9 }}>✓</span>
                  : <span style={{ color: c.id === activeId ? "#C4622D" : "#8C7B6B", fontSize: 9, fontFamily: "'DM Mono',monospace" }}>{c.id}</span>}
              </div>
              <div>
                <div style={{ color: c.id === activeId ? "#C4622D" : "#2C1810", fontSize: 13, fontWeight: c.id === activeId ? 500 : 400 }}>{c.title}</div>
                <div style={{ color: "#B5A898", fontSize: 11 }}>{c.duration}</div>
              </div>
            </div>
          ))}

          {notes.length > 0 && (
            <div onClick={() => setActiveTab("notes")} style={{ marginTop: 20, padding: "10px 12px", background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 10, cursor: "pointer" }}>
              <div style={{ fontSize: 12, color: "#C9952A", fontWeight: 500 }}>📝 {notes.length} note{notes.length > 1 ? "s" : ""} to review</div>
            </div>
          )}
        </aside>

        {/* MAIN */}
        <main style={{ flex: 1, padding: "32px 40px", maxWidth: 760 }}>

          {/* Coin pop */}
          <div style={{ position: "relative", display: "inline-block", float: "right", marginBottom: 16 }}>
            <div style={{ background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 20, padding: "5px 14px", fontSize: 13, color: "#C9952A", fontFamily: "'DM Mono',monospace" }}>
              🪙 {coins.toLocaleString()}
            </div>
            {coinPop && (
              <span style={{ position: "absolute", top: -32, left: "50%", transform: "translateX(-50%)", color: "#C9952A", fontWeight: 700, fontSize: 14, animation: "coinFloat 1.4s ease forwards", pointerEvents: "none", whiteSpace: "nowrap" }}>
                {coinPop} 🪙
              </span>
            )}
          </div>

          {/* TABS */}
          <div style={{ display: "flex", borderBottom: "1px solid var(--border)", marginBottom: 28 }}>
            <button className={`aw-tab-btn ${activeTab === "learn" ? "active" : ""}`} onClick={() => setActiveTab("learn")}>Chapter Content</button>
            <button className={`aw-tab-btn ${activeTab === "notes" ? "active" : ""}`} onClick={() => setActiveTab("notes")}>My Notes {notes.length > 0 ? `(${notes.length})` : ""}</button>
          </div>

          {/* NOTES TAB */}
          {activeTab === "notes" && (
            <div style={{ animation: "fadeUp 0.3s ease both" }}>
              <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 500, color: "#2C1810", marginBottom: 6 }}>My Notes</h2>
              <p style={{ color: "#8C7B6B", fontSize: 14, marginBottom: 24 }}>Auto-saved from questions you got wrong.</p>
              {notes.length === 0 ? (
                <div style={{ textAlign: "center", padding: "60px 0", color: "#B5A898" }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, marginBottom: 6 }}>Nothing here yet</div>
                  <div style={{ fontSize: 13 }}>Notes appear when you get a question wrong.</div>
                </div>
              ) : notes.map((note, i) => (
                <div key={note.id || i} style={{ background: "white", border: "1px solid var(--border)", borderLeft: "4px solid #C9952A", borderRadius: 12, padding: 18, marginBottom: 12 }}>
                  <span style={{ fontSize: 11, color: "#C9952A", background: "#FDF5E6", padding: "2px 8px", borderRadius: 20, fontWeight: 500 }}>📖 {note.chapter}</span>
                  <div style={{ color: "#2C1810", fontSize: 14, fontWeight: 500, marginTop: 10, marginBottom: 6 }}>Q: {note.concept}</div>
                  <div style={{ color: "#5A7A5C", fontSize: 13, marginBottom: 6, fontWeight: 500 }}>✓ {note.correct}</div>
                  <div style={{ color: "#8C7B6B", fontSize: 13, lineHeight: 1.6 }}>{note.explanation}</div>
                </div>
              ))}
            </div>
          )}

          {/* LEARN TAB */}
          {activeTab === "learn" && chapter && (
            <>
              <div style={{ marginBottom: 24, animation: "fadeUp 0.4s ease both" }}>
                <div style={{ fontSize: 12, color: "#B5A898", marginBottom: 6 }}>Chapter {chapter.id} of {chapters.length}</div>
                <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 500, color: "#2C1810", margin: "0 0 10px", letterSpacing: "-0.5px" }}>{chapter.title}</h2>
                <span style={{ fontSize: 11, color: "#5A7A5C", background: "#EEF5EE", padding: "3px 10px", borderRadius: 20, fontWeight: 500, border: "1px solid #C2D9C3" }}>🌱 Grow Mode</span>
              </div>

              {/* SUMMARY */}
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 14, padding: 22, marginBottom: 16, animation: "fadeUp 0.4s 0.1s ease both" }}>
                <div style={{ color: "#2C1810", fontSize: 13, fontWeight: 500, marginBottom: 12 }}>📖 Summary</div>
                <p style={{ color: "#5C3D2E", lineHeight: 1.85, fontSize: 14, margin: 0 }}>{chapter.summary || video.summary}</p>
              </div>

              {/* MCQ */}
              {mcq && (
                <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 14, padding: 22, marginBottom: 16, animation: "fadeUp 0.4s 0.15s ease both" }}>
                  <div style={{ color: "#2C1810", fontSize: 13, fontWeight: 500, marginBottom: 14 }}>❓ Check your understanding</div>
                  <p style={{ color: "#2C1810", fontSize: 15, fontWeight: 500, marginBottom: 16, lineHeight: 1.5 }}>{mcq.question}</p>
                  <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
                    {mcq.options.map((opt, i) => {
                      const correctIdx = mcq.options.indexOf(mcq.correct_answer);
                      let bg = "#FAF7F2", border = "#E2D9CE", color = "#5C3D2E";
                      if (submitted) {
                        if (i === correctIdx)   { bg = "#EEF5EE"; border = "#C2D9C3"; color = "#5A7A5C"; }
                        else if (i === selected) { bg = "#FEF0EE"; border = "#F0C4B8"; color = "#A8501F"; }
                      } else if (i === selected) { bg = "#FDF0E8"; border = "#C4622D"; color = "#C4622D"; }
                      return (
                        <div key={i} className={submitted ? "" : "aw-option"}
                          onClick={() => !submitted && setSelected(i)}
                          style={{ padding: "11px 14px", borderRadius: 10, border: `1.5px solid ${border}`, background: bg, cursor: submitted ? "default" : "pointer", display: "flex", gap: 10, alignItems: "center", transition: "all 0.15s" }}>
                          <span style={{ width: 22, height: 22, borderRadius: 6, border: `1.5px solid ${border}`, background: i === selected ? (submitted ? (i === correctIdx ? "#5A7A5C" : "#C4622D") : "#C4622D") : "transparent", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "white", flexShrink: 0 }}>
                            {["A","B","C","D"][i]}
                          </span>
                          <span style={{ color, fontSize: 14 }}>{opt}</span>
                        </div>
                      );
                    })}
                  </div>
                  {!submitted ? (
                    <button onClick={handleMCQ} disabled={selected === null}
                      style={{ background: selected === null ? "#F3EDE3" : "#C4622D", border: "none", borderRadius: 8, padding: "10px 22px", color: selected === null ? "#B5A898" : "white", fontSize: 13, fontWeight: 500, cursor: selected === null ? "not-allowed" : "pointer", fontFamily: "inherit", transition: "all 0.2s" }}>
                      Submit Answer
                    </button>
                  ) : (
                    <div style={{ padding: 14, borderRadius: 10, background: feedback?.correct ? "#EEF5EE" : "#FEF0EE", border: `1px solid ${feedback?.correct ? "#C2D9C3" : "#F0C4B8"}` }}>
                      <div style={{ color: feedback?.correct ? "#5A7A5C" : "#A8501F", fontSize: 13, fontWeight: 600, marginBottom: 6 }}>
                        {feedback?.correct ? "✅ Correct! +50 🪙" : "❌ Not quite"}
                      </div>
                      <div style={{ color: "#5C3D2E", fontSize: 13, lineHeight: 1.6 }}>{mcq.explanation || feedback?.feedback}</div>
                      {!feedback?.correct && <div style={{ color: "#C9952A", fontSize: 12, marginTop: 8, fontStyle: "italic" }}>📝 Saved to your notes</div>}
                    </div>
                  )}
                </div>
              )}

              {/* CODE CHALLENGE */}
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 14, padding: 22, marginBottom: 16, animation: "fadeUp 0.4s 0.2s ease both" }}>
                <div style={{ color: "#2C1810", fontSize: 13, fontWeight: 500, marginBottom: 10 }}>💻 Coding Challenge</div>
                <p style={{ color: "#8C7B6B", fontSize: 13, marginBottom: 14, fontStyle: "italic" }}>Apply what you just learned from this chapter:</p>
                <div style={{ background: "#1A1412", borderRadius: 10, overflow: "hidden", marginBottom: 14 }}>
                  <div style={{ display: "flex", gap: 6, padding: "10px 14px", background: "#231A17", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
                    {["#FF5F57","#FEBC2E","#28C840"].map(c => <div key={c} style={{ width: 11, height: 11, borderRadius: "50%", background: c }} />)}
                    <span style={{ marginLeft: 8, color: "rgba(255,255,255,0.25)", fontSize: 11, fontFamily: "'DM Mono',monospace" }}>solution.js</span>
                  </div>
                  <textarea value={codeVal} onChange={e => setCodeVal(e.target.value)}
                    placeholder={`// Apply what you learned from: ${chapter.title}\n// Write your solution here...`}
                    style={{ width: "100%", background: "transparent", border: "none", color: "#E8D9CC", fontFamily: "'DM Mono',monospace", fontSize: 13, lineHeight: 1.7, padding: 16, resize: "vertical", minHeight: 180, outline: "none", boxSizing: "border-box" }} />
                </div>
                {!codeSubmitted ? (
                  <button onClick={handleCodeSubmit} style={{ background: "#2C1810", border: "none", borderRadius: 8, padding: "10px 22px", color: "white", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>
                    Submit Code
                  </button>
                ) : (
                  <div style={{ padding: 12, borderRadius: 8, background: "#EEF5EE", border: "1px solid #C2D9C3" }}>
                    <div style={{ color: "#5A7A5C", fontSize: 13, fontWeight: 500 }}>✅ Submitted! +50 🪙</div>
                  </div>
                )}
              </div>

              {/* UNLOCK BANNER */}
              {unlockBanner && chapter.id < chapters.length && (
                <div style={{ background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 14, padding: 20, animation: "unlock 0.4s ease both", marginBottom: 16, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <div>
                    <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500 }}>Chapter {chapter.id + 1} unlocked 🎉</div>
                    <div style={{ color: "#8C7B6B", fontSize: 13, marginTop: 3 }}>{chapters[chIdx + 1]?.title}</div>
                  </div>
                  <button onClick={() => setActiveId(chapter.id + 1)} style={{ background: "#5A7A5C", border: "none", borderRadius: 8, padding: "9px 18px", color: "white", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>Continue →</button>
                </div>
              )}

              {unlockBanner && chapter.id === chapters.length && (
                <div style={{ background: "#FDF0E8", border: "1px solid #F0C4A8", borderRadius: 14, padding: 24, animation: "unlock 0.4s ease both", textAlign: "center" }}>
                  <div style={{ fontSize: 36, marginBottom: 10 }}>🏆</div>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, color: "#2C1810", marginBottom: 6 }}>Course complete!</div>
                  <div style={{ color: "#8C7B6B", fontSize: 14, marginBottom: 16 }}>You've finished all chapters.</div>
                  <button onClick={() => navigate("/dashboard")} style={{ background: "#C4622D", border: "none", borderRadius: 8, padding: "10px 22px", color: "white", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit" }}>View Dashboard →</button>
                </div>
              )}
            </>
          )}

          {activeTab === "learn" && chapters.length === 0 && (
            <div style={{ textAlign: "center", padding: "60px 0", color: "#B5A898" }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, marginBottom: 6 }}>No chapters generated</div>
              <div style={{ fontSize: 13 }}>The backend may not have classified this as a Grow video.</div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}