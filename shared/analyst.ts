import { defaults, solve } from "./market.ts";
import { lookup, years, type Commodity } from "./observations.ts";

export type AnalystContext = { market: Commodity; year: number; demand: number; supply: number };
export type AnalystTurn = { role: "user" | "assistant"; content: string; context: AnalystContext };
export type AnalystQuestion = { message: string; history: AnalystTurn[]; context: AnalystContext };
export type HistoricalSource = { label: string; url: string };
export type HistoricalFact = { id: string; text: string; years: number[] };
export type AnalystReply = {
  type: "answer" | "clarification" | "refusal";
  text: string;
  facts: HistoricalFact[];
  sources: HistoricalSource[];
};

const fmt = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 3 });
const signed = (n: number) => (n > 0 ? "+" : "") + fmt(n);
export function change(from: number, to: number) {
  const delta = to - from;
  return signed(delta) + " (" + signed(delta / from * 100) + "%)";
}

export function historicalFacts(c: AnalystContext) {
  const row = lookup(c.market,c.year)!;
  const curves = solve({...defaults,demandElasticity:-c.demand,supplyElasticity:c.supply},row);
  const unit = "million " + row.unit + "s";
  const facts: HistoricalFact[] = [];
  const add = (id:string,text:string,...years:number[]) => facts.push({id,text,years});
  for (const year of years) {
    const o = lookup(c.market,year)!;
    add("observed"+year,year+" · $"+fmt(o.price)+"/"+o.unit+" · "+fmt(o.quantity)+" "+unit,year);
    for (const end of years) {
      if (end === year) continue;
      const next = lookup(c.market,end)!;
      add(year+"to"+end,year+" → "+end+"\nPrice ($/"+o.unit+") "+change(o.price,next.price)+
        "\nQuantity ("+unit+") "+change(o.quantity,next.quantity),year,end);
    }
  }
  add("estimates","Elasticities · demand "+c.demand+", supply "+c.supply+
    "\nPreset · demand "+row.demand+", supply "+row.supply+
    "\nEstimated change in "+unit+" per $1 increase · demand "+
    signed(-curves.demandSlope)+", supply "+signed(curves.supplySlope)+"\n"+row.note,c.year);
  return facts;
}

export function sourcesFor(market:Commodity,facts:HistoricalFact[]) {
  const sources = new Map<string,string>();
  for (const fact of facts) for (const year of fact.years) {
    const o = lookup(market,year)!;
    sources.set(o.priceUrl,o.priceLabel);
    sources.set(o.quantityUrl,o.quantityLabel);
    if (fact.id==="estimates") sources.set(o.study,"Elasticity research");
  }
  return Array.from(sources,([url,label])=>({url,label}));
}
