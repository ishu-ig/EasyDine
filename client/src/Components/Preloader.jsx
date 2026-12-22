import React, { useEffect, useState } from "react";

export default function Preloader({ visible, progress = 0 }) {
  const [shouldRender, setShouldRender] = useState(visible);

  useEffect(() => {
    if (visible) {
      setShouldRender(true);
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
      const timer = setTimeout(() => setShouldRender(false), 450);
      return () => clearTimeout(timer);
    }

    return () => {
      document.body.style.overflow = "";
    };
  }, [visible]);

  if (!shouldRender) return null;

  const pct = Math.max(8, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading EazyDine"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 99999,
        background: "linear-gradient(135deg, #FDF6EE 0%, #FFF8F0 60%, #FDEEE2 100%)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        opacity: visible ? 1 : 0,
        pointerEvents: visible ? "all" : "none",
        transition: "opacity 0.4s ease",
      }}
    >
      <style>{`
        @keyframes ed-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes ed-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.06); opacity: 0.85; }
        }
      `}</style>

      <div
        style={{
          position: "relative",
          width: 84,
          height: 84,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 20,
        }}
      >
        <div
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "50%",
            border: "3px solid rgba(200, 64, 10, 0.14)",
            borderTopColor: "var(--primary, #c84010)",
            animation: "ed-spin 0.85s linear infinite",
          }}
        />
        <i
          className="fa fa-utensils"
          style={{
            fontSize: "1.65rem",
            color: "var(--primary, #c84010)",
            animation: "ed-pulse 1.6s ease-in-out infinite",
          }}
        />
      </div>

      <h1
        style={{
          fontFamily: "'Playfair Display', serif",
          fontWeight: 900,
          fontSize: "2rem",
          margin: "0 0 8px",
          letterSpacing: "-0.01em",
        }}
      >
        <span style={{ color: "var(--primary, #c84010)" }}>Eazy</span>
        <span style={{ color: "var(--accent, #1c1009)" }}>Dine</span>
      </h1>

      <p
        style={{
          fontFamily: "'DM Sans', sans-serif",
          fontSize: "0.9rem",
          color: "var(--gray, #6b7280)",
          margin: "0 0 22px",
        }}
      >
        Preparing fresh menus &amp; dining experiences...
      </p>

      <div
        style={{
          width: 220,
          height: 6,
          background: "rgba(200, 64, 10, 0.12)",
          borderRadius: 999,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${pct}%`,
            height: "100%",
            background: "linear-gradient(90deg, var(--primary, #c84010), var(--secondary, #f4a044))",
            borderRadius: 999,
            transition: "width 0.25s ease",
          }}
        />
      </div>

      <span
        style={{
          marginTop: 10,
          fontSize: "0.78rem",
          fontWeight: 600,
          color: "var(--primary, #c84010)",
          fontFamily: "'DM Sans', sans-serif",
        }}
      >
        {pct}%
      </span>
    </div>
  );
}
