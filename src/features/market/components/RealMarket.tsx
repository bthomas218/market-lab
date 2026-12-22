import { useState } from "react";
import { paper } from "../../charting/components/Chart";
import { solve, defaults } from "../lib/market";
import {
  lookup,
  markets,
  years,
  validEstimates,
  type Commodity,
  type MarketObservation,
} from "../lib/observations";

export function MarketLoader({loaded, load, live = false}: {
  loaded?: MarketObservation;
  load: (row: MarketObservation) => void;
  live?: boolean;
}) {
  const [market, setMarket] = useState<Commodity>("Wheat");
  const [year, setYear] = useState(2023);

  const o = lookup(market, year);
  const [inputs, setInputs] = useState(["-0.3", "0.4"]);
  const [d, s] = inputs.map(Number);
  const valid = validEstimates(d, s);
  function edit(next: string[]) {
    setInputs(next);
    const [demand, supply] = next.map(Number);
    if (
      live && loaded &&
      loaded.market === market &&
      loaded.year === year &&
      validEstimates(demand, supply)
    ) {
      load({ ...loaded, demand, supply });
    }
  }
  function reset(row = o) {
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
            <div className="border-t border-(--line) pt-4 space-y-2">
              <h2>Data sources</h2>
              <a href={o.priceUrl} target="_blank" rel="noreferrer">
                {o.priceLabel} ↗
              </a>
              <a href={o.quantityUrl} target="_blank" rel="noreferrer">
                {o.quantityLabel} ↗
              </a>
              <p>{o.period}.</p>
            </div>
            <div className="border-t border-(--line) pt-4 space-y-3">
              <div className="flex justify-between">
                <h2>Elasticity estimates</h2>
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
            </div>
            <button
              className="w-full bg-[#2465cf] text-white justify-center font-semibold py-3 rounded-md hover:bg-blue-800"
              disabled={!valid}
              onClick={() => load({ ...o, demand: d, supply: s })}
            >
              Load market data
            </button>
          </>
        )}
    </>
  );
}

export function RealMarket() {
  const [loaded, load] = useState<MarketObservation>();
  return (
    <main className="real">
      <aside className="p-6 space-y-4">
        <h2 className="text-2xl">Historical Market</h2>
        <MarketLoader loaded={loaded} load={load} live />
      </aside>
      <div className="stage">
        {loaded ? (
          <Plot key={loaded.market + loaded.year} row={loaded} />
        ) : (
          <>
            <svg className="absolute inset-0 w-full h-full" aria-hidden>
              {paper}
            </svg>
            <div className="relative m-auto text-center bg-(--paper) p-5">
              <h2 className="justify-center">Explore a historical market</h2>
              <p>
                Choose a market and year, then load market data to see the
                curves.
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}

const fmt = (n: number) =>
  n.toLocaleString("en-US", { maximumFractionDigits: 3 });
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
      <h2 className="text-2xl">
        {o.market} · {o.country} · {o.year}
      </h2>
      <p>{o.period}</p>
      <div className="flex flex-wrap gap-x-5 mt-4 font-semibold">
        <span style={{ color: "var(--green)" }}>━ Supply ({o.supply})</span>
        <span style={{ color: "var(--red)" }}>━ Demand ({o.demand})</span>
        <span>
          ● Observed · ${fmt(o.price)} / {o.unit} · {fmt(o.quantity)} million{" "}
          {o.unit}s
        </span>
      </div>
      <svg
        className="w-full flex-1 min-h-0"
        viewBox="0 0 960 610"
        aria-label="Approximate supply and demand curves"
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
                <text x={112 + i * 100} y="552">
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
      <div className="flex justify-between items-center gap-3">
        <p>
          {cursor ||
            "Approximate curves assume the observed point is equilibrium. One observation cannot identify both curves."}
        </p>
        <div className="flex gap-1">
          <button
            aria-label="Zoom out"
            disabled={zoom === 1}
            onClick={() => setZoom(zoom / 2)}
          >
            −
          </button>
          <button aria-label="Reset zoom" onClick={() => setZoom(1)}>
            {zoom * 100}%
          </button>
          <button
            aria-label="Zoom in"
            disabled={zoom === 4}
            onClick={() => setZoom(zoom * 2)}
          >
            +
          </button>
        </div>
      </div>
    </>
  );
}
