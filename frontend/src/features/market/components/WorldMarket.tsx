import { observedNumber as format, tradeFeedback } from "../lib/feedback";
import { MarketWorkspace } from "./MarketWorkspace";
import { MarketControls } from "./MarketControls";
import type { WorldSimulation } from "../lib/worldSimulation";
import { Chart } from "../../charting/components/Chart";
import { MarketLoader } from "./RealMarket";
import { initialView } from "../lib/simulation";
import { startWorld, simulateWorld, surplusSummary } from "../lib/world";
import type { MarketObservation } from "../lib/observations";

export function createWorld(row: MarketObservation, theme: WorldSimulation["display"]["theme"]): WorldSimulation {
  return {
    ...startWorld(row),
    display: { theme, view: initialView, originalCurves: true, equilibriumGuides: true },
  };
}

export function WorldMarket({state,set,theme}:{
  state?:WorldSimulation;
  set:(state:WorldSimulation)=>void;
  theme:WorldSimulation["display"]["theme"];
}) {
  function load(row:MarketObservation) {
    set({...createWorld(row, theme), horizon:row===state?.row ? state.horizon : undefined});
  }
  const loader = <div className="real p-5 space-y-3">
    <h2 className="text-2xl">Real World Market</h2>
    <p>Test shifts, trade and policies against one historical observation.</p>
    <MarketLoader loaded={state?.row} load={load}/>
  </div>;
  if (!state) return null;

  const {view,originalCurves:original,equilibriumGuides:guides}=state.display;
  const display=(patch:Partial<WorldSimulation["display"]>)=>set({...state,display:{...state.display,...patch}});
  const setView=(view:typeof initialView)=>display({view});
  const show=(originalCurves:boolean)=>display({originalCurves});
  const guide=(equilibriumGuides:boolean)=>display({equilibriumGuides});
  const {row, scenario, policy, trade, anchor} = state;
  const {market,t,unit,outcome,rows,valid} = simulateWorld(state);
  const adjusted = scenario.demandElasticity !== -row.demand || scenario.supplyElasticity !== row.supply;
  const update = (patch: Partial<typeof state>) => {
    set({...state,...patch,display:{...state.display,view:initialView}});
  };
  return <MarketWorkspace mode="world" details={valid &&
      <div className="comparison">
        <p aria-live="polite">{surplusSummary(rows)}</p>
        {t && <p aria-live="polite">{tradeFeedback(market, t, policy, true)}</p>}
        <details>
          <summary>Detailed comparison</summary>
          <p>Observed price ($/{row.unit}) and quantity (million {row.unit}s) anchor the model. Welfare and fiscal estimates in million USD.</p>
          <p>In this simulation, buyers pay ${format(rows[0][2])} per {row.unit} and consume {format(rows[2][2])} million {row.unit}s.
          </p>
          <div className="comparisonTable" role="region" aria-label="Baseline and simulation values" tabIndex={0}>
          <table><thead><tr><th>Metric</th><th>Baseline</th><th>Simulated</th><th>Change</th></tr></thead>
            <tbody>{rows.map(([name,a,b])=><tr key={name}><th>{name}</th><td>{format(a)}</td><td>{format(b)}</td>
              <td>{format(Math.abs(b-a)<0.0005?0:b-a)}</td></tr>)}</tbody>
          </table>
          </div>
          <p>Loss is measured against {t?"free trade at the selected world price":"unrestricted equilibrium"} with the current shifts.</p>
        </details>
      </div>
    } controls={<>
      <details key={[row.market, row.year, row.demand, row.supply].join("/")}><summary>Load another baseline</summary>{loader}</details>
      <MarketControls row={row} scenario={scenario} setScenario={scenario=>update({scenario})}
        trade={trade} setTrade={trade=>update({trade})} quotaBinding={t?.quotaBinding}
        limit={policy} setLimit={policy=>update({policy})}
        original={original} setOriginal={show} guides={guides} setGuides={guide}
        reset={()=>load(row)}/>
      <section>
        <h2>{row.market} · US {row.year}</h2>
        <p>Baseline elasticities · Demand {row.demand} · Supply {row.supply}</p>
      </section>
    </>}>
      <div className="marketHeading">
        <h2>{row.market} · US {row.year}</h2>
        {policy && <b className="activePolicy">{policy.kind} · ${format("amount" in policy ? policy.amount : policy.price)}</b>}
        {adjusted && <b>Adjusted elasticities</b>}

        {valid && t && <span>{t.status}{t.quotaBinding && " · Binding quota"}</span>}
        {valid && outcome && <span>{outcome.status}</span>}
      </div>
      {valid ? <>
        <div className="marketNumbers" aria-live="polite" aria-label="Changes from baseline">
          {[rows[0], rows[2], rows[6]].map(([label, base, value], index) => {
            const delta = value - base;
            const change = Math.abs(delta) < 0.0005
              ? "At baseline"
              : (delta > 0 ? "+" : "−") + (index !== 1 ? "$" : "") +
                format(Math.abs(delta)) + (index !== 0 ? "M" : "") + " vs baseline";
            return <div key={label}>
              {label}
              <b>{index !== 1 && "$"}{format(value)}{index !== 0 && "M"}</b>
              <span>{change}</span>
            </div>;
          })}
        </div>
        <Chart anchor={anchor} commodity={row.unit} market={market} trade={t} unit={unit} outcome={outcome}
          view={view} setView={setView} original={original} guides={guides}/>
      </> : <p role="alert" className="p-5">These settings exceed the model’s range. Reduce shifts or intervention amounts, check elasticities, or reset the simulation.</p>}
  </MarketWorkspace>;
}
