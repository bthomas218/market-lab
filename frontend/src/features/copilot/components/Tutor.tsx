import {ChatPanel} from "./ChatPanel";
import {useSimulationCopilot} from "../hooks/useSimulationCopilot";
import type {Simulation} from "../../market/lib/simulation";
export function Tutor({sim,restore,active,open,close}:{sim:Simulation;restore:(s:Simulation)=>void;active:boolean;open:boolean;close:()=>void}){
  const {lines,pending,error,send,revert,undo,clear}=useSimulationCopilot(sim,restore,active);
  return <ChatPanel {...{lines,pending,error,send,clear,active,open,close,detachedUndo:undo?.index===-1?revert:undefined}}
    name="Tutor" title="Economics Tutor" intro="Ask about your graph or describe a market to try. Scenarios update your controls automatically."
    thinking="Preparing an explanation for your graph…"
    prompts={[
      {label:"Explain my graph"},
      {label:"Simulate a $10 tax",message:"Show a $10 tax with inelastic demand and elastic supply. Who pays more?",updatesChart:true},
      {label:"What is elasticity?"}
    ]}
    extra={i=>undo?.index===i&&<button disabled={pending} onClick={revert}>Undo changes</button>} />;
}
