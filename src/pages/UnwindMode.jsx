import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Nav from "../Nav.jsx";

const MOODS = [
  { id: "tired", label: "Tired",            desc: "Calm, low-effort content",       color: "#5A7A5C", bg: "#EEF5EE", border: "#C2D9C3", emoji: "😌" },
  { id: "laugh", label: "Need a laugh",     desc: "Comedy, light entertainment",    color: "#C9952A", bg: "#FDF5E6", border: "#E8D098", emoji: "😄" },
  { id: "inspo", label: "Need inspiration", desc: "Uplifting, motivating stories",  color: "#C4622D", bg: "#FDF0E8", border: "#F0C4A8", emoji: "✨" },
];

export default function UnwindMode() {
  const navigate = useNavigate();
  const location = useLocation();

  // Get real video data from navigation state OR sessionStorage fallback
  const raw = location.state?.video
    || (() => { try { return JSON.parse(sessionStorage.getItem("aw_video_result") || "null"); } catch { return null; } })();

  const video = raw || {
    title: "No video loaded",
    channel: "",
    duration: "",
    summary: "",
  };

  const [mood, setMood]           = useState(null);
  const [autoplay, setAutoplay]   = useState(false);
  const [nudge, setNudge]         = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
  const start = Date.now();
  
  const t = setInterval(() => {
    const minutesWatched = (Date.now() - start) / 1000 / 60;
    if (minutesWatched >= 45 && !dismissed) {
      setNudge(true);
      clearInterval(t);
    }
  }, 10000); // checks every 10 seconds

  return () => clearInterval(t);
}, [dismissed]);

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        .aw-mood:hover{transform:translateY(-2px)!important;}
      `}</style>

      {/* WIND-DOWN NUDGE */}
      {nudge && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(44,24,16,0.55)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.4s ease both", backdropFilter: "blur(6px)" }}>
          <div style={{ background: "#FAF7F2", borderRadius: 22, padding: 40, maxWidth: 380, width: "90%", textAlign: "center", boxShadow: "0 24px 60px rgba(44,24,16,0.2)" }}>
            <div style={{ fontSize: 44, marginBottom: 16 }}>🌿</div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 500, color: "#2C1810", margin: "0 0 12px", letterSpacing: "-0.4px" }}>
              You've been watching for 45 minutes
            </h2>
            <p style={{ color: "#8C7B6B", fontSize: 14, lineHeight: 1.75, margin: "0 0 28px", fontStyle: "italic" }}>
              No pressure, just a gentle check-in. This is your time.
            </p>
            <div style={{ display: "flex", gap: 10 }}>
              <button onClick={() => { setNudge(false); navigate("/dashboard"); }}
                style={{ flex: 1, background: "#2C1810", border: "none", borderRadius: 10, padding: "12px 0", color: "white", fontSize: 14, cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>
                Done for now
              </button>
              <button onClick={() => { setNudge(false); setDismissed(true); }}
                style={{ flex: 1, background: "#F3EDE3", border: "1px solid #E2D9CE", borderRadius: 10, padding: "12px 0", color: "#5C3D2E", fontSize: 14, cursor: "pointer", fontFamily: "inherit" }}>
                Keep watching
              </button>
            </div>
          </div>
        </div>
      )}

      <Nav />

      <div style={{ maxWidth: 1000, margin: "0 auto", padding: "32px 40px" }}>

        {/* HEADER */}
        <div style={{ marginBottom: 28, animation: "fadeUp 0.4s ease both" }}>
          <span style={{ fontSize: 11, color: "#C9952A", background: "#FDF5E6", padding: "3px 12px", borderRadius: 20, fontWeight: 600, border: "1px solid #E8D098", textTransform: "uppercase", letterSpacing: "0.04em" }}>🌿 Unwind Mode</span>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 24, fontWeight: 500, color: "#2C1810", margin: "10px 0 4px", letterSpacing: "-0.4px" }}>{video.title}</h1>
          {(video.channel || video.duration) && (
            <p style={{ color: "#8C7B6B", fontSize: 14, margin: 0, fontStyle: "italic" }}>
              {[video.channel, video.duration].filter(Boolean).join(" · ")}
            </p>
          )}
          {!raw && (
            <div style={{ background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 10, padding: "10px 16px", marginTop: 12 }}>
              <span style={{ color: "#C9952A", fontSize: 13 }}>⚠️ No video loaded — </span>
              <button onClick={() => navigate("/")} style={{ background: "none", border: "none", color: "#C4622D", fontSize: 13, cursor: "pointer", fontFamily: "inherit", textDecoration: "underline" }}>go home and analyse a video first</button>
            </div>
          )}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

          {/* LEFT */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {/* SUMMARY */}
            {video.summary && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 10 }}>About this video</div>
                <p style={{ color: "#5C3D2E", fontSize: 14, lineHeight: 1.85, margin: 0 }}>{video.summary}</p>
              </div>
            )}

            {/* MOOD */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s 0.05s ease both" }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 6 }}>How are you feeling?</div>
              <p style={{ color: "#8C7B6B", fontSize: 13, marginBottom: 16, fontStyle: "italic" }}>We'll match your vibe. No judgment.</p>
              {MOODS.map(m => (
                <div key={m.id} className="aw-mood"
                  onClick={() => setMood(m.id === mood ? null : m.id)}
                  style={{ display: "flex", alignItems: "center", gap: 12, padding: "12px 14px", borderRadius: 12, border: `1.5px solid ${mood === m.id ? m.border : "#E2D9CE"}`, background: mood === m.id ? m.bg : "#FAF7F2", cursor: "pointer", transition: "all 0.2s", marginBottom: 8 }}>
                  <span style={{ fontSize: 22 }}>{m.emoji}</span>
                  <div style={{ flex: 1 }}>
                    <div style={{ color: mood === m.id ? m.color : "#2C1810", fontSize: 14, fontWeight: 500 }}>{m.label}</div>
                    <div style={{ color: "#B5A898", fontSize: 12 }}>{m.desc}</div>
                  </div>
                  {mood === m.id && <div style={{ width: 16, height: 16, borderRadius: "50%", background: m.color, display: "flex", alignItems: "center", justifyContent: "center" }}><span style={{ color: "white", fontSize: 9 }}>✓</span></div>}
                </div>
              ))}
              {mood && <div style={{ padding: "10px 14px", background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 10, fontSize: 13, color: "#5A7A5C" }}>✨ Vibes noted</div>}
            </div>

            {/* INTENTIONAL NEXT */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s 0.1s ease both" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <div>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 4 }}>Intentional next</div>
                  <p style={{ color: "#8C7B6B", fontSize: 13, margin: 0, fontStyle: "italic", maxWidth: 200 }}>When off, videos don't autoplay. Your call.</p>
                </div>
                <div onClick={() => setAutoplay(!autoplay)}
                  style={{ width: 44, height: 24, borderRadius: 12, background: autoplay ? "#C4622D" : "#E2D9CE", cursor: "pointer", position: "relative", transition: "background 0.3s", flexShrink: 0 }}>
                  <div style={{ position: "absolute", top: 3, left: autoplay ? 22 : 3, width: 18, height: 18, borderRadius: "50%", background: "white", transition: "left 0.3s", boxShadow: "0 1px 3px rgba(0,0,0,0.12)" }} />
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {/* TAKEAWAYS */}
            {video.takeaways?.length > 0 && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s 0.08s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 14 }}>💡 Takeaways</div>
                {video.takeaways.map((t, i) => (
                  <div key={i} style={{ display: "flex", gap: 10, alignItems: "flex-start", marginBottom: 10 }}>
                    <div style={{ width: 6, height: 6, borderRadius: "50%", background: "#C9952A", marginTop: 7, flexShrink: 0 }} />
                    <p style={{ color: "#5C3D2E", fontSize: 13, lineHeight: 1.7, margin: 0 }}>{t}</p>
                  </div>
                ))}
              </div>
            )}

            {/* AWARENESS */}
            <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.4s 0.12s ease both" }}>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 6 }}>Today's awareness</div>
              <p style={{ color: "#8C7B6B", fontSize: 13, marginBottom: 16, fontStyle: "italic" }}>Just so you know. No judgment.</p>
              <div style={{ display: "flex", gap: 12 }}>
                <div style={{ flex: 1, background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 12, padding: "14px", textAlign: "center" }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, color: "#C9952A", fontWeight: 500 }}>1</div>
                  <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 3 }}>video today</div>
                </div>
                <div style={{ flex: 1, background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 12, padding: "14px", textAlign: "center" }}>
                  <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, color: "#5A7A5C", fontWeight: 500 }}>{video.duration || "–"}</div>
                  <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 3 }}>duration</div>
                </div>
              </div>
            </div>

            {dismissed && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22 }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 10 }}>Wind-down</div>
                <p style={{ color: "#8C7B6B", fontSize: 13, marginBottom: 14, fontStyle: "italic" }}>Feeling ready for a gentle break?</p>
                <button onClick={() => { setDismissed(false); setNudge(true); }}
                  style={{ background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 10, padding: "10px 16px", color: "#5A7A5C", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", width: "100%" }}>
                  Show wind-down nudge
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}