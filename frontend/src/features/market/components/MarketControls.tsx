import { observedNumber } from "../lib/feedback";
import { Icon } from "../../../components/Icon";
import type { Scenario, PriceLimit, UnitPolicy, tradeDefaults } from "../lib/market";
import type { MarketObservation } from "../lib/observations";

function controlId(name: string, row?: MarketObservation) {
  return row ? "world-" + name : name;
}

function money(value: number, row?: MarketObservation) {
  return "$" + (row ? observedNumber(value) : value.toFixed(2));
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
  row,
  index,
  value,
  onChange,
}: {
  row?: MarketObservation;
  index: number;
  value: number;
  onChange: (v: number) => void;
}) {
  const [name, label, symbol, color] = controls[index];
  const shift = name.endsWith("Shift");
  // Snap the model value back to integer ticks to preserve the exact 2/3 baseline.
  const id = controlId(name, row);
  const scale = row ? (shift ? 100 / row.quantity : 100) : (shift ? 1 : 30);
  const tick = Math.round(value * scale);
  const min = row ? (shift ? -30 : 1) : (shift ? -20 : 10);
  const max = row ? (shift ? 30 : Math.ceil(100 * Math.max(2, -row.demand, row.supply))) : (shift ? 20 : 60);
  const divisor = shift ? 1 : scale;
  const display = row && shift ? tick + "%" : value.toFixed(2);
  return (
    <div className="expression">
      <div className="editor">
        <div className="flex items-center gap-2">
          <span className="size-4 rounded-full" style={{ background: color }} />
          <label htmlFor={id}>{label}</label>
          <var>{symbol}</var>
          <output htmlFor={id}>{display}</output>
        </div>
        <input
          id={id}
          type="range"
          min={min / divisor}
          max={max / divisor}
          step={1 / divisor}
          value={tick / divisor}
          aria-valuetext={display}
          onChange={(e) => onChange(Math.round(e.target.valueAsNumber * divisor) / scale)}
        />
        <div className="limits">
          <span>{shift ? (row ? "−30%" : "−20") : (min / scale).toFixed(2)}</span>
          <span>{shift ? (row ? "+30%" : "+20") : (max / scale).toFixed(2)}</span>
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
  row,
  limit,
  set,
}: {
  row?: MarketObservation;
  limit: PriceLimit | UnitPolicy | null;
  set: (value: PriceLimit | UnitPolicy | null) => void;
}) {
  const id = controlId("limit", row);
  const max = limit && "amount" in limit ? row?.price ?? 10 : row ? 2 * row.price : 40;
  return (
    <div className="expression">
      <div className="editor">
        <div className="flex items-center gap-2">
          <span className="size-4 rounded-full bg-(--policy)" />
          <label htmlFor={limit ? id : undefined}>
            {limit ? limit.kind + ("amount" in limit ? " per unit" : " price") : "Government policy"}
          </label>
          {limit && <output htmlFor={id}>{money("amount" in limit ? limit.amount : limit.price, row)}</output>}
        </div>
        <div className="modes policyChoices" role="group" aria-label="Government policy">
          {(["Off", "Ceiling", "Floor", "Tax", "Subsidy"] as const).map((kind) => (
            <button
              key={kind}
              aria-pressed={(limit?.kind ?? "Off") === kind}
              onClick={() => {
                if (limit?.kind !== kind)
                  set(
                    kind === "Off"
                      ? null
                      : kind === "Tax" || kind === "Subsidy" ? { kind, amount: row ? row.price / 10 : 4 }
                      : { kind, price: row?.price ?? (kind === "Ceiling" ? 15 : 25) },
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
              id={id}
              type="range"
              min={0}
              max={max}
              step={row ? row.price / 100 : 0.25}
              aria-valuetext={money("amount" in limit ? limit.amount : limit.price, row)}
              value={"amount" in limit ? limit.amount : limit.price}
              onChange={(e) => set("amount" in limit
                ? { ...limit, amount: e.target.valueAsNumber }
                : { ...limit, price: e.target.valueAsNumber })}
            />
            <div className="limits">
              <span>$0</span>
              <span>{money(max, row)}</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

type ControlsProps = {
  row?: MarketObservation;
  scenario: Scenario;
  setScenario: (value: Scenario) => void;
  trade: typeof tradeDefaults;
  setTrade: (value: typeof tradeDefaults) => void;
  quotaBinding?: boolean;
  limit: PriceLimit | UnitPolicy | null;
  setLimit: (value: PriceLimit | UnitPolicy | null) => void;
  original: boolean;
  setOriginal: (value: boolean) => void;
  guides: boolean;
  setGuides: (value: boolean) => void;
  reset: () => void;
};

export function MarketControls({
  row, scenario, setScenario, trade, setTrade, quotaBinding,
  limit, setLimit, original, setOriginal, guides, setGuides, reset,
}: ControlsProps) {
  const slider = (index: number) => {
    const [name] = controls[index];
    return (
      <Slider
        row={row}
        index={index}
        value={scenario[name]}
        onChange={(v) => setScenario({ ...scenario, [name]: v })}
      />
    );
  };
  const quotaMax = row ? 2 * row.quantity : 260;
  return (
    <>
      <div className="panelTitle">
        <h2>
          <Icon name="controls" />
          Market controls
        </h2>
        <button onClick={reset}>
          <Icon name="reset" />
          {row ? "Restore baseline" : "Reset market"}
        </button>
      </div>
      <div className="modes economy" role="group" aria-label="Market type">
        {[false,true].map(open => <button key={String(open)} aria-pressed={trade.open === open}
          onClick={() => setTrade({...trade, open})}>{open ? "Open" : "Closed"} Economy</button>)}
      </div>
      <details className="controlGroup" open>
        <summary>Market shifts</summary>
        {slider(0)}
        {slider(1)}
      </details>
      <details className="controlGroup">
        <summary>Elasticity <span>Demand {scenario.demandElasticity.toFixed(2)} · Supply {scenario.supplyElasticity.toFixed(2)}</span></summary>
        <p>Both sliders use positive magnitudes. A demand elasticity of −0.30 appears here as 0.30.</p>
        {slider(2)}
        {slider(3)}
      </details>
      <PriceControls row={row} limit={limit} set={setLimit} />
      {trade.open && <>
        <h2 className="tradeTitle">International trade</h2>
        {(["worldPrice","tariff"] as const).map((key,index) =>
          <div className="expression" key={key}>
            <div className="editor">
              <div className="flex items-center gap-2">
                <label htmlFor={controlId(key, row)}>{index ? "Import tariff per unit" : "World price"}</label>
                <output htmlFor={controlId(key, row)}>{money(trade[key], row)}</output>
              </div>
              <input type="range" id={controlId(key, row)} min={0} max={row ? row.price * (index ? 1 : 2) : index ? 10 : 40} step={row ? row.price / 100 : 0.25}
                aria-valuetext={money(trade[key], row)} value={trade[key]} onChange={e => setTrade({...trade,[key]:e.target.valueAsNumber})}/>
            </div>
          </div>)}
        <div className="expression">
          <div className="editor">
            <Toggle label="Import quota" checked={trade.quotaEnabled}
              set={quotaEnabled => setTrade({...trade, quotaEnabled})} />
            {trade.quotaEnabled && <>
              <div className="flex items-center gap-2">
                <label htmlFor={controlId("quota", row)}>Quota limit</label>
                <output htmlFor={controlId("quota", row)}>{row ? trade.quota.toFixed(3) + " M " + row.unit + "s" : trade.quota + " units"}</output>
              </div>
              <input id={controlId("quota", row)} type="range" min={0} max={quotaMax} step={row ? row.quantity / 100 : 1}
                value={trade.quota} onChange={e => setTrade({...trade, quota:e.target.valueAsNumber})}/>
              <div className="limits" aria-live="polite">
                <span>0</span><b>{quotaBinding ? "Binding" : "Non-binding"}</b><span>{Number(quotaMax.toFixed(3))}</span>
              </div>
            </>}
          </div>
        </div>
      </>}
      <details className="controlGroup">
        <summary>Graph display</summary>
      <div className="options">
        <Toggle
          label={row ? "Baseline curves" : "Original curves"}
          checked={original}
          set={setOriginal}
        />
        <Toggle
          label="Equilibrium guides"
          checked={guides}
          set={setGuides}
        />
      </div>
      </details>
    </>
  );
}
