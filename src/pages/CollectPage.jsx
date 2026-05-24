import { useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Nav from "../Nav.jsx";
import { saveMoment } from "../api.js";

export default function CollectPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const raw = location.state?.video
    || (() => { try { return JSON.parse(sessionStorage.getItem("aw_video_result") || "null"); } catch { return null; } })();

  const video = raw || {
    title: "No video loaded",
    duration: "",
    summary: "Paste a YouTube URL on the home page and click Analyse first.",
    takeaways: [],
    actions: [],
    concepts: [],
  };

  const [actions, setActions] = useState(
    (video.actions || []).map((a, i) =>
      typeof a === "string" ? { id: i + 1, text: a, done: false } : { ...a, done: false }
    )
  );

  const [moments, setMoments] = useState([]);
  const [saving, setSaving]   = useState(false);
  const [saved, setSaved]     = useState(false);
  const [noteInput, setNoteInput] = useState("");

  const doneCount = actions.filter(a => a.done).length;

  const CONCEPT_COLORS = [
    { bg: "#FDF0E8", border: "#F0C4A8", text: "#C4622D" },
    { bg: "#EEF5EE", border: "#C2D9C3", text: "#5A7A5C" },
    { bg: "#FDF5E6", border: "#E8D098", text: "#C9952A" },
    { bg: "#F0EEF9", border: "#C9C2F0", text: "#7C6FCD" },
  ];

  async function tapSave() {
    if (!noteInput.trim() && !raw) return;
    setSaving(true);
    try {
      await saveMoment({
        video_id: video.video_id || "unknown",
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        note: noteInput.trim() || "Saved moment",
        collection: "General",
      });
      setMoments(prev => [{
        id: prev.length + 1,
        ts: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        note: noteInput.trim() || "Saved moment",
        collection: "General",
      }, ...prev]);
      setNoteInput("");
    } catch { /* fallback already in api.js */ }
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  }

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes popIn{from{opacity:0;transform:scale(0.88)}to{opacity:1;transform:scale(1)}}
        .aw-action-row:hover{background:#F3EDE3!important;}
        .aw-moment-card:hover{border-color:#C4622D!important;transform:translateY(-2px);}
        .aw-takeaway-card:hover{border-color:#C4622D!important;transform:translateY(-1px);}
      `}</style>

      <Nav />

      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "32px 40px" }}>

        {/* ── HEADER ────────────────────────────────────────────── */}
        <div style={{ marginBottom: 28, animation: "fadeUp 0.4s ease both" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
            <span style={{ fontSize: 11, color: "#C4622D", background: "#FDF0E8", padding: "3px 12px", borderRadius: 20, fontWeight: 600, border: "1px solid #F0C4A8", letterSpacing: "0.04em", textTransform: "uppercase" }}>📌 Collect Mode</span>
            {video.duration && <span style={{ color: "#B5A898", fontSize: 13 }}>{video.duration}</span>}
          </div>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 500, color: "#2C1810", margin: "0 0 4px", letterSpacing: "-0.3px" }}>{video.title}</h1>
          {video.channel && <p style={{ color: "#8C7B6B", fontSize: 13, margin: 0, fontStyle: "italic" }}>{video.channel}</p>}

          {!raw && (
            <div style={{ background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 10, padding: "10px 16px", marginTop: 12 }}>
              <span style={{ color: "#C9952A", fontSize: 13 }}>⚠️ No video loaded — </span>
              <button onClick={() => navigate("/")} style={{ background: "none", border: "none", color: "#C4622D", fontSize: 13, cursor: "pointer", fontFamily: "inherit", textDecoration: "underline" }}>go home and analyse a video first</button>
            </div>
          )}
        </div>

        <div style={{ display: "flex", gap: 20, alignItems: "flex-start" }}>

          {/* ── LEFT COLUMN ─────────────────────────────────────── */}
          <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 18 }}>

            {/* SUMMARY CARD — visual, not a wall of text */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, overflow: "hidden", animation: "fadeUp 0.4s 0.06s ease both" }}>
              <div style={{ background: "linear-gradient(135deg, #FDF0E8 0%, #FAF7F2 100%)", padding: "18px 22px 14px", borderBottom: "1px solid var(--border)" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 18 }}>🤖</span>
                  <span style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500 }}>Summary</span>
                </div>
              </div>
              <div style={{ padding: "16px 22px" }}>
                <p style={{ color: "#5C3D2E", lineHeight: 1.85, fontSize: 14, margin: 0 }}>{video.summary}</p>
              </div>
            </div>

            {/* KEY TAKEAWAYS — visual cards, not a list */}
            {video.takeaways?.length > 0 && (
              <div style={{ animation: "fadeUp 0.4s 0.1s ease both" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500 }}>💡 Key Takeaways</span>
                  <span style={{ fontSize: 11, color: "#B5A898", background: "#F3EDE3", padding: "2px 8px", borderRadius: 20, fontFamily: "'DM Mono',monospace" }}>{video.takeaways.length}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 10 }}>
                  {video.takeaways.map((t, i) => {
                    const col = CONCEPT_COLORS[i % CONCEPT_COLORS.length];
                    return (
                      <div key={i} className="aw-takeaway-card"
                        style={{ background: col.bg, border: `1px solid ${col.border}`, borderRadius: 14, padding: "16px 16px 14px", transition: "all 0.2s", cursor: "default" }}>
                        <div style={{ width: 26, height: 26, borderRadius: 8, background: "rgba(255,255,255,0.7)", border: `1px solid ${col.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, color: col.text, fontFamily: "'DM Mono',monospace", fontWeight: 700, marginBottom: 10 }}>{i + 1}</div>
                        <p style={{ color: "#2C1810", fontSize: 13, lineHeight: 1.65, margin: 0 }}>{t}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CONCEPTS */}
            {video.concepts?.length > 0 && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s 0.14s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 14 }}>🧠 Core Concepts</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {video.concepts.map((c, i) => {
                    const col = CONCEPT_COLORS[i % CONCEPT_COLORS.length];
                    return (
                      <span key={i} style={{ background: col.bg, border: `1px solid ${col.border}`, color: col.text, padding: "6px 14px", borderRadius: 20, fontSize: 13, fontWeight: 500 }}>{c}</span>
                    );
                  })}
                </div>
              </div>
            )}

            {/* SAVED MOMENTS */}
            {moments.length > 0 && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s ease both" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500 }}>📚 Saved Moments</div>
                  <span style={{ fontSize: 12, color: "#5A7A5C", background: "#EEF5EE", padding: "2px 8px", borderRadius: 20, border: "1px solid #C2D9C3", fontFamily: "'DM Mono',monospace" }}>{moments.length}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
                  {moments.map(m => (
                    <div key={m.id} className="aw-moment-card"
                      style={{ background: "#FAF7F2", border: "1px solid #E2D9CE", borderRadius: 12, overflow: "hidden", transition: "all 0.2s", cursor: "pointer", animation: "popIn 0.3s ease both" }}>
                      <div style={{ height: 60, background: "linear-gradient(135deg, #FDF0E8 0%, #EEF5EE 100%)", display: "flex", alignItems: "center", justifyContent: "center", position: "relative" }}>
                        <span style={{ fontSize: 20 }}>📌</span>
                        <span style={{ position: "absolute", bottom: 5, right: 7, fontSize: 10, color: "#8C7B6B", background: "rgba(255,255,255,0.85)", padding: "1px 6px", borderRadius: 6, fontFamily: "'DM Mono',monospace" }}>{m.ts}</span>
                      </div>
                      <div style={{ padding: "10px 12px" }}>
                        <p style={{ color: "#2C1810", fontSize: 12, lineHeight: 1.5, margin: "0 0 6px" }}>{m.note}</p>
                        <span style={{ fontSize: 10, color: "#C4622D", background: "#FDF0E8", padding: "1px 7px", borderRadius: 10 }}>{m.collection}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ── RIGHT SIDEBAR ────────────────────────────────────── */}
          <div style={{ width: 280, flexShrink: 0, display: "flex", flexDirection: "column", gap: 14 }}>

            {/* SAVE A MOMENT */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 20, position: "sticky", top: 80, animation: "fadeUp 0.4s 0.08s ease both" }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 12 }}>📌 Save a Moment</div>
              <textarea
                value={noteInput}
                onChange={e => setNoteInput(e.target.value)}
                placeholder="What stood out to you?"
                rows={3}
                style={{ width: "100%", background: "#FAF7F2", border: "1.5px solid #E2D9CE", borderRadius: 10, padding: "10px 12px", color: "#2C1810", fontSize: 13, fontFamily: "'DM Sans', sans-serif", resize: "none", outline: "none", boxSizing: "border-box", lineHeight: 1.6, marginBottom: 10, transition: "border-color 0.2s" }}
                onFocus={e => e.target.style.borderColor = "#C4622D"}
                onBlur={e => e.target.style.borderColor = "#E2D9CE"}
              />
              <button onClick={tapSave} disabled={saving}
                style={{ width: "100%", background: saved ? "#EEF5EE" : "#C4622D", border: `1px solid ${saved ? "#C2D9C3" : "#C4622D"}`, borderRadius: 8, padding: "10px 0", color: saved ? "#5A7A5C" : "white", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", transition: "all 0.2s", display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                {saving
                  ? <><span style={{ width: 11, height: 11, border: "2px solid rgba(255,255,255,0.4)", borderTopColor: "white", borderRadius: "50%", animation: "spin 0.7s linear infinite", display: "inline-block" }} /> Saving…</>
                  : saved ? "✅ Saved!" : "📌 Save this moment"}
              </button>
            </div>

            {/* ACTION ITEMS */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 20, animation: "fadeUp 0.4s 0.12s ease both" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500 }}>✅ Actions</div>
                {actions.length > 0 && (
                  <span style={{ fontSize: 12, color: "#5A7A5C", fontFamily: "'DM Mono',monospace", background: "#EEF5EE", padding: "2px 8px", borderRadius: 20, border: "1px solid #C2D9C3" }}>{doneCount}/{actions.length}</span>
                )}
              </div>

              {actions.length === 0 ? (
                <p style={{ color: "#B5A898", fontSize: 13, fontStyle: "italic" }}>No action items for this video.</p>
              ) : (
                <>
                  <div style={{ height: 4, background: "#F3EDE3", borderRadius: 2, marginBottom: 14, overflow: "hidden" }}>
                    <div style={{ height: "100%", width: `${(doneCount / actions.length) * 100}%`, background: "#C4622D", borderRadius: 2, transition: "width 0.4s ease" }} />
                  </div>
                  {actions.map(a => (
                    <div key={a.id} className="aw-action-row"
                      onClick={() => setActions(prev => prev.map(x => x.id === a.id ? { ...x, done: !x.done } : x))}
                      style={{ display: "flex", gap: 10, padding: "9px 8px", borderRadius: 8, cursor: "pointer", transition: "background 0.15s", alignItems: "flex-start" }}>
                      <div style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${a.done ? "#5A7A5C" : "#E2D9CE"}`, background: a.done ? "#5A7A5C" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, transition: "all 0.2s", marginTop: 2 }}>
                        {a.done && <span style={{ color: "white", fontSize: 9 }}>✓</span>}
                      </div>
                      <p style={{ color: a.done ? "#B5A898" : "#5C3D2E", fontSize: 13, lineHeight: 1.5, margin: 0, textDecoration: a.done ? "line-through" : "none" }}>{a.text}</p>
                    </div>
                  ))}
                  {doneCount === actions.length && actions.length > 0 && (
                    <div style={{ marginTop: 14, padding: 14, borderRadius: 10, background: "#EEF5EE", border: "1px solid #C2D9C3", textAlign: "center" }}>
                      <div style={{ fontSize: 20, marginBottom: 4 }}>🎉</div>
                      <div style={{ color: "#5A7A5C", fontSize: 13, fontWeight: 500 }}>All done!</div>
                      <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 2 }}>+25 🪙 earned</div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* STATS MINI CARD */}
            {raw && (
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, animation: "fadeUp 0.4s 0.16s ease both" }}>
                <div style={{ background: "#FDF0E8", border: "1px solid #F0C4A8", borderRadius: 14, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, color: "#C4622D", fontWeight: 500 }}>{video.takeaways?.length || 0}</div>
                  <div style={{ color: "#8C7B6B", fontSize: 11, marginTop: 3 }}>takeaways</div>
                </div>
                <div style={{ background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 14, padding: "14px 12px", textAlign: "center" }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 20, color: "#5A7A5C", fontWeight: 500 }}>{video.concepts?.length || 0}</div>
                  <div style={{ color: "#8C7B6B", fontSize: 11, marginTop: 3 }}>concepts</div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}