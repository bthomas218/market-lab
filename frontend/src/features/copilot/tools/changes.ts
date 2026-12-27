import type {Simulation} from "../../market/lib/simulation";

function controls(sim:Simulation){
  const {policy:p}=sim;
  return {...sim.scenario,...sim.trade,policy:p?p.kind+" $"+("price" in p?p.price:p.amount):"None"};
}

function format(key:string,value:unknown){
  if(typeof value==="boolean")return value?"On":"Off";
  if(typeof value!=="number")return String(value);
  const unit=key==="worldPrice"||key==="tariff"?"$":"";
  return unit+Number(value.toFixed(3));
}

export function changes(before:Simulation,after:Simulation){
  const old:Record<string,unknown>=controls(before);
  return Object.entries(controls(after)).filter(([key,value])=>old[key]!==value)
    .map(([key,value])=>{
      const name=key==="open"?"Trade":key.replace(/[A-Z]/g,c=>" "+c.toLowerCase());
      const previous=old[key]===undefined?"":format(key,old[key])+" → ";
      return name[0].toUpperCase()+name.slice(1)+" "+previous+format(key,value);
    });
}
