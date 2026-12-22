import { useState } from "react";
import { baseline, type Market } from "./market";

const ticks = (n: number) => Array.from({ length: n + 1 }, (_, i) => i);
const x = (q: number) => (q / 120) * 100 + "%";
const y = (p: number) => ((40 - p) / 40) * 100 + "%";

function Curves({
  market,
  original = false,
}: {
  market: Market;
  original?: boolean;
}) {
  return (
    <g
      strokeWidth={original ? 2 : 3.5}
      opacity={original ? 0.5 : 1}
      strokeDasharray={original ? "7 5" : undefined}
    >
      <line
        x1={x(market.demand(40))}
        x2={x(market.demand(0))}
        y2="100%"
        stroke="var(--blue)"
      />
      <line
        x1={x(market.supply(40))}
        x2={x(market.supply(0))}
        y2="100%"
        stroke="var(--orange)"
      />
    </g>
  );
}

export function Chart({
  market,
  changed,
}: {
  market: Market;
  changed: boolean;
}) {
  const [hover, setHover] = useState<{ p: number; q: number } | null>(null);
  const cx = x(market.quantity),
    cy = y(market.price);
  return (
    <>
      <div className="plot">
        <span className="absolute -left-16 top-1/2 -rotate-90 -translate-y-1/2">
          Price ($)
        </span>
        {ticks(8).map((i) => (
          <span
            key={i}
            className="absolute right-full mr-2 -translate-y-1/2"
            style={{ top: y(i * 5) }}
          >
            {i * 5}
          </span>
        ))}
        {ticks(12).map((i) => (
          <span
            key={i}
            className={`absolute top-full mt-2 -translate-x-1/2 ${i % 2 ? "hidden sm:block" : ""}`}
            style={{ left: x(i * 10) }}
          >
            {i * 10}
          </span>
        ))}
        <svg
          width="100%"
          height="100%"
          className="overflow-visible cursor-crosshair"
          role="img"
          aria-label={`Supply meets demand at quantity ${market.quantity.toFixed(2)}, price $${market.price.toFixed(2)}`}
          onPointerLeave={() => setHover(null)}
          onPointerMove={(event) => {
            const r = event.currentTarget.getBoundingClientRect();
            setHover({
              q: (120 * (event.clientX - r.left)) / r.width,
              p: (40 * (r.bottom - event.clientY)) / r.height,
            });
          }}
        >
          <defs>
            <clipPath id="bounds">
              <rect width="100%" height="100%" />
            </clipPath>
          </defs>
          <g stroke="var(--line)">
            {ticks(12).map((i) => (
              <line key={i} x1={x(i * 10)} x2={x(i * 10)} y2="100%" />
            ))}
            {ticks(8).map((i) => (
              <line key={i} y1={y(i * 5)} y2={y(i * 5)} x2="100%" />
            ))}
          </g>
          <g clipPath="url(#bounds)">
            {changed && <Curves market={baseline} original />}
            <Curves market={market} />
          </g>
          <g stroke="var(--teal)" strokeDasharray="6 5" strokeWidth="2">
            <line y1={cy} y2={cy} x2={cx} />
            <line x1={cx} x2={cx} y1={cy} y2="100%" />
          </g>
          <circle
            cx={cx}
            cy={cy}
            r="9"
            fill="var(--teal)"
            stroke="var(--panel)"
            strokeWidth="3"
          />
          {hover && (
            <g stroke="currentColor" strokeDasharray="3 4" opacity=".6">
              <line x1={x(hover.q)} x2={x(hover.q)} y2="100%" />
              <line y1={y(hover.p)} y2={y(hover.p)} x2="100%" />
            </g>
          )}
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute rounded-md bg-slate-900 text-white px-3 py-2 whitespace-nowrap shadow"
            style={{
              left: x(hover.q),
              top: y(hover.p),
              transform: `translate(${hover.q > 60 ? "-105%" : "5%"},${hover.p < 20 ? "-120%" : "20%"})`,
            }}
          >
            Q {hover.q.toFixed(1)} · ${hover.p.toFixed(2)}
          </div>
        )}
      </div>
      <div className="text-center mt-9 text-sm">Quantity</div>
      <div className="legend flex justify-center flex-wrap gap-x-5 gap-y-2 mt-4">
        <span>
          <i className="bg-(--blue)" />
          Demand
        </span>
        <span>
          <i className="bg-(--orange)" />
          Supply
        </span>
        <span>
          <b className="rounded-full size-3 bg-(--teal)" />
          Equilibrium
        </span>
        <span>
          <i className="border-t-2 border-dashed" />
          Original
        </span>
      </div>
    </>
  );
}
