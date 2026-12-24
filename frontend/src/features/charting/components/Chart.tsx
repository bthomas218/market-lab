import { observedNumber } from "../../market/lib/feedback";
import type { TradeOutcome } from "../../market/lib/market";
import { useState } from "react";
import { baseline, type Market, type Outcome, type UnitOutcome } from "../../market/lib/market";

import {levels,type initialView} from "../../market/lib/simulation";
const ticks = (count: number) => Array.from({ length: count + 1 }, (_, i) => i);
export function CurveKey({ estimates, reference, wedge }: {
  estimates?: { demand: number; supply: number };
  reference?: string;
  wedge?: boolean;
}) {
  return <div className="curveKey">
    <span>{wedge ? "●" : "↘"} Demand{estimates && " (" + estimates.demand + ")"}</span>
    <span>{wedge ? "■" : "↗"} Supply{estimates && " (" + estimates.supply + ")"}</span>
    {reference && <span>┄ {reference}</span>}
  </div>;
}
const constrain = (n: number, min: number, max: number) =>
  Math.max(min, Math.min(max, n));

// Static geometry keeps grid strokes one CSS pixel wide at any aspect ratio.
export const paper = (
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
  view,setView, trade, anchor, commodity,
  unit,
  outcome,
  market,
  original,
  guides,
}: {
  anchor?: Market;
  commodity?: string;
  trade: TradeOutcome | null;
  view:typeof initialView;
  setView:(v:typeof initialView)=>void;
  unit: UnitOutcome | null;
  outcome: Outcome | null;
  market: Market;
  original: boolean;
  guides: boolean;
}) {

  const fmt = anchor ? observedNumber : (value: number) => Number(value.toFixed(2));
  const [hover, setHover] = useState<{ q: number; p: number } | null>(null);
  const { left, bottom, level } = view;
  const spanQ = anchor ? Math.max(2 * anchor.quantity, 1.2 * Math.max(market.quantity, trade?.supplied ?? 0, trade?.demanded ?? 0, outcome?.demanded ?? 0, outcome?.supplied ?? 0, unit?.traded ?? 0)) : 120;
  const spanP = anchor ? Math.max(2 * anchor.price, 1.2 * Math.max(market.price, trade?.buyerPrice ?? 0, trade?.sellerPrice ?? 0, outcome?.limit.price ?? 0, unit?.buyerPrice ?? 0, unit?.sellerPrice ?? 0)) : 40;
  const width = spanQ * levels[level], height = spanP * levels[level];
  const x = (q: number) => ((q - left) / width) * 100;
  const y = (p: number) => 100 - ((p - bottom) / height) * 100;
  const cx = x(market.quantity),
    cy = y(market.price);
  function zoom(next: number) {
    const scale = levels[next];
    if (anchor) {
      setHover(null);
      return setView({level:next,
        left: Math.max(0,(trade?.consumption ?? unit?.traded ?? market.quantity) - spanQ * scale / 2),
        bottom: Math.max(0,(trade?.domesticPrice ?? outcome?.price ?? market.price) - spanP * scale / 2)});
    }
    setView({
      level: next,
      left: constrain(
        Math.round((unit?.traded ?? market.quantity) - 60 * scale),
        0,
        Math.max(0, 120 - 120 * scale),
      ),
      bottom: unit
        ? Math.round((unit.buyerPrice + unit.sellerPrice) / 2 - 20 * scale)
        : constrain(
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
              dy={top < 25 ? 24 : -12}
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
  const traded = unit?.traded ?? outcome?.traded ?? market.quantity;
  const paid = outcome?.price ?? market.price;
  const tx = x(traded);
  const by = y(unit?.buyerPrice ?? paid);
  const sy = y(unit?.sellerPrice ?? paid);
  function area(priceAt: (quantity: number) => number, price: number, quantity = traded) {
    return [
      [0, price],
      [0, priceAt(0)],
      [quantity, priceAt(quantity)],
      [quantity, price],
    ].map(([q, p]) => `${x(q)},${y(p)}`).join(" ");
  }
  const limitY = outcome ? y(outcome.limit.price) : 0;
  const visible = cx >= 0 && cx <= 100 && cy >= 0 && cy <= 100;
  return (
    <>
    <CurveKey wedge={!!unit} reference={original ? (anchor ? "Baseline" : "Original") : undefined} />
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
        <span className="priceAxis">Price (${commodity && "/"+commodity})</span>
        <span className="quantityAxis">Quantity{commodity && " (million "+commodity+"s)"}</span>
        {ticks(12).map((i) => (
          <span
            key={i}
            className="xtick" aria-hidden="true" hidden={!!anchor && i % 2 !== 0}
            style={{ left: (i / 12) * 100 + "%" }}
          >
            {anchor ? Math.round(left + i * width / 12) : fmt(left + (i * width) / 12)}
          </span>
        ))}
        {ticks(8).map((i) => (
          <span
            key={i}
            className="ytick" aria-hidden="true"
            style={{ bottom: (i / 8) * 100 + "%" }}
          >
            {fmt(bottom + (i * height) / 8)}
          </span>
        ))}
        <svg
          width="100%"
          height="100%"
          role="img"
          aria-label={outcome ? outcome.limit.kind + " at $" + fmt(outcome.limit.price) + ", " + outcome.status : trade ? trade.status + ", buyers pay $" + fmt(trade.buyerPrice) + ", sellers receive $" + fmt(trade.sellerPrice) : unit ? `${unit.policy.kind}: ${fmt(traded)} units, buyers pay $${fmt(unit.buyerPrice)}, sellers receive $${fmt(unit.sellerPrice)}` : `Demand and supply intersect at quantity ${fmt(market.quantity)}, price $${fmt(market.price)}`}
        >
          {paper}
          {traded > 0 && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none"
              overflow="hidden" pointerEvents="none" fillOpacity={0.17}>
              <polygon points={area(market.demandPrice, trade?.buyerPrice ?? unit?.buyerPrice ?? paid, trade?.consumption)} fill="var(--red)" />
              <polygon points={area(market.supplyPrice, trade?.domesticPrice ?? unit?.sellerPrice ?? paid, trade?.production)} fill="var(--green)" />
            </svg>
          )}
          {unit && (
            <g fill="#fa7e19">
              <pattern id="subsidy" patternUnits="userSpaceOnUse" width="7" height="7">
                <path d="M0 7L7 0" stroke="#fa7e19" strokeWidth="2" />
              </pattern>
              <rect x={x(0) + "%"} width={tx - x(0) + "%"}
                y={Math.min(by, sy) + "%"} height={Math.abs(by - sy) + "%"}
                fill={unit.policy.kind === "Tax" ? "#fa7e19" : "url(#subsidy)"}
                opacity={unit.policy.kind === "Tax" ? 0.28 : 0.65} />
            </g>
          )}
          {original && curves(anchor ?? baseline, true)}
          {curves(market)}
          {original && anchor && <circle cx={x(anchor.quantity)+"%"} cy={y(anchor.price)+"%"} r="8" stroke="var(--muted)" strokeWidth="2" fill="none"/>}
          {unit && (
            <g strokeWidth="2">
              {guides && (
                <g strokeDasharray="7 5">
                  <line x2={tx + "%"} y1={by + "%"} y2={by + "%"} stroke="var(--red)" />
                  <line x2={tx + "%"} y1={sy + "%"} y2={sy + "%"} stroke="var(--green)" />
                  <line x1={tx + "%"} x2={tx + "%"} y1={Math.max(by, sy) + "%"} y2="100%" stroke="var(--blue)" />
                </g>
              )}
              <line x1={tx + "%"} x2={tx + "%"} y1={by + "%"} y2={sy + "%"} stroke="#fa7e19" strokeWidth="4" />
              <circle cx={cx + "%"} cy={cy + "%"} r="5" fill="var(--blue)" opacity=".5" />
              <circle cx={tx + "%"} cy={by + "%"} r="5" fill="var(--red)" />
              <rect x={tx + "%"} y={sy + "%"} width="10" height="10" transform="translate(-5 -5)" fill="var(--green)" />
            </g>
          )}
          {!trade && !unit && guides && visible && (
            <g stroke="var(--blue)" strokeWidth="2" strokeDasharray="7 5">
              <line x2={cx + "%"} y1={cy + "%"} y2={cy + "%"} />
              <line x1={cx + "%"} x2={cx + "%"} y1={cy + "%"} y2="100%" />
            </g>
          )}
          {trade && <g fontSize="12" fontWeight="600">
            <circle cx={cx+"%"} cy={cy+"%"} r="5" fill="var(--blue)" opacity=".45"/>
            {trade.quotaRent > 0 &&
              <rect x={x(trade.production)+"%"} y={y(trade.domesticPrice)+"%"}
                width={x(trade.imports)-x(0)+"%"}
                height={y(trade.worldPrice+trade.tariff)-y(trade.domesticPrice)+"%"}
                fill="#009c99" opacity=".48"/>}
            {trade.tariffRevenue > 0 &&
              <rect x={x(trade.production)+"%"} y={y(trade.worldPrice+trade.tariff)+"%"}
                width={x(trade.imports)-x(0)+"%"} height={y(0)-y(trade.tariff)+"%"} fill="#fa7e19" opacity=".32"/>}
            {trade.welfare.deadweightLoss > 0 &&
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" fill="var(--policy)" opacity=".32">
                  {[0,1].map((i) => {
                    const q = i ? trade.consumption : trade.production;
                    const free = i ? market.demand(trade.worldPrice) : market.supply(trade.worldPrice);
                    const edge = Math.max(0,free);
                    const inverse = i ? market.demandPrice : market.supplyPrice;
                    return <polygon key={i} points={[[q,inverse(q)],[q,trade.worldPrice],
                      [edge,trade.worldPrice],[edge,inverse(edge)]]
                      .map(([a,b]) => x(a)+","+y(b)).join(" ")}/>;
                  })}
                </svg>}
            {([[trade.worldPrice,"World","var(--policy)"],[trade.domesticPrice,"Domestic","var(--blue)"]] as const).map(([price,label,color],i) =>
              i && price === trade.worldPrice ? null :
              <g key={label} fill={color}>
                <line x2="100%" y1={y(price)+"%"} y2={y(price)+"%"} stroke={color} strokeWidth="2" strokeDasharray={i ? undefined : "7 4"}/>
                <text x={i ? "99%" : "1%"} textAnchor={i ? "end" : "start"} y={y(price)+"%"} dy={y(price)<8 ? 16 : -6}>
                  {trade.worldPrice === trade.domesticPrice ? "World = domestic" : label} ${fmt(price)}
                </text>
              </g>)}
            {[trade.production, trade.consumption].map((q,i) =>
              <g key={i} fill={i ? "var(--red)" : "var(--green)"}>
                {guides && <line x1={x(q)+"%"} x2={x(q)+"%"} y1={y(i ? trade.buyerPrice : trade.domesticPrice)+"%"} y2="100%" stroke="var(--muted)" strokeDasharray="4 4"/>}
                <circle cx={x(q)+"%"} cy={y(i ? trade.buyerPrice : trade.domesticPrice)+"%"} r="5"/>
              </g>)}
            {!!(trade.imports || trade.exports) && (
              <line x1={x(trade.production)+"%"} x2={x(trade.consumption)+"%"} y1={y(trade.domesticPrice)+"%"} y2={y(trade.domesticPrice)+"%"} stroke="var(--blue)" strokeWidth="5"/>
            )}
          </g>}
          {outcome && (
            <g stroke="var(--policy)" strokeWidth="2">
              <line
                y1={limitY + "%"}
                y2={limitY + "%"}
                x2="100%"
                strokeDasharray="9 5"
              />
              {outcome.binding && (
                <>
                  <line
                    x1={x(outcome.supplied) + "%"}
                    x2={x(outcome.demanded) + "%"}
                    y1={limitY + "%"}
                    y2={limitY + "%"}
                    strokeWidth="5"
                  />
                  <circle
                    cx={x(outcome.demanded) + "%"}
                    cy={limitY + "%"}
                    r="6"
                    fill="var(--red)"
                    stroke="var(--paper)"
                  />
                  <circle
                    cx={x(outcome.supplied) + "%"}
                    cy={limitY + "%"}
                    r="6"
                    fill="var(--green)"
                    stroke="var(--paper)"
                  />
                </>
              )}
            </g>
          )}
          {hover && (
            <g data-hover="" stroke="var(--muted)" strokeDasharray="3 4">
              <line x1={x(hover.q) + "%"} x2={x(hover.q) + "%"} y2="100%" />
              <line x2="100%" y1={y(hover.p) + "%"} y2={y(hover.p) + "%"} />
            </g>
          )}
        </svg>
        {outcome && (
          <span
            className="policyLabel"
            style={{
              top: constrain(limitY, 0, 100) + "%",
              transform:
                limitY < 12
                  ? "translateY(5px)"
                  : "translateY(calc(-100% - 5px))",
            }}
          >
            {outcome.limit.kind} ${fmt(outcome.limit.price)}{" "}
            {limitY < 0 ? "↑" : limitY > 100 ? "↓" : ""}
          </span>
        )}
        {!trade && !unit && visible && (
          <div className="point" style={{ left: cx + "%", top: cy + "%" }}>
            <div
              className="bubble"
              style={{
                [cx > 50 ? "right" : "left"]: 14,
                [cy < 20 || (outcome && limitY < cy && cy - limitY < 20)
                  ? "top"
                  : "bottom"]: 18,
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
            Q {fmt(hover.q)} · ${fmt(hover.p)}
          </div>
        )}
      </div>
      {(unit ? tx < 0 || tx > 100 || Math.min(by, sy) < 0 || Math.max(by, sy) > 100 : !visible) && (
        <button className="recenter" onClick={() => zoom(2)}>
          {unit ? "Show policy" : "Show equilibrium"}
        </button>
      )}
      <GraphTools canIncrease={level < levels.length - 1} canDecrease={level > 0}
        increase={() => zoom(level + 1)} decrease={() => zoom(level - 1)}
        reset={() => setView({ level: 2, left: 0, bottom: 0 })} />
    </div>
    </>
  );
}

export function GraphTools({canIncrease, canDecrease, increase, decrease, reset}: {
  canIncrease: boolean;
  canDecrease: boolean;
  increase: () => void;
  decrease: () => void;
  reset: () => void;
}) {
  return (
      <div className="tools">
        <button
          aria-label="Zoom in"
          disabled={!canIncrease}
          onClick={increase}
        >
          +
        </button>
        <button
          aria-label="Zoom out"
          disabled={!canDecrease}
          onClick={decrease}
        >
          −
        </button>
        <button aria-label="Reset graph view" onClick={reset}>
          <svg aria-hidden="true"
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
  );
}
