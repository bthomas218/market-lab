import {Economist} from "../../copilot/components/Economist";
import { tradeFeedback } from "../lib/feedback";
import { lookup } from "../lib/observations";
import { MarketWorkspace } from "./MarketWorkspace";
import { Tutor } from "../../copilot/components/Tutor";
import { RealMarket } from "./RealMarket";
import { Activity, useEffect, useRef, useState } from "react";
import { Chart } from "../../charting/components/Chart";
import {
  applyLimit, applyTrade, tradeDefaults,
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
} from "../lib/market";
import {initialView,type Simulation} from "../lib/simulation";
import {FileDialogs} from "./FileDialogs";
import { Icon } from "../../../components/Icon";
import { MarketControls } from "./MarketControls";
import { WorldMarket, createWorld } from "./WorldMarket";
import type { WorldSimulation } from "../lib/worldSimulation";
const tabs = ["Hypothetical Market", "Historical Market", "Real World Market"];
function Header({launcher,expanded,toggle,real,setReal,sim,restore,files}:{launcher:React.Ref<HTMLButtonElement>;expanded:boolean;toggle:()=>void;files:React.ReactNode;real:number;setReal:(v:number)=>void;sim:Simulation;restore:(s:Simulation)=>void}) {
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
          <nav aria-label="Market mode">
            {tabs.map((label, i) => (
              <button key={label} aria-label={label} aria-pressed={real === i} onClick={() => setReal(i)}>
                <span>{label.replace(" Market", "")}<span className="modeSuffix"> Market</span></span>
              </button>
            ))}
          </nav>
        </div>
        <div className="flex items-center gap-3 sm:gap-5">
          {files}
          <button ref={launcher} aria-expanded={expanded} aria-controls={expanded?"copilot-chat":undefined} className="tutorToggle" onClick={toggle}>{real===2?"AI Economist":real===1?"Analyst":"Tutor"}</button>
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
        <p>Without a quota, imports cost the world price plus the per-unit tariff. Exports sell at world price.
        Between these prices the domestic market clears without trade.
        A binding quota caps imports and can raise domestic price above the tariff-inclusive
        cost. The teal area shows quota rent earned by domestic license holders.
        Taxes and subsidies
        apply to domestic consumption. Price limits can block trade and leave shortages or unsold goods.
        Deadweight loss compares welfare with unrestricted free trade.</p>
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

export function MarketApp() {
  const [economist,setEconomist]=useState(false);
  const [session,newSession]=useState(0);
  function replaceWorld(value:WorldSimulation){newSession(n=>n+1);setWorld(value);}
  const [analyst,setAnalyst]=useState(false);
  const [open,setOpen]=useState(false);
  const [real,setReal]=useState(0);
  const launcher = useRef<HTMLButtonElement>(null);
  const expanded = real === 2 ? economist : real === 1 ? analyst : open;
  const setExpanded = real === 2 ? setEconomist : real === 1 ? setAnalyst : setOpen;
  function closeChat() {
    setExpanded(false);
    launcher.current?.focus({preventScroll:true});
  }
  const [scenario, setScenario] = useState(defaults);
  const [original, setOriginal] = useState(true);
  const [guides, setGuides] = useState(true);
  const [view,setView]=useState(initialView);
  const [world,setWorld]=useState<WorldSimulation>();
  const [theme,setTheme]=useState<"light"|"dark">(localStorage.theme==="dark"?"dark":"light");
  const [trade, setTrade] = useState(tradeDefaults);
  function restore({trade,scenario,policy,display}:Simulation){
    setTrade({...tradeDefaults, ...trade});
    setScenario(scenario);
    setLimit(policy);
    setView(display.view);
    setTheme(display.theme);
    setOriginal(display.originalCurves);
    setGuides(display.equilibriumGuides);
  }
  const market = solve(scenario);
  const [limit, setLimit] = useState<PriceLimit | UnitPolicy | null>(null);
  const t = trade.open ? applyTrade(market, trade, limit) : null;
  const unit = !t && limit && "amount" in limit ? applyUnitPolicy(market, limit) : null;
  const outcome = !t && limit && "price" in limit ? applyLimit(market, limit) : null;
  const surplus = t?.welfare ?? calculateSurplus(market, unit ?? outcome);
  const sim={trade,scenario,policy:limit,display:{view,theme,originalCurves:original,equilibriumGuides:guides}};
  const files=real===1 ? null : <FileDialogs key={real} sim={sim} restore={restore}
    real={real===2} world={world && {...world,display:{...world.display,theme}}}
    restoreWorld={value=>{replaceWorld(value);setTheme(value.display.theme)}}/>;
  return (
    <>
      <Header launcher={launcher} expanded={expanded} toggle={()=>setExpanded(!expanded)} files={files} real={real} setReal={mode => {
        if (mode === 2 && !world) setWorld(createWorld(lookup("Wheat", 2023)!, theme));
        setReal(mode);
      }} restore={restore} sim={sim} />
      {world&&<Economist key={session} world={world} set={setWorld} active={real===2} open={economist} close={closeChat} />}
      <Tutor active={real===0} open={open} close={closeChat} sim={sim} restore={s=>{setScenario(s.scenario);setTrade({...tradeDefaults,...s.trade});setLimit(s.policy);}} />
      <Activity mode={real === 1 ? "visible" : "hidden"}><RealMarket active={real===1} open={analyst} close={closeChat} simulate={row => {
        if (world && !window.confirm("Replace the current Real World simulation with this market?")) return;
        replaceWorld(createWorld(row, theme));
        setReal(2);
        window.scrollTo(0, 0);
      }}/></Activity>
      <Activity mode={real === 2 ? "visible" : "hidden"}><WorldMarket state={world} set={value=>value.anchor!==world?.anchor?replaceWorld(value):setWorld(value)} theme={theme}/></Activity>
      {real === 0 && <MarketWorkspace mode="hypothetical" controls={<>
          <MarketControls scenario={scenario} setScenario={setScenario}
            trade={trade} setTrade={setTrade} quotaBinding={t?.quotaBinding}
            limit={limit} setLimit={setLimit} original={original} setOriginal={setOriginal}
            guides={guides} setGuides={setGuides}
            reset={() => {
              setTrade(tradeDefaults);
              setScenario(defaults);
              setLimit(null);
            }}
          />
        </>} details={
          <section className="insights" aria-live="polite">
            <h2>
              <Icon name="insight" />
              Market insights {limit && "· " + limit.kind}
            </h2>
            {outcome && <p>{outcome.explanation}</p>}
            {unit && <p>{explainPolicy(market, unit)}</p>}
            {t && <p>Domestic buyers consume {t.consumption.toFixed(2)} units and producers sell {t.production.toFixed(2)}.
              {" "}{tradeFeedback(market, t, limit)}</p>}
            {!t && !unit && (!outcome ||
              (Object.keys(defaults) as (keyof Scenario)[]).some(key => scenario[key] !== defaults[key])) && (
              <p>{explain(scenario, market)}</p>
            )}
          </section>
        }>
          {t ? <>
            <div className="results tradeResults" aria-live="polite">
              <span>Domestic price<strong>${t.domesticPrice.toFixed(2)}</strong></span>
              <span>Imports<strong>{t.imports.toFixed(2)}</strong></span>
              <span>Exports<strong>{t.exports.toFixed(2)}</strong></span>
              <span>Trade status<b className="pill" style={{color:t.imports ? "var(--blue)" : t.exports ? "var(--green)" : "var(--muted)"}}>{t.status}</b></span>
            </div>
            <div className="outcome tradeStats">
              {t.quotaEnabled && <span>Quota rent <b>${t.quotaRent.toFixed(2)}</b></span>}
              <span>Tariff revenue <b>${t.tariffRevenue.toFixed(2)}</b></span>
              <span>Deadweight loss <b>${t.welfare.deadweightLoss.toFixed(2)}</b></span>
              {limit && "amount" in limit && <>
                <span>Buyers pay <b>${t.buyerPrice.toFixed(2)}</b></span>
                <span>Sellers receive <b>${t.sellerPrice.toFixed(2)}</b></span>
                <span>{limit.kind} total <b>${(limit.amount*t.consumption).toFixed(2)}</b></span>
              </>}
              {!!t.shortage && <span>Shortage <b>{t.shortage.toFixed(2)}</b></span>}
              {!!t.excessSupply && <span>Unsold <b>{t.excessSupply.toFixed(2)}</b></span>}
            </div>
          </> : <div className="results" aria-live="polite">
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
          </div>}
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
          <Chart trade={t} view={view} setView={setView}
            unit={unit?.policy.amount ? unit : null}
            outcome={outcome}
            market={market}
            original={original}
            guides={guides}
          />
        </MarketWorkspace>}
    </>
  );
}
