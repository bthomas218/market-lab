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
    prompts={["Explain this chart.", "Compare "+market+" in "+other+" and "+year+".",
      "Why might prices have changed between "+other+" and "+year+"?",
      "How do these elasticity estimates affect the curves?", "Where does this data come from?"]}
    extra={i=>{
      const {reply,context:before}=chat.lines[i];
      const next=chat.lines[i+1]?.context??context;
      return <>
        {reply?.facts.map(f=><p key={f.id} className="mt-2 font-medium">{f.text}</p>)}
        {reply?.sources.map(s=><a key={s.url} className="block underline" href={s.url} target="_blank" rel="noreferrer">{s.label} ↗</a>)}
        {JSON.stringify(before)!==JSON.stringify(next)&&<p className="mt-3 border-t pt-2">Chart changed · {before.year} → {next.year} · Demand {next.demand} · Supply {next.supply}</p>}
      </>;
    }}/>;
}
