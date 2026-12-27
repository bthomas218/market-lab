import { Analyst } from "../../copilot/components/Analyst";
import { observedNumber as fmt } from "../lib/feedback";
import { MarketWorkspace } from "./MarketWorkspace";
import { useState } from "react";
import { CurveKey, GraphTools, paper } from "../../charting/components/Chart";
import { solve, defaults } from "../lib/market";
import {
  lookup,
  markets,
  years,
  validEstimates,
  type Commodity,
  type MarketObservation,
} from "../lib/observations";

export function MarketLoader({loaded, load, simulate}: {
  loaded?: MarketObservation;
  load: (row: MarketObservation) => void;
  simulate?: (row: MarketObservation) => void;
}) {
  const [market, setMarket] = useState<Commodity>(loaded?.market ?? "Wheat");
  const [year, setYear] = useState(loaded?.year ?? 2023);

  const o = lookup(market, year);
  const [inputs, setInputs] = useState([String(loaded?.demand ?? -0.3), String(loaded?.supply ?? 0.4)]);
  const [d, s] = inputs.map(Number);
  const valid = validEstimates(d, s);
  function edit(next: string[]) {
    setInputs(next);
    const [demand, supply] = next.map(Number);
    if (
      simulate && loaded &&
      loaded.market === market &&
      loaded.year === year &&
      validEstimates(demand, supply)
    ) {
      load({ ...loaded, demand, supply });
    }
  }
  function reset(row = o) {
    if (row && simulate) load(row);
    if (row && loaded?.market === row.market && loaded.year === row.year)
      setInputs([String(loaded.demand), String(loaded.supply)]);
    else if (row) setInputs([String(row.demand), String(row.supply)]);
  }

  return (
    <>
        <label>
          Market
          <select
            value={market}
            onChange={(e) => {
              const next = e.target.value as Commodity;
              setMarket(next);
              reset(lookup(next, year));
            }}
          >
            {markets.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </label>
        <label>
          Country
          <select>
            <option>United States</option>
          </select>
        </label>
        <label>
          Reference year
          <select
            value={year}
            onChange={(e) => {
              setYear(+e.target.value);
              reset(lookup(market, +e.target.value));
            }}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
        </label>
        {!o ? (
          <p role="alert">No verified observation for this selection.</p>
        ) : (
          <>
            <button
              className="loadMarket w-full bg-[#2465cf] text-white justify-center font-semibold py-3 rounded-md hover:bg-blue-800"
              disabled={!valid}
              onClick={() => (simulate ?? load)({ ...o, demand: d, supply: s })}
            >
              {simulate ? "Simulate this market →" : "Load market data"}
            </button>
            <details className="loaderGroup space-y-2">
              <summary>Data sources</summary>
              <a href={o.priceUrl} target="_blank" rel="noreferrer">
                {o.priceLabel} ↗
              </a>
              <a href={o.quantityUrl} target="_blank" rel="noreferrer">
                {o.quantityLabel} ↗
              </a>
              <p>{o.period}.</p>
            </details>
            <details className="loaderGroup space-y-3" open>
              <summary>Elasticity estimates</summary>
              <div className="flex justify-between gap-3">
                <p>Demand is negative here. Simulation sliders use its positive magnitude.</p>
                <button
                  onClick={() => edit([String(o.demand), String(o.supply)])}
                >
                  Reset
                </button>
              </div>
              {["Demand", "Supply"].map((side, i) => (
                <label key={side} className="flex justify-between items-center">
                  {side}
                  <input
                    type="number"
                    step="0.01"
                    value={inputs[i]}
                    onChange={(e) =>
                      edit(inputs.map((v, j) => (i === j ? e.target.value : v)))
                    }
                  />
                </label>
              ))}
              {!valid && (
                <div role="alert">
                  Enter negative demand and positive supply elasticities.
                </div>
              )}
              <p>
                {o.note}{" "}
                <a href={o.study} target="_blank" rel="noreferrer">
                  Research ↗
                </a>
              </p>
            </details>
          </>
        )}
    </>
  );
}

export function RealMarket({ simulate, active, open, close }: { active:boolean; open:boolean; close:()=>void; simulate: (row: MarketObservation) => void }) {
  const [loaded, load] = useState(() => lookup("Wheat", 2023)!);
  return (
    <>
    <Analyst key={loaded.market} row={loaded} {...{active,open,close}} />
    <MarketWorkspace mode="real" controls={
      <div className="p-5 space-y-4">
        <h2>Historical Market</h2>
        <p>Explore observed prices and quantities. Adjust the estimates to see how the modeled curves change.</p>
        <MarketLoader loaded={loaded} load={load} simulate={simulate} />
      </div>
    }>
      <Plot key={loaded.market + loaded.year} row={loaded} />
    </MarketWorkspace></>
  );
}

function Plot({ row: o }: { row: MarketObservation }) {
  const [zoom, setZoom] = useState(1);
  const [cursor, setCursor] = useState("");
  const m = solve(
    { ...defaults, demandElasticity: -o.demand, supplyElasticity: o.supply },
    o,
  );
  const ph = (o.price * 0.5) / zoom;
  const qh =
    (o.quantity * Math.min(0.9, Math.max(0.02, -o.demand, o.supply) * 0.65)) /
    zoom;
  const x = (q: number) => 400 + (400 * (q - o.quantity)) / qh;
  const price = (y: number) => o.price + ph * (1 - y / 250);
  const qty = (x: number) => o.quantity + qh * (x / 400 - 1);
  return (
    <>
      <div className="marketHeading">
        <h2>{o.market} · {o.country} · {o.year}</h2>
        <p>{o.period}</p>
      </div>
      <div className="marketNumbers" aria-live="polite">
        <div>Observed price<b>${fmt(o.price)} / {o.unit}</b></div>
        <div>Observed quantity<b>{fmt(o.quantity)} million {o.unit}s</b></div>
      </div>
      <CurveKey estimates={o} />
      <svg
        className="historicalPlot w-full flex-1 min-h-0"
        viewBox="0 0 960 610"
        role="img"
        aria-label={`Estimated curves through the observed ${o.market} price of $${fmt(o.price)} per ${o.unit} and quantity of ${fmt(o.quantity)} million ${o.unit}s.`}
      >
        <svg
          x="112"
          y="24"
          width="800"
          height="500"
          overflow="hidden"
          onPointerLeave={() => setCursor("")}
          onPointerMove={(e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setCursor(
              "Q " +
                fmt(qty((800 * (e.clientX - r.left)) / r.width)) +
                " · $" +
                fmt(price((500 * (e.clientY - r.top)) / r.height)),
            );
          }}
        >
          {paper}
          <path
            d="M0 250H400V500"
            stroke="currentColor"
            strokeDasharray="6 6"
            fill="none"
          />
          {[m.supply, m.demand].map((curve, i) => (
            <line
              key={i}
              stroke={i ? "var(--red)" : "var(--green)"}
              strokeWidth="4"
              x1={x(curve(price(0)))}
              x2={x(curve(price(500)))}
              y2="500"
            />
          ))}
          <circle cx="400" cy="250" r="7" fill="currentColor" />
        </svg>
        <g fill="currentColor" textAnchor="middle" fontSize="16">
          {Array.from({ length: 9 }, (_, i) => (
            <g key={i}>
              <text x="102" y={30 + i * 62.5} textAnchor="end">
                {fmt(price(i * 62.5))}
              </text>
              {i % 2 === 0 && (
                <text x={112 + i * 100} y="552" textAnchor={i === 0 ? "start" : i === 8 ? "end" : "middle"}>
                  {fmt(qty(i * 100))}
                </text>
              )}
            </g>
          ))}
          <text transform="translate(19 274) rotate(-90)">
            Price ($/{o.unit})
          </text>
          <text x="512" y="590">
            Quantity (million {o.unit}s)
          </text>
        </g>
      </svg>
      <div className="plotFooter flex justify-between items-center gap-3">
        <p>
          {cursor ||
            "Approximate curves assume the observed point is equilibrium. One observation cannot identify both curves."}
        </p>
        <GraphTools canIncrease={zoom < 4} canDecrease={zoom > 1}
          increase={() => setZoom(zoom * 2)} decrease={() => setZoom(zoom / 2)}
          reset={() => setZoom(1)} />
      </div>
    </>
  );
}
