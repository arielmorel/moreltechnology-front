"use client";

// Lightweight CSS-only snowfall. Flake positions are derived from the index (no
// randomness) so server and client markup always match. Hidden for users who
// prefer reduced motion. Never intercepts clicks.

const FLAKES = Array.from({ length: 28 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 3 + ((i * 7) % 5),
  duration: 12 + ((i * 5) % 11),
  delay: -((i * 3) % 14),
  drift: ((i % 2 === 0 ? 1 : -1) * (10 + ((i * 11) % 30))),
  opacity: 0.35 + ((i * 13) % 50) / 100,
}));

export function Snowfall() {
  return (
    <div
      aria-hidden="true"
      className="snowfall pointer-events-none fixed inset-0 z-[5] overflow-hidden"
    >
      {FLAKES.map((f, i) => (
        <span
          key={i}
          className="snowflake"
          style={{
            left: `${f.left}%`,
            width: f.size,
            height: f.size,
            opacity: f.opacity,
            animationDuration: `${f.duration}s`,
            animationDelay: `${f.delay}s`,
            ["--drift" as string]: `${f.drift}px`,
          }}
        />
      ))}
      <style>{`
        .snowflake {
          position: absolute;
          top: -10px;
          border-radius: 9999px;
          background: #fff;
          border: 1px solid rgba(148, 163, 184, 0.6);
          box-shadow: 0 0 4px rgba(148, 163, 184, 0.7);
          animation-name: snowfall-drop;
          animation-timing-function: linear;
          animation-iteration-count: infinite;
        }
        @keyframes snowfall-drop {
          to { transform: translate3d(var(--drift), 105vh, 0); }
        }
        @media (prefers-reduced-motion: reduce) {
          .snowfall { display: none; }
        }
      `}</style>
    </div>
  );
}
