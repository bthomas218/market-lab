import { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Chart } from "./Chart";
import { defaults, solve, explain, type Scenario } from "./market";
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

function Header() {
  const guide = useRef<HTMLDialogElement>(null);
  const [dark, setDark] = useState(localStorage.theme === "dark");
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);
  return (
    <header>
      <div className="wrap flex items-center justify-between h-16">
        <div className="flex items-center gap-3 font-bold text-2xl tracking-tight">
          <div className="flex items-end gap-1" aria-hidden>
            {[9, 18, 27].map((height) => (
              <i
                key={height}
                className="w-2 rounded-xs bg-teal-500"
                style={{ height }}
              />
            ))}
          </div>
          MarketLab
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            aria-label={dark ? "Light mode" : "Dark mode"}
            className="theme"
            onClick={() => {
              localStorage.theme = dark ? "light" : "dark";
              setDark(!dark);
            }}
          >
            <Icon name={dark ? "sun" : "moon"} />
          </button>
          <span className="h-6 border-l border-(--line)" />
          <button onClick={() => guide.current?.showModal()}>
            <Icon name="guide" />
            Model guide
          </button>
        </div>
      </div>
      <dialog
        ref={guide}
        className="m-auto max-w-md p-6 rounded-xl backdrop:bg-black/40 space-y-4"
      >
        <h2>Model guide</h2>
        <p>
          The original market clears at $20 and 60 units. Dashed blue and orange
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
        <button onClick={() => guide.current?.close()}>Close</button>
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
    <div className="rounded-xl border border-(--line) p-3 sm:px-4">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex flex-wrap items-center justify-between gap-1 mt-1">
        <strong className="text-2xl sm:text-3xl tracking-tight">{value}</strong>
        <span className="pill" data-trend={Math.sign(pct)}>
          {pct > 0 ? "+" : ""}
          {pct.toFixed(1)}%
        </span>
      </div>
    </div>
  );
}

interface SliderProps {
  name: keyof Scenario;
  label: string;
  hint: string;
  value: number;
  update: (name: keyof Scenario, value: number) => void;
}

function Slider({ name, label, hint, value, update }: SliderProps) {
  const shift = name.endsWith("Shift");
  const min = shift ? -20 : 10,
    max = shift ? 20 : 60;
  // Integer ticks keep the original elasticity of 2/3 exact.
  const scale = shift ? 1 : 30;
  const tick = Math.round(value * scale);
  const color = name.startsWith("demand") ? "var(--blue)" : "var(--orange)";
  const display = shift ? String(value) : value.toFixed(2);
  return (
    <div className="slider">
      <label htmlFor={name} style={{ color }} className="font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-3 my-1.5 text-sm">
        {shift ? "−20" : "0.33"}
        <input
          id={name}
          type="range"
          min={min}
          max={max}
          value={tick}
          aria-valuetext={display}
          style={{
            color,
            background: `linear-gradient(to right, currentColor ${(100 * (tick - min)) / (max - min)}%, var(--line) 0)`,
          }}
          onChange={(e) => update(name, e.target.valueAsNumber / scale)}
        />
        {shift ? "+20" : "2.0"}
        <output
          htmlFor={name}
          className="rounded-lg border border-(--line) py-1.5 w-16 text-center font-semibold"
        >
          {display}
        </output>
      </div>
      <p className="text-[13px]">{hint}</p>
    </div>
  );
}

function App() {
  const [scenario, setScenario] = useState(defaults);
  const market = solve(scenario);
  function update(name: keyof Scenario, value: number) {
    setScenario((prev) => ({ ...prev, [name]: value }));
  }
  return (
    <>
      <Header />
      <main className="wrap py-7">
        <div className="flex justify-between items-center gap-2 mb-6">
          <div>
            <h1 className="text-3xl sm:text-[40px] font-bold tracking-tight">
              Supply &amp; demand
            </h1>
            <p className="mt-1 text-sm sm:text-lg">
              Explore how market changes affect equilibrium.
            </p>
          </div>
          <button onClick={() => setScenario(defaults)}>
            <Icon name="reset" />
            Reset
          </button>
        </div>
        <div className="grid gap-5 lg:grid-cols-[1.7fr_1fr]">
          <section className="flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h2>Market equilibrium</h2>
              <span className="pill" data-trend="1">
                ● &nbsp;Live
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3" aria-live="polite">
              <Metric
                label="Equilibrium price"
                value={"$" + market.price.toFixed(2)}
                change={market.priceChange}
              />
              <Metric
                label="Equilibrium quantity"
                value={market.quantity.toFixed(2)}
                change={market.quantityChange}
              />
            </div>
            <Chart
              market={market}
              changed={Object.entries(defaults).some(
                ([key, value]) => scenario[key as keyof Scenario] !== value,
              )}
            />
          </section>
          <section className="space-y-5">
            <h2>
              <Icon name="controls" />
              Market controls
            </h2>
            <Slider
              name="demandShift"
              label="Demand shift"
              hint="Move left to reduce demand or right to increase it."
              value={scenario.demandShift}
              update={update}
            />
            <Slider
              name="supplyShift"
              label="Supply shift"
              hint="Move left to reduce supply or right to increase it."
              value={scenario.supplyShift}
              update={update}
            />
            <h2 className="pt-4 border-t border-(--line)">Price elasticity</h2>
            <Slider
              name="demandElasticity"
              label="Demand elasticity"
              hint="How strongly buyers respond to price changes."
              value={scenario.demandElasticity}
              update={update}
            />
            <Slider
              name="supplyElasticity"
              label="Supply elasticity"
              hint="How strongly sellers respond to price changes."
              value={scenario.supplyElasticity}
              update={update}
            />
          </section>
        </div>
        <aside className="mt-5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-6">
          <h2 className="shrink-0">
            <Icon name="insight" />
            Market insights
          </h2>
          <p className="sm:border-l sm:pl-6 text-[15px]">
            {explain(scenario, market)}
          </p>
        </aside>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
