import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import Nav from "../Nav.jsx";
import { getCoins, getStreak, getCompletedTopics } from "../api.js";

const RPG_LEVELS = [
  { title: "Intern",                 min: 0,    max: 200,  color: "#8C7B6B", icon: "🌱" },
  { title: "Junior Dev",             min: 200,  max: 500,  color: "#5A7A5C", icon: "🔧" },
  { title: "Mid-level Dev",          min: 500,  max: 1000, color: "#C4622D", icon: "⚙️" },
  { title: "Senior Dev",             min: 1000, max: 2000, color: "#C9952A", icon: "🚀" },
  { title: "Staff Engineer",         min: 2000, max: 3500, color: "#5C3D2E", icon: "🏗️" },
  { title: "Principal Engineer",     min: 3500, max: 5000, color: "#A8501F", icon: "🧠" },
  { title: "Distinguished Engineer", min: 5000, max: 9999, color: "#2C1810", icon: "⭐" },
];

function getLevel(coins) {
  return [...RPG_LEVELS].reverse().find(l => coins >= l.min) || RPG_LEVELS[0];
}

// ── Canonical concept graph (nodes + edges) ───────────────────────────────────
// Nodes have known aliases so they match against anything Gemini might return
const BASE_NODES = [
  { id: "useState",    label: "useState",      topic: "react", x: 18, y: 22, aliases: ["usestate","use state"] },
  { id: "useEffect",   label: "useEffect",     topic: "react", x: 33, y: 13, aliases: ["useeffect","use effect"] },
  { id: "useContext",  label: "useContext",     topic: "react", x: 48, y: 20, aliases: ["usecontext","context api","use context"] },
  { id: "useRef",      label: "useRef",         topic: "react", x: 26, y: 40, aliases: ["useref","refs","use ref"] },
  { id: "useCallback", label: "useCallback",    topic: "react", x: 44, y: 36, aliases: ["usecallback","use callback"] },
  { id: "useMemo",     label: "useMemo",        topic: "react", x: 58, y: 24, aliases: ["usememo","memoization","use memo"] },
  { id: "customHooks", label: "Custom Hooks",   topic: "react", x: 36, y: 56, aliases: ["custom hooks","custom hook"] },
  { id: "jsx",         label: "JSX",            topic: "react", x: 10, y: 10, aliases: ["jsx","react jsx"] },
  { id: "components",  label: "Components",     topic: "react", x: 8,  y: 35, aliases: ["components","component","react component"] },
  { id: "props",       label: "Props",          topic: "react", x: 20, y: 55, aliases: ["props","prop"] },
  { id: "promises",    label: "Promises",       topic: "js",    x: 70, y: 15, aliases: ["promises","promise"] },
  { id: "asyncAwait",  label: "Async/Await",    topic: "js",    x: 80, y: 28, aliases: ["async/await","async await","async","await"] },
  { id: "closures",    label: "Closures",       topic: "js",    x: 68, y: 40, aliases: ["closures","closure"] },
  { id: "eventLoop",   label: "Event Loop",     topic: "js",    x: 78, y: 50, aliases: ["event loop","eventloop"] },
  { id: "arrays",      label: "Arrays",         topic: "js",    x: 62, y: 60, aliases: ["arrays","array","map","filter","reduce"] },
  { id: "objects",     label: "Objects",        topic: "js",    x: 74, y: 64, aliases: ["objects","object"] },
  { id: "flexbox",     label: "Flexbox",        topic: "css",   x: 16, y: 68, aliases: ["flexbox","flex"] },
  { id: "grid",        label: "CSS Grid",       topic: "css",   x: 28, y: 76, aliases: ["css grid","grid","grid layout"] },
  { id: "variables",   label: "CSS Variables",  topic: "css",   x: 8,  y: 80, aliases: ["css variables","custom properties","css vars"] },
  { id: "express",     label: "Express.js",     topic: "node",  x: 58, y: 76, aliases: ["express","expressjs","express.js"] },
  { id: "restApi",     label: "REST APIs",      topic: "node",  x: 72, y: 82, aliases: ["rest api","rest apis","restful","api"] },
  { id: "python",      label: "Python",         topic: "py",    x: 86, y: 14, aliases: ["python"] },
  { id: "functions",   label: "Functions",      topic: "py",    x: 90, y: 28, aliases: ["functions","function","def"] },
  { id: "lists",       label: "Lists",          topic: "py",    x: 86, y: 42, aliases: ["lists","list","tuples"] },
  { id: "dicts",       label: "Dicts",          topic: "py",    x: 90, y: 54, aliases: ["dictionaries","dictionary","dicts","dict"] },
  { id: "classes",     label: "Classes",        topic: "py",    x: 82, y: 66, aliases: ["classes","class","oop","object oriented"] },
  { id: "sorting",     label: "Sorting",        topic: "dsa",   x: 48, y: 72, aliases: ["sorting","sort","bubble sort","merge sort","quick sort"] },
  { id: "trees",       label: "Trees",          topic: "dsa",   x: 40, y: 84, aliases: ["trees","tree","binary tree","bst"] },
  { id: "graphs",      label: "Graphs",         topic: "dsa",   x: 54, y: 86, aliases: ["graphs","graph","dfs","bfs"] },
];

const BASE_EDGES = [
  ["jsx","components"],["components","props"],["props","useState"],
  ["useState","useEffect"],["useState","useCallback"],["useEffect","useContext"],
  ["useRef","useCallback"],["useCallback","useMemo"],["useCallback","customHooks"],
  ["useEffect","customHooks"],["promises","asyncAwait"],["asyncAwait","eventLoop"],
  ["closures","eventLoop"],["closures","useCallback"],["flexbox","grid"],
  ["grid","variables"],["express","restApi"],["arrays","objects"],
  ["python","functions"],["functions","lists"],["lists","dicts"],["dicts","classes"],
  ["sorting","trees"],["trees","graphs"],
];

const TOPIC_COLORS = {
  react: "#C4622D",
  js:    "#C9952A",
  css:   "#5A7A5C",
  node:  "#8C7B6B",
  py:    "#5C9BD6",
  dsa:   "#7C6FCD",
};

const TOPIC_LABELS = {
  react: "React", js: "JS", css: "CSS", node: "Node", py: "Python", dsa: "DSA",
};

// Match a raw string against node aliases
function matchNode(raw) {
  const lower = raw.toLowerCase().trim();
  return BASE_NODES.find(n =>
    n.id.toLowerCase() === lower ||
    n.label.toLowerCase() === lower ||
    n.aliases.some(a => lower.includes(a) || a.includes(lower))
  );
}

const GAP_META = {
  "useCallback":    { desc: "Prevents unnecessary re-renders in child components.", time: "8 min",  link: "https://react.dev/reference/react/useCallback" },
  "useMemo":        { desc: "Memoizes expensive calculations for better performance.", time: "8 min", link: "https://react.dev/reference/react/useMemo" },
  "useContext":     { desc: "Eliminates prop drilling across deep component trees.", time: "10 min", link: "https://react.dev/reference/react/useContext" },
  "Custom Hooks":   { desc: "Reuse stateful logic across multiple components.", time: "15 min", link: "https://react.dev/learn/reusing-logic-with-custom-hooks" },
  "Async/Await":    { desc: "Cleaner syntax for Promise chains.", time: "10 min", link: "https://javascript.info/async-await" },
  "Event Loop":     { desc: "Explains how async JS works under the hood.", time: "12 min", link: "https://javascript.info/event-loop" },
  "Closures":       { desc: "The foundation of how hooks retain state between renders.", time: "10 min", link: "https://javascript.info/closure" },
  "CSS Grid":       { desc: "Two-dimensional layouts that Flexbox can't handle.", time: "12 min", link: "https://css-tricks.com/snippets/css/complete-guide-grid/" },
  "REST APIs":      { desc: "The standard for client-server communication on the web.", time: "12 min", link: "https://restfulapi.net/" },
  "Closures":       { desc: "Functions that remember variables from their outer scope.", time: "10 min", link: "https://javascript.info/closure" },
  "Trees":          { desc: "Hierarchical data structures used everywhere in CS.", time: "15 min", link: "https://www.geeksforgeeks.org/binary-tree-data-structure/" },
  "Graphs":         { desc: "Model networks, maps, and dependency trees.", time: "18 min", link: "https://www.geeksforgeeks.org/graph-data-structure-and-algorithms/" },
  "Classes":        { desc: "Object-oriented programming backbone in Python.", time: "12 min", link: "https://docs.python.org/3/tutorial/classes.html" },
};

function detectGaps(completedIds) {
  if (completedIds.length === 0) return [];
  const gaps = new Set();
  BASE_EDGES.forEach(([src, tgt]) => {
    if (completedIds.includes(src) && !completedIds.includes(tgt)) {
      const node = BASE_NODES.find(n => n.id === tgt);
      if (node) gaps.add(node.label);
    }
  });
  return [...gaps].slice(0, 4);
}

function KnowledgeGraph({ completedIds }) {
  const W = 560, H = 280;
  const nodes = BASE_NODES.map(n => ({ ...n, completed: completedIds.includes(n.id) }));
  const completedCount = nodes.filter(n => n.completed).length;
  const nx = n => (n.x / 100) * W;
  const ny = n => (n.y / 100) * H;
  const topics = [...new Set(BASE_NODES.map(n => n.topic))];

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
        <div>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500 }}>🧠 Knowledge Graph</div>
          <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 3 }}>
            {completedCount > 0
              ? <><span style={{ color: "#C4622D", fontWeight: 600 }}>{completedCount}</span> of {nodes.length} concepts unlocked</>
              : "Analyse a Grow Mode video to start populating this"}
          </div>
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {topics.map(t => (
            <div key={t} style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: TOPIC_COLORS[t] }} />
              <span style={{ fontSize: 10, color: "#8C7B6B" }}>{TOPIC_LABELS[t]}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ background: "#1A1412", borderRadius: 14, overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)" }}>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: "block" }}>
          {/* Edges */}
          {BASE_EDGES.map(([a, b], i) => {
            const na = nodes.find(n => n.id === a), nb = nodes.find(n => n.id === b);
            if (!na || !nb) return null;
            const both = na.completed && nb.completed;
            return <line key={i} x1={nx(na)} y1={ny(na)} x2={nx(nb)} y2={ny(nb)}
              stroke={both ? `${TOPIC_COLORS[na.topic]}66` : "rgba(255,255,255,0.05)"}
              strokeWidth={both ? 1.5 : 1} strokeDasharray={both ? "none" : "3,5"} />;
          })}
          {/* Nodes */}
          {nodes.map(n => {
            const c = TOPIC_COLORS[n.topic];
            const cx = nx(n), cy = ny(n);
            return (
              <g key={n.id}>
                {n.completed && <circle cx={cx} cy={cy} r={14} fill={c} opacity={0.15} />}
                <circle cx={cx} cy={cy} r={n.completed ? 9 : 7}
                  fill={n.completed ? c : "#231A17"}
                  stroke={n.completed ? c : "rgba(255,255,255,0.1)"}
                  strokeWidth={n.completed ? 0 : 1.5} />
                {n.completed && <text x={cx} y={cy + 4} textAnchor="middle" fill="white" fontSize={7} fontWeight="bold">✓</text>}
                <text x={cx} y={cy + 20} textAnchor="middle"
                  fill={n.completed ? c : "rgba(255,255,255,0.2)"}
                  fontSize={7.5} fontFamily="DM Sans, sans-serif" fontWeight={n.completed ? 600 : 400}>
                  {n.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {completedCount === 0 && (
        <div style={{ marginTop: 12, padding: "10px 14px", background: "#FDF5E6", border: "1px solid #E8D098", borderRadius: 10, fontSize: 12, color: "#C9952A" }}>
          💡 Analyse a tutorial video in Grow Mode — concepts you learn will appear here automatically.
        </div>
      )}
    </div>
  );
}

function GapDetection({ completedIds }) {
  const gaps = detectGaps(completedIds);

  if (completedIds.length === 0) return (
    <div style={{ padding: "32px 0", textAlign: "center", color: "#B5A898" }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>🗺️</div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, marginBottom: 6 }}>No gaps yet</div>
      <div style={{ fontSize: 12 }}>Complete some chapters first.</div>
    </div>
  );

  if (gaps.length === 0) return (
    <div style={{ padding: "32px 0", textAlign: "center", color: "#B5A898" }}>
      <div style={{ fontSize: 32, marginBottom: 12 }}>✅</div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15 }}>You're on track!</div>
      <div style={{ fontSize: 12, marginTop: 6 }}>Keep completing chapters to unlock new paths.</div>
    </div>
  );

  return (
    <div>
      <div style={{ fontFamily: "'Fraunces', serif", fontSize: 16, color: "#2C1810", fontWeight: 500, marginBottom: 4 }}>🔍 What's missing</div>
      <div style={{ color: "#8C7B6B", fontSize: 12, marginBottom: 16 }}>Based on what you know, here's what to learn next.</div>
      {gaps.map((gap, i) => {
        const meta = GAP_META[gap] || { desc: "Fill this gap to strengthen your foundations.", time: "~10 min", link: "#" };
        return (
          <div key={i} style={{ background: "#FAF7F2", border: "1px solid #E2D9CE", borderLeft: "4px solid #C4622D", borderRadius: 10, padding: "12px 14px", marginBottom: 10, display: "flex", alignItems: "flex-start", gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ color: "#2C1810", fontSize: 13, fontWeight: 600 }}>{gap}</span>
                <span style={{ fontSize: 11, color: "#8C7B6B", background: "#F3EDE3", padding: "1px 7px", borderRadius: 10 }}>{meta.time}</span>
              </div>
              <p style={{ color: "#8C7B6B", fontSize: 12, lineHeight: 1.6, margin: 0, fontStyle: "italic" }}>{meta.desc}</p>
            </div>
            <a href={meta.link} target="_blank" rel="noopener noreferrer"
              style={{ flexShrink: 0, background: "#FDF0E8", border: "1px solid #F0C4A8", borderRadius: 8, padding: "6px 12px", color: "#C4622D", fontSize: 12, fontWeight: 500, textDecoration: "none", whiteSpace: "nowrap" }}>
              Learn →
            </a>
          </div>
        );
      })}
    </div>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();
  const [coins, setCoins]   = useState(getCoins);
  const [streak, setStreak] = useState(0);
  const [completedTopics, setTopics] = useState([]);
  const [completedIds, setCompletedIds] = useState([]);

  useEffect(() => {
  const loadData = async () => {
    setCoins(getCoins());
    setTopics(getCompletedTopics());

    const streakData = await getStreak();
console.log(streakData); // check what comes back
setStreak(streakData.streak || streakData.days || 0);
  };

  loadData();
}, []);

  const level     = getLevel(coins);
  const nextLevel = RPG_LEVELS[RPG_LEVELS.indexOf(level) + 1] || level;
  const xpPct     = Math.min(Math.round(((coins - level.min) / (nextLevel.max - level.min)) * 100), 100);

  const MOCK_ACTIONS = [
    { id: 1, label: "Complete Chapter 1 MCQ",     coins: 50, done: completedTopics.length >= 1 },
    { id: 2, label: "Submit coding challenge",     coins: 50, done: completedTopics.length >= 2 },
    { id: 3, label: "Unlock Chapter 2",            coins: 30, done: false },
    { id: 4, label: "Watch a Collect Mode video",  coins: 20, done: false },
    { id: 5, label: "Maintain your streak",        coins: 25, done: false },
  ];
  const doneTodayCount = MOCK_ACTIONS.filter(a => a.done).length;

  return (
    <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "'DM Sans', sans-serif" }}>
      <style>{`
        @keyframes fadeUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
        @keyframes barFill{from{width:0}to{width:var(--w)}}
        .aw-action:hover{background:#F3EDE3!important;}
        .aw-video-card:hover{border-color:#C4622D!important;transform:translateY(-1px);}
      `}</style>

      <Nav />

      <div style={{ maxWidth: 1200, margin: "0 auto", padding: "36px 40px" }}>

        <div style={{ marginBottom: 28 }}>
          <h1 style={{ fontFamily: "'Fraunces', serif", fontSize: 30, fontWeight: 500, color: "#2C1810", margin: 0, letterSpacing: "-0.5px" }}>Dashboard</h1>
          <p style={{ color: "#8C7B6B", fontSize: 14, margin: "6px 0 0", fontStyle: "italic" }}>Your learning journey, at a glance</p>
        </div>

        {/* ── STAT PILLS ROW ──────────────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 14, marginBottom: 20 }}>
          {[
            { icon: "🪙", value: coins.toLocaleString(), label: "Coins",      bg: "#FDF5E6", border: "#E8D098", val: "#C9952A" },
{ icon: "🔥", value: `${streak} days`, label: "Streak", bg: "#FDF0E8", border: "#F0C4A8", val: "#C4622D" },            { icon: "🧠", value: completedIds.length,     label: "Concepts",   bg: "#EEF5EE", border: "#C2D9C3", val: "#5A7A5C" },
            { icon: "✅", value: `${doneTodayCount}/${MOCK_ACTIONS.length}`, label: "Done today", bg: "#F0EEF9", border: "#C9C2F0", val: "#7C6FCD" },
          ].map(s => (
            <div key={s.label} style={{ background: s.bg, border: `1px solid ${s.border}`, borderRadius: 16, padding: "18px 16px", textAlign: "center", animation: "fadeUp 0.4s ease both" }}>
              <div style={{ fontSize: 22, marginBottom: 8 }}>{s.icon}</div>
              <div style={{ fontFamily: "'Fraunces', serif", fontSize: 24, color: s.val, fontWeight: 500 }}>{s.value}</div>
              <div style={{ color: "#8C7B6B", fontSize: 12, marginTop: 3 }}>{s.label}</div>
            </div>
          ))}
        </div>

        {/* ── TOP ROW ─────────────────────────────────────────────── */}
        <div style={{ display: "flex", gap: 20, marginBottom: 20, alignItems: "flex-start" }}>

          {/* RPG CARD */}
          <div style={{ flex: "0 0 260px", background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.5s ease both", position: "relative", overflow: "hidden" }}>
            <div style={{ position: "absolute", top: -24, right: -24, width: 110, height: 110, borderRadius: "50%", background: "#FDF0E8", opacity: 0.5 }} />
            <div style={{ fontSize: 10, color: "#B5A898", fontWeight: 600, letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: 14 }}>Developer Card</div>
            <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 18 }}>
              <div style={{ width: 52, height: 52, borderRadius: 14, background: "#FDF0E8", border: "1.5px solid #F0C4A8", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 24 }}>{level.icon}</div>
              <div>
                <div style={{ color: level.color, fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", marginBottom: 2 }}>{level.title}</div>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 20, color: "#2C1810", fontWeight: 500 }}>🪙 {coins.toLocaleString()}</div>
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
              <span style={{ color: "#8C7B6B", fontSize: 11 }}>→ <span style={{ color: level.color }}>{nextLevel.title}</span></span>
              <span style={{ color: "#B5A898", fontSize: 11, fontFamily: "'DM Mono',monospace" }}>{xpPct}%</span>
            </div>
            <div style={{ height: 6, background: "#F3EDE3", borderRadius: 3, overflow: "hidden", marginBottom: 18 }}>
              <div style={{ height: "100%", width: `${xpPct}%`, background: level.color, borderRadius: 3, transition: "width 1s ease" }} />
            </div>
            <div style={{ borderTop: "1px solid var(--border)", paddingTop: 14 }}>
              <div style={{ fontSize: 10, color: "#B5A898", textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 }}>Rank Ladder</div>
              {RPG_LEVELS.map(l => (
                <div key={l.title} style={{ display: "flex", alignItems: "center", gap: 8, padding: "3px 0", opacity: coins >= l.min ? 1 : 0.3 }}>
                  <span style={{ fontSize: 12 }}>{l.icon}</span>
                  <span style={{ fontSize: 11, color: coins >= l.min ? l.color : "#B5A898", fontWeight: coins >= l.min ? 500 : 400, flex: 1 }}>{l.title}</span>
                  {level.title === l.title && <span style={{ fontSize: 9, color: l.color, background: "#FDF0E8", padding: "1px 7px", borderRadius: 10, border: `1px solid ${l.color}40` }}>you</span>}
                </div>
              ))}
            </div>
          </div>

          {/* TODAY'S ACTIONS */}
          <div style={{ flex: 1, background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 22, animation: "fadeUp 0.5s 0.05s ease both" }}>
            <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 4 }}>⚡ Today's Actions</div>
            <div style={{ color: "#8C7B6B", fontSize: 12, marginBottom: 16 }}>Complete these to earn coins and level up.</div>

            {/* Progress bar */}
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <span style={{ fontSize: 12, color: "#8C7B6B" }}>{doneTodayCount} of {MOCK_ACTIONS.length} done</span>
              <span style={{ fontSize: 12, color: "#C9952A", fontFamily: "'DM Mono',monospace" }}>+{MOCK_ACTIONS.filter(a=>a.done).reduce((s,a)=>s+a.coins,0)} 🪙</span>
            </div>
            <div style={{ height: 5, background: "#F3EDE3", borderRadius: 3, marginBottom: 16, overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${(doneTodayCount / MOCK_ACTIONS.length) * 100}%`, background: "#C9952A", borderRadius: 3, transition: "width 0.8s ease" }} />
            </div>

            {MOCK_ACTIONS.map(a => (
              <div key={a.id} className="aw-action"
                style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 8px", borderRadius: 8, cursor: "pointer", transition: "background 0.15s", opacity: a.done ? 0.5 : 1 }}>
                <div style={{ width: 20, height: 20, borderRadius: 6, border: `1.5px solid ${a.done ? "#5A7A5C" : "#E2D9CE"}`, background: a.done ? "#5A7A5C" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  {a.done && <span style={{ color: "white", fontSize: 10 }}>✓</span>}
                </div>
                <span style={{ fontSize: 13, color: a.done ? "#B5A898" : "#2C1810", flex: 1, textDecoration: a.done ? "line-through" : "none" }}>{a.label}</span>
                <span style={{ fontSize: 12, color: "#C9952A", fontFamily: "'DM Mono',monospace" }}>+{a.coins}🪙</span>
              </div>
            ))}
          </div>
        </div>

        {/* ── KNOWLEDGE GRAPH + GAPS ────────────────────────────── */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20, marginBottom: 20 }}>
          <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 24, animation: "fadeUp 0.5s 0.1s ease both" }}>
            <KnowledgeGraph completedIds={completedIds} />
          </div>
          <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 24, animation: "fadeUp 0.5s 0.15s ease both" }}>
            <GapDetection completedIds={completedIds} />
          </div>
        </div>

        {/* ── ACTIVE VIDEOS ─────────────────────────────────────── */}
        <div style={{ background: "white", border: "1px solid var(--border)", borderRadius: 18, padding: 24, animation: "fadeUp 0.5s 0.2s ease both" }}>
          <div style={{ fontFamily: "'Fraunces', serif", fontSize: 15, color: "#2C1810", fontWeight: 500, marginBottom: 16 }}>▶ Active Videos</div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))", gap: 12 }}>
            {[
              { title: "React Hooks Full Course",   mode: "Grow",    pct: 45, chapters: "2/4", color: "#C4622D", bg: "#FDF0E8", border: "#F0C4A8", route: "/grow" },
              { title: "Node.js REST API Tutorial", mode: "Grow",    pct: 10, chapters: "1/6", color: "#C4622D", bg: "#FDF0E8", border: "#F0C4A8", route: "/grow" },
              { title: "How to Build Deep Work",    mode: "Collect", pct: 80, chapters: null,  color: "#5A7A5C", bg: "#EEF5EE", border: "#C2D9C3", route: "/collect" },
            ].map(v => (
              <div key={v.title} className="aw-video-card"
                style={{ background: "#FAF7F2", border: "1px solid #E2D9CE", borderRadius: 14, padding: "16px", transition: "all 0.2s", cursor: "pointer" }}
                onClick={() => navigate(v.route)}>
                <div style={{ display: "inline-block", background: v.bg, border: `1px solid ${v.border}`, color: v.color, fontSize: 10, fontWeight: 600, padding: "2px 8px", borderRadius: 20, textTransform: "uppercase", letterSpacing: "0.06em", marginBottom: 8 }}>{v.mode}</div>
                <div style={{ color: "#2C1810", fontSize: 13, fontWeight: 500, marginBottom: 12, lineHeight: 1.4 }}>{v.title}</div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ color: "#B5A898", fontSize: 11 }}>{v.chapters ? `Chapter ${v.chapters}` : `${v.pct}% done`}</span>
                  <span style={{ color: v.color, fontSize: 11, fontFamily: "'DM Mono',monospace" }}>{v.pct}%</span>
                </div>
                <div style={{ height: 4, background: "#F3EDE3", borderRadius: 2, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${v.pct}%`, background: v.color, borderRadius: 2 }} />
                </div>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}