import { useState } from "react";
import { baseline, type Market } from "./market";

const levels = [2, 1.5, 1, 0.75, 0.5, 0.25];
const ticks = (count: number) => Array.from({ length: count + 1 }, (_, i) => i);
const fmt = (value: number) => Number(value.toFixed(2));
const constrain = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

// Static geometry keeps grid strokes one CSS pixel wide at any aspect ratio.
const paper = (
  <g shapeRendering="crispEdges">
    {ticks(60).map((i) => (
      <line
        key={"v" + i}
        x1={(i / 60) * 100 + "%"}
        x2={(i / 60) * 100 + "%"}
        y2="100%"
        stroke={i % 5 ? "var(--minor)" : "var(--major)"}
      />
    ))}
    {ticks(40).map((i) => (
      <line
        key={"h" + i}
        y1={(i / 40) * 100 + "%"}
        y2={(i / 40) * 100 + "%"}
        x2="100%"
        stroke={i % 5 ? "var(--minor)" : "var(--major)"}
      />
    ))}
  </g>
);

export function Chart({
  market,
  original,
  guides,
}: {
  market: Market;
  original: boolean;
  guides: boolean;
}) {
  const [view, setView] = useState({ level: 2, left: 0, bottom: 0 });
  const [hover, setHover] = useState<{ q: number; p: number } | null>(null);
  const { left, bottom, level } = view;
  const width = 120 * levels[level],
    height = 40 * levels[level];
  const x = (q: number) => ((q - left) / width) * 100;
  const y = (p: number) => 100 - ((p - bottom) / height) * 100;
  const cx = x(market.quantity),
    cy = y(market.price);
  function zoom(next: number) {
    const scale = levels[next];
    setView({
      level: next,
      left: constrain(
        Math.round(market.quantity - 60 * scale),
        0,
        Math.max(0, 120 - 120 * scale),
      ),
      bottom: constrain(
        Math.round(market.price - 20 * scale),
        0,
        Math.max(0, 40 - 40 * scale),
      ),
    });
    setHover(null);
  }
  function curves(m: Market, dashed = false) {
    return (["demand", "supply"] as const).map((side) => {
      const a = x(m[side](bottom)),
        b = x(m[side](bottom + height));
      const color = side === "demand" ? "var(--red)" : "var(--green)";
      // Choose the label inside the visible part of the line.
      const start = Math.max(0, Math.min(a, b)),
        end = Math.min(100, Math.max(a, b));
      const pos = start + 0.85 * (end - start);
      const top = (100 * (pos - b)) / (a - b);
      return (
        <g key={side} opacity={dashed ? 0.5 : 1}>
          <line
            x1={a + "%"}
            y1="100%"
            x2={b + "%"}
            y2="0"
            stroke={color}
            strokeWidth={dashed ? 2 : 3.5}
            strokeDasharray={dashed ? "8 6" : undefined}
          />
          {!dashed && end > start && (
            <text
              x={pos + "%"}
              y={top + "%"}
              dy={top < 10 ? 24 : -12}
              textAnchor="middle"
              fill={color}
            >
              {side === "demand" ? "D" : "S"}
            </text>
          )}
        </g>
      );
    });
  }
  const visible = cx >= 0 && cx <= 100 && cy >= 0 && cy <= 100;
  return (
    <div className="canvas">
      <div
        className="plot"
        onPointerLeave={() => setHover(null)}
        onPointerMove={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setHover({
            q: left + (width * (e.clientX - r.left)) / r.width,
            p: bottom + (height * (r.bottom - e.clientY)) / r.height,
          });
        }}
      >
        <span className="priceAxis">Price ($)</span>
        <span className="quantityAxis">Quantity</span>
        {ticks(12).map((i) => (
          <span
            key={i}
            className="xtick"
            style={{ left: (i / 12) * 100 + "%" }}
          >
            {fmt(left + (i * width) / 12)}
          </span>
        ))}
        {ticks(8).map((i) => (
          <span
            key={i}
            className="ytick"
            style={{ bottom: (i / 8) * 100 + "%" }}
          >
            {fmt(bottom + (i * height) / 8)}
          </span>
        ))}
        <svg
          width="100%"
          height="100%"
          role="img"
          aria-label={`Demand and supply intersect at quantity ${fmt(market.quantity)}, price $${fmt(market.price)}`}
        >
          {paper}
          {original && curves(baseline, true)}
          {curves(market)}
          {guides && visible && (
            <g stroke="var(--blue)" strokeWidth="2" strokeDasharray="7 5">
              <line x2={cx + "%"} y1={cy + "%"} y2={cy + "%"} />
              <line x1={cx + "%"} x2={cx + "%"} y1={cy + "%"} y2="100%" />
            </g>
          )}
          {hover && (
            <g stroke="var(--muted)" strokeDasharray="3 4">
              <line x1={x(hover.q) + "%"} x2={x(hover.q) + "%"} y2="100%" />
              <line x2="100%" y1={y(hover.p) + "%"} y2={y(hover.p) + "%"} />
            </g>
          )}
        </svg>
        {visible && (
          <div className="point" style={{ left: cx + "%", top: cy + "%" }}>
            <div
              className="bubble"
              style={{
                [cx > 55 ? "right" : "left"]: 14,
                [cy < 20 ? "top" : "bottom"]: 18,
              }}
            >
              <var>E</var> ({fmt(market.quantity)}, {fmt(market.price)})
            </div>
          </div>
        )}
        {hover && (
          <div
            className="bubble hoverValue"
            style={{
              left: x(hover.q) + "%",
              top: y(hover.p) + "%",
              transform: `translate(${x(hover.q) > 50 ? "-105%" : "5%"},${y(hover.p) > 80 ? "-130%" : "40%"})`,
            }}
          >
            Q {hover.q.toFixed(1)} · ${hover.p.toFixed(2)}
          </div>
        )}
      </div>
      {!visible && (
        <button className="recenter" onClick={() => zoom(2)}>
          Show equilibrium
        </button>
      )}
      <div className="tools">
        <button
          aria-label="Zoom in"
          disabled={level === levels.length - 1}
          onClick={() => zoom(level + 1)}
        >
          +
        </button>
        <button
          aria-label="Zoom out"
          disabled={!level}
          onClick={() => zoom(level - 1)}
        >
          −
        </button>
        <button aria-label="Reset graph view" onClick={() => zoom(2)}>
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
          >
            <path d="M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9" />
          </svg>
        </button>
      </div>
    </div>
  );
}
