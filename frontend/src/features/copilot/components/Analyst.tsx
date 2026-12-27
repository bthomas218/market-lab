import type {MarketObservation} from "../../market/lib/observations";
import {useHistoricalAnalyst} from "../hooks/useHistoricalAnalyst";
import {ChatPanel} from "./ChatPanel";

export function Analyst({row,active,open,close}:{
  row:MarketObservation;active:boolean;open:boolean;close:()=>void;
}){
  const {market,year,demand,supply}=row;
  const context={market,year,demand,supply};
  const chat=useHistoricalAnalyst(context,active);
  const other=year===2021?2022:year-1;
  return <ChatPanel {...chat} {...{active,open,close}} name="Analyst" title="Historical Analyst"
    subtitle={<p>{market} · United States · {year}</p>}
    intro="Ask about observed prices and quantities, compare years, or explore how elasticity shapes the estimated curves."
    thinking="Reviewing the historical data…"
    prompts={[
      {label:"Explain this chart",message:"Explain this chart."},
      {label:`Compare ${other} and ${year}`,message:`Compare ${market} in ${other} and ${year}.`},
      {label:"Why did prices change?",message:`Why might prices have changed between ${other} and ${year}?`},
      {label:"How does elasticity affect the curves?",message:"How do these elasticity estimates affect the curves?"},
      {label:"Where does this data come from?"}
    ]}
    extra={i=>{
      const {reply,context:before}=chat.lines[i];
      const next=chat.lines[i+1]?.context??context;
      const changes=[
        before.year!==next.year&&`${before.year} → ${next.year}`,
        before.demand!==next.demand&&`Demand elasticity ${before.demand} → ${next.demand}`,
        before.supply!==next.supply&&`Supply elasticity ${before.supply} → ${next.supply}`
      ].filter(Boolean);
      return <>
        {!!reply?.facts.length&&<ul className="chatFacts">
          {reply.facts.map(f=><li key={f.id}>{f.text}</li>)}
        </ul>}
        {!!reply?.sources.length&&<div className="chatSources">
          <strong>Sources</strong>
          {reply.sources.map(s=><a key={s.url} className="block underline" href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}
        </div>}
        {!!changes.length&&<p className="chatContext">Chart changed · {changes.join(" · ")}</p>}
      </>;
    }}/>;
}
