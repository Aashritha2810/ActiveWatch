import { useNavigate, useLocation } from "react-router-dom";

export default function Nav() {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const links = [
    { label: "Home",       route: "/" },
    { label: "Dashboard",  route: "/dashboard" },
    { label: "Grow",       route: "/grow" },
    { label: "Collect",    route: "/collect" },
    { label: "Unwind",     route: "/unwind" },
  ];

  return (
    <nav style={{
      position: "sticky", top: 0, zIndex: 50,
      background: "rgba(250,247,242,0.92)",
      backdropFilter: "blur(12px)",
      borderBottom: "1px solid var(--border)",
      padding: "0 40px",
      display: "flex", alignItems: "center", justifyContent: "space-between",
      height: 57,
    }}>
      <div
        onClick={() => navigate("/")}
        style={{ fontFamily: "'Fraunces', serif", fontSize: 18, color: "#2C1810", cursor: "pointer", fontWeight: 500, letterSpacing: "-0.3px" }}
      >
        ⚡ ActiveWatch
      </div>
      <div style={{ display: "flex", gap: 4 }}>
        {links.map(l => (
          <button
            key={l.route}
            onClick={() => navigate(l.route)}
            style={{
              background: pathname === l.route ? "#FDF0E8" : "none",
              border: pathname === l.route ? "1px solid #F0C4A8" : "1px solid transparent",
              borderRadius: 8,
              padding: "6px 14px",
              color: pathname === l.route ? "#C4622D" : "#8C7B6B",
              fontSize: 13,
              fontWeight: pathname === l.route ? 500 : 400,
              cursor: "pointer",
              fontFamily: "'DM Sans', sans-serif",
              transition: "all 0.15s",
            }}
          >
            {l.label}
          </button>
        ))}
      </div>
    </nav>
  );
}