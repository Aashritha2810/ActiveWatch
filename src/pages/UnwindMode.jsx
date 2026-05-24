import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import Nav from "../Nav.jsx";
import { logWatch } from "../api.js";

export default function UnwindMode() {
  const navigate = useNavigate();
  const location = useLocation();

  const raw = location.state?.video
    || (() => { try { return JSON.parse(sessionStorage.getItem("aw_video_result") || "null"); } catch { return null; } })();

  const video = raw || {
    title: "No video loaded",
    channel: "",
    duration: "",
    summary: "",
    takeaways: [],
    concepts: [],
  };

  const [nudge, setNudge]         = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [logged, setLogged]       = useState(false);
  const [minutesIn, setMinutesIn] = useState(0);

  // Track watch time and log to backend
  useEffect(() => {
    const start = Date.now();
    const tick = setInterval(() => {
      const mins = Math.floor((Date.now() - start) / 1000 / 60);
      setMinutesIn(mins);
      if (mins >= 45 && !dismissed) {
        setNudge(true);
        clearInterval(tick);
      }
    }, 10000);

    // Log watch after 5 minutes
    const logTimer = setTimeout(async () => {
      if (!logged) {
        try {
          await logWatch({
            video_id: video.video_id || "unknown",
            title: video.title,
            minutes_watched: 5,
          });
          setLogged(true);
        } catch { /* ignore */ }
      }
    }, 5 * 60 * 1000);

    return () => { clearInterval(tick); clearTimeout(logTimer); };
  }, [dismissed]);

  const TAKEAWAY_COLORS = [
    { bg: "#FDF0E8", border: "#F0C4A8", dot: "#C4622D" },
    { bg: "#EEF5EE", border: "#C2D9C3", dot: "#5A7A5C" },
    { bg: "#FDF5E6", border: "#E8D098", dot: "#C9952A" },
    { bg: "#F0EEF9", border: "#C9C2F0", dot: "#7C6FCD" },
  ];

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes fadeIn{from{opacity:0}to{opacity:1}}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-6px)}}
      `}</style>

      {/* WIND-DOWN NUDGE OVERLAY */}
      {nudge && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(44,24,16,0.55)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", animation: "fadeIn 0.4s ease both", backdropFilter: "blur(6px)" }}>
          <div style={{ background: "#FAF7F2", borderRadius: 22, padding: 40, maxWidth: 380, width: "90%", textAlign: "center", boxShadow: "0 24px 60px rgba(44,24,16,0.2)" }}>
            <div style={{ fontSize: 44, marginBottom: 16, animation: "float 3s ease-in-out infinite" }}>🌿</div>
            <h2 style={{ fontFamily: "'Fraunces', serif", fontSize: 22, fontWeight: 500, color: "#2C1810", margin: "0 0 12px", letterSpacing: "-0.4px" }}>You've been watching for 45 minutes</h2>
            <p style={{ color: "#8C7B6B", fontSize: 14, lineHeight: 1.75, margin: "0 0 28px", fontStyle: "italic" }}>No pressure, just a gentle check-in. This is your time.</p>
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

      <div style={{ maxWidth: 960, margin: "0 auto", padding: "32px 40px 60px" }}>

        {/* HEADER */}
        <div style={{ marginBottom: 32, animation: "fadeUp 0.4s ease both" }}>
          <span style={{ fontSize: 11, color: "#C9952A", background: "#FDF5E6", padding: "3px 12px", borderRadius: 20, fontWeight: 600, border: "1px solid #E8D098", textTransform: "uppercase", letterSpacing: "0.04em" }}>🌿 Unwind Mode</span>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 26, fontWeight: 500, color: "#2C1810", margin: "10px 0 4px", letterSpacing: "-0.4px", lineHeight: 1.2 }}>{video.title}</h1>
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

        {/* STATS ROW */}
        {raw && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 14, marginBottom: 24, animation: "fadeUp 0.4s 0.05s ease both" }}>
            {[
              { icon: "⏱️", value: video.duration || "–",  label: "Duration",      bg: "#FDF5E6", border: "#E8D098",  val: "#C9952A" },
              { icon: "💡", value: video.takeaways?.length || 0, label: "Takeaways", bg: "#FDF0E8", border: "#F0C4A8", val: "#C4622D" },
              { icon: "🧠", value: video.concepts?.length || 0,  label: "Concepts",  bg: "#EEF5EE", border: "#C2D9C3", val: "#5A7A5C" },
            ].map(s => (
              <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 16, padding: "18px 16px", textAlign: "center" }}>
                <div style={{ fontSize: 22, marginBottom: 8 }}>{s.icon}</div>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, color: s.val, fontWeight: 500 }}>{s.value}</div>
                <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 4 }}>{s.label}</div>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>

          {/* LEFT */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {/* SUMMARY */}
            {video.summary && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, overflow: "hidden", animation: "fadeUp 0.4s 0.1s ease both" }}>
                <div style={{ background: "linear-gradient(135deg, #FDF5E6 0%, #FAF7F2 100%)", padding: "14px 20px", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500 }}>About this video</span>
                </div>
                <div style={{ padding: "16px 20px" }}>
                  <p style={{ color: "#5C3D2E", fontSize: 14, lineHeight: 1.85, margin: 0 }}>{video.summary}</p>
                </div>
              </div>
            )}

            {/* CONCEPTS */}
            {video.concepts?.length > 0 && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 20, animation: "fadeUp 0.4s 0.14s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 14 }}>🧠 Themes</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                  {video.concepts.map((c, i) => {
                    const col = TAKEAWAY_COLORS[i % TAKEAWAY_COLORS.length];
                    return <span key={i} style={{ background: col.bg, border: `1px solid ${col.border}`, color: "#2C1810", padding: "5px 14px", borderRadius: 20, fontSize: 13 }}>{c}</span>;
                  })}
                </div>
              </div>
            )}

            {/* WIND-DOWN RE-TRIGGER (if dismissed) */}
            {dismissed && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 20, animation: "fadeUp 0.4s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 6 }}>Wind-down</div>
                <p style={{ color: "#8C7B6B", fontSize: 13, marginBottom: 14, fontStyle: "italic" }}>Feeling ready for a gentle break?</p>
                <button onClick={() => { setDismissed(false); setNudge(true); }}
                  style={{ background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 10, padding: "10px 16px", color: "#5A7A5C", fontSize: 13, fontWeight: 500, cursor: "pointer", fontFamily: "inherit", width: "100%" }}>
                  Show wind-down nudge
                </button>
              </div>
            )}
          </div>

          {/* RIGHT */}
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>

            {/* TAKEAWAYS as visual cards */}
            {video.takeaways?.length > 0 && (
              <div style={{ animation: "fadeUp 0.4s 0.08s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 12 }}>💡 Takeaways</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  {video.takeaways.map((t, i) => {
                    const col = TAKEAWAY_COLORS[i % TAKEAWAY_COLORS.length];
                    return (
                      <div key={i} style={{ background: col.bg, border: `1px solid ${col.border}`, borderRadius: 12, padding: "12px 14px", display: "flex", gap: 10, alignItems: "flex-start" }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: col.dot, marginTop: 5, flexShrink: 0 }} />
                        <p style={{ color: "#2C1810", fontSize: 13, lineHeight: 1.65, margin: 0 }}>{t}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* AWARENESS */}
            {raw && (
              <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 20, animation: "fadeUp 0.4s 0.12s ease both" }}>
                <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 4 }}>Today's awareness</div>
                <p style={{ color: "#8C7B6B", fontSize: 12, marginBottom: 16, fontStyle: "italic" }}>Just so you know. No judgment.</p>
                <div style={{ display: "flex", gap: 10 }}>
                  <div style={{ flex: 1, background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 12, padding: "14px", textAlign: "center" }}>
                    <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, color: "#C9952A", fontWeight: 500 }}>1</div>
                    <div style={{ color: "#8C7B6B", fontSize: 11, marginTop: 3 }}>video today</div>
                  </div>
                  <div style={{ flex: 1, background: "#EEF5EE", border: "1px solid #C2D9C3", borderRadius: 12, padding: "14px", textAlign: "center" }}>
                    <div style={{ fontFamily: "'Fraunces', serif", fontSize: 26, color: "#5A7A5C", fontWeight: 500 }}>{video.duration || "–"}</div>
                    <div style={{ color: "#8C7B6B", fontSize: 11, marginTop: 3 }}>duration</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}