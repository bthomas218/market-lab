import { RealMarket } from "./RealMarket";
import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Chart } from "./Chart";
import {
  applyLimit,
  applyUnitPolicy,
  explainPolicy,
  type UnitPolicy,
  calculateSurplus,
  type PriceLimit,
  type Outcome,
  defaults,
  solve,
  explain,
  type Scenario,
} from "./market";
import {initialView,type Simulation} from "./simulation";
import {FileDialogs} from "./FileDialogs";
import "./style.css";

const paths = {
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l2 2m12 12 2 2M4 20l2-2M18 6l2-2",
  guide: "M12 6Q7 3 2 5v15q5-2 10 1 5-3 10-1V5q-5-2-10 1v15",
  reset: "M3 4v6h6M3 10a9 9 0 1 1 1 7",
  controls:
    "M2 5h3m4 0h13M2 12h13m4 0h3M2 19h6m4 0h10M9 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M19 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0",
  insight:
    "M9 18c0-4-5-4-5-10a8 8 0 0 1 16 0c0 6-5 6-5 10ZM10 22h4M8 8q0-3 3-4",
};
function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}

function Header({real,setReal,sim,restore}:{real:boolean;setReal:(v:boolean)=>void;sim:Simulation;restore:(s:Simulation)=>void}) {
  const dark=sim.display.theme==="dark";
  const guide = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    localStorage.theme=dark?"dark":"light";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <header>
      <div className="topbar">
        <div className="flex items-center gap-3 font-bold text-2xl tracking-tight">
          <div className="flex items-end gap-1" aria-hidden>
            {[9, 18, 27].map((height) => (
              <i
                key={height}
                className="w-2 rounded-xs bg-white"
                style={{ height }}
              />
            ))}
          </div>
          MarketLab
          <nav><button aria-pressed={!real} onClick={()=>setReal(false)}>Simulation</button><button aria-pressed={real} onClick={()=>setReal(true)}>Real-World Market</button></nav>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          {!real && <FileDialogs sim={sim} restore={restore}/>}
          <button
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="theme"
            onClick={()=>restore({...sim,display:{...sim.display,theme:dark?"light":"dark"}})}
          >
            <Icon name={dark ? "sun" : "moon"} />
          </button>
          {!real && <><span className="h-6 border-l border-(--line)" />
          <button aria-label="Model guide" onClick={() => guide.current?.showModal()}>
            <Icon name="guide" />
            Model guide
          </button></>}
        </div>
      </div>
      <dialog
        ref={guide}
        className="m-auto max-w-md p-6 rounded-xl backdrop:bg-black/40 space-y-4"
      >
        <h2>Model guide</h2>
        <p>
          The original market clears at $20 and 60 units. Dashed red and green
          lines mark the original curves when they differ from the solid lines.
        </p>
        <p>
          Shifts add or remove units at every price. Elasticity measures the
          magnitude of the percentage response in quantity to a 1% price change
          at the original point, before shifts.
        </p>
        <p>
          Elasticity rotates each line around that point before applying shifts.
          On a straight line elasticity varies along the curve. Percent changes
          always use the original market.
        </p>
        <p>
          A ceiling caps the price and a floor sets a minimum. The purple dashed
          line shows the selected limit. Its solid segment marks unmet demand or
          unsold supply when the limit binds. Zoom out to see quantities beyond
          the axes.
        </p>
        <p>
          The orange line connects the buyer price (red) and seller price
          (green). Orange shading shows tax revenue, and stripes show subsidy cost.
        </p>
        <p>
          Consumer surplus (red) is what buyers would have paid above the
          transaction price. Producer surplus (green) is what sellers earn above
          their costs. Both count only traded units, including shaded areas
          beyond the axes. We assume the highest-value buyers and lowest-cost
          sellers trade first.
        </p>
        <button aria-label="Model guide" onClick={() => guide.current?.close()}>Close</button>
      </dialog>
    </header>
  );
}

function Metric({
  label,
  value,
  change,
}: {
  label: string;
  value: string;
  change: number;
}) {
  const pct = Number(change.toFixed(1));
  return (
    <div className="metric">
      {label} <var>{label[0]}*</var>
      <div className="contents">
        <strong>{value}</strong>
        <span className="pill" data-trend={Math.sign(pct)}>
          {pct > 0 ? "+" : ""}
          {pct.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

const controls = [
  ["demandShift", "Demand shift", "ΔD", "var(--red)"],
  ["supplyShift", "Supply shift", "ΔS", "var(--green)"],
  [
    "demandElasticity",
    "Demand elasticity",
    <>
      ε<sub>D</sub>
    </>,
    "#6042A6",
  ],
  [
    "supplyElasticity",
    "Supply elasticity",
    <>
      ε<sub>S</sub>
    </>,
    "#FA7E19",
  ],
] as const;

function Slider({
  index,
  value,
  onChange,
}: {
  index: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const [name, label, symbol, color] = controls[index];
  const shift = name.endsWith("Shift");
  // Integer ticks preserve the exact 2/3 baseline.
  const scale = shift ? 1 : 30;
  const tick = Math.round(value * scale);
  const min = shift ? -20 : 10,
    max = shift ? 20 : 60;
  const display = value.toFixed(2);
  return (
    <div className="expression">
      <span className="gutter">{index + 1}</span>
      <div className="editor">
        <div className="flex items-center gap-2">
          <span className="size-4 rounded-full" style={{ background: color }} />
          <label htmlFor={name}>{label}</label>
          <var>{symbol}</var>
          <output htmlFor={name}>{display}</output>
        </div>
        <input
          id={name}
          type="range"
          min={min}
          max={max}
          value={tick}
          aria-valuetext={display}
          onChange={(e) => onChange(e.target.valueAsNumber / scale)}
        />
        <div className="limits">
          <span>{shift ? "−20" : "0.33"}</span>
          <span>{shift ? "+20" : "2.00"}</span>
        </div>
      </div>
    </div>
  );
}

function Toggle({
  label,
  checked,
  set,
}: {
  label: string;
  checked: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <button
      className="switch"
      role="switch"
      aria-checked={checked}
      onClick={() => set(!checked)}
    >
      {label}
      <span />
    </button>
  );
}

function PriceControls({
  limit,
  set,
}: {
  limit: PriceLimit | UnitPolicy | null;
  set: (value: PriceLimit | UnitPolicy | null) => void;
}) {
  return (
    <div className="expression">
      <span className="gutter">5</span>
      <div className="editor">
        <div className="flex items-center gap-2">
          <span className="size-4 rounded-full bg-(--policy)" />
          <label htmlFor={limit ? "limit" : undefined}>
            {limit ? limit.kind + ("amount" in limit ? " per unit" : " price") : "Government policy"}
          </label>
          {limit && <output htmlFor="limit">${("amount" in limit ? limit.amount : limit.price).toFixed(2)}</output>}
        </div>
        <div className="modes" role="group" aria-label="Government policy">
          {(["Off", "Ceiling", "Floor", "Tax", "Subsidy"] as const).map((kind) => (
            <button
              key={kind}
              aria-pressed={(limit?.kind ?? "Off") === kind}
              onClick={() => {
                if (limit?.kind !== kind)
                  set(
                    kind === "Off"
                      ? null
                      : kind === "Tax" || kind === "Subsidy" ? { kind, amount: 4 }
                      : { kind, price: kind === "Ceiling" ? 15 : 25 },
                  );
              }}
            >
              {kind}
            </button>
          ))}
        </div>
        {limit && (
          <>
            <input
              id="limit"
              type="range"
              min={0}
              max={"amount" in limit ? 10 : 40}
              step={0.25}
              value={"amount" in limit ? limit.amount : limit.price}
              onChange={(e) => set("amount" in limit
                ? { ...limit, amount: e.target.valueAsNumber }
                : { ...limit, price: e.target.valueAsNumber })}
            />
            <div className="limits">
              <span>$0</span>
              <span>${"amount" in limit ? 10 : 40}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function Results({ outcome: o }: { outcome: Outcome }) {
  return (
    <div className="outcome" aria-live="polite">
      <span>
        {o.status} <b>{o.gap.toFixed(2)}</b>
      </span>
      <span>
        Price <b>${o.price.toFixed(2)}</b>
      </span>
      <span>
        Demanded <b>{o.demanded.toFixed(2)}</b>
      </span>
      <span>
        Supplied <b>{o.supplied.toFixed(2)}</b>
      </span>
      <span>
        Traded <b>{o.traded.toFixed(2)}</b>
      </span>
    </div>
  );
}

function App() {
  const [real,setReal]=useState(false);
  const [scenario, setScenario] = useState(defaults);
  const [original, setOriginal] = useState(true);
  const [guides, setGuides] = useState(true);
  const [view,setView]=useState(initialView);
  const [theme,setTheme]=useState<"light"|"dark">(localStorage.theme==="dark"?"dark":"light");
  function restore({scenario,policy,display}:Simulation){
    setScenario(scenario);
    setLimit(policy);
    setView(display.view);
    setTheme(display.theme);
    setOriginal(display.originalCurves);
    setGuides(display.equilibriumGuides);
  }
  const market = solve(scenario);
  const [limit, setLimit] = useState<PriceLimit | UnitPolicy | null>(null);
  const unit = limit && "amount" in limit ? applyUnitPolicy(market, limit) : null;
  const outcome = limit && "price" in limit ? applyLimit(market, limit) : null;
  const surplus = calculateSurplus(market, unit ?? outcome);
  return (
    <>
      <Header real={real} setReal={setReal} restore={restore} sim={{scenario,policy:limit,display:{view,theme,originalCurves:original,equilibriumGuides:guides}}} />
      {real ? <RealMarket/> : <main>
        <aside>
          <div className="panelTitle">
            <h2>
              <Icon name="controls" />
              Market controls
            </h2>
            <button
              onClick={() => {
                setScenario(defaults);
                setLimit(null);
              }}
            >
              <Icon name="reset" />
              Reset
            </button>
          </div>
          {controls.map(([name], index) => (
            <Slider
              key={name}
              index={index}
              value={scenario[name]}
              onChange={(v) => setScenario((prev) => ({ ...prev, [name]: v }))}
            />
          ))}
          <PriceControls limit={limit} set={setLimit} />
          <div className="options">
            <Toggle
              label="Original curves"
              checked={original}
              set={setOriginal}
            />
            <Toggle
              label="Equilibrium guides"
              checked={guides}
              set={setGuides}
            />
          </div>
          <section>
            <h2>
              <Icon name="insight" />
              Market insights
            </h2>
            {outcome && <p>{outcome.explanation}</p>}
            {unit && <p>{explainPolicy(market, unit)}</p>}
            {!unit && (!outcome ||
              controls.some(([key]) => scenario[key] !== defaults[key])) && (
              <p>{explain(scenario, market)}</p>
            )}
          </section>
        </aside>
        <article>
          <div className="results" aria-live="polite">
            <h2>
              <i />
              {unit ? "Before policy" : "Equilibrium"}
            </h2>
            <Metric
              label="Price"
              value={"$" + market.price.toFixed(2)}
              change={market.priceChange}
            />
            <Metric
              label="Quantity"
              value={market.quantity.toFixed(2)}
              change={market.quantityChange}
            />
          </div>
          {unit && (
            <div className="outcome fiscal" aria-live="polite">
              <span>Buyers pay <b>${unit.buyerPrice.toFixed(2)}</b></span>
              <span>Sellers receive <b>${unit.sellerPrice.toFixed(2)}</b></span>
              <span>Traded <b>{unit.traded.toFixed(2)}</b></span>
              <span>Government {unit.policy.kind === "Tax" ? "revenue" : "cost"} <b>${unit.governmentTotal.toFixed(2)}</b></span>
            </div>
          )}
          {outcome && <Results outcome={outcome} />}
          <div className="surplus" aria-live="polite">
            <span>Consumer surplus <b>${surplus.consumer.toFixed(2)}</b></span>
            <span>Producer surplus <b>${surplus.producer.toFixed(2)}</b></span>
          </div>
          <Chart view={view} setView={setView}
            unit={unit?.policy.amount ? unit : null}
            outcome={outcome}
            market={market}
            original={original}
            guides={guides}
          />
        </article>
      </main>}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
