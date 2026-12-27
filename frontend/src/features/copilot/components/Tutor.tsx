import {ChatPanel} from "./ChatPanel";
import {useSimulationCopilot} from "../hooks/useSimulationCopilot";
import type {Simulation} from "../../market/lib/simulation";
export function Tutor({sim,restore,active,open,close}:{sim:Simulation;restore:(s:Simulation)=>void;active:boolean;open:boolean;close:()=>void}){
  const {lines,pending,error,send,revert,undo,clear}=useSimulationCopilot(sim,restore,active);
  return <ChatPanel {...{lines,pending,error,send,clear,active,open,close}}
    name="Tutor" title="Economics Tutor" intro="Ask about your graph or describe a market to try. Scenarios update your controls automatically."
    prompts={["Explain my graph","Show a $10 tax with inelastic demand and elastic supply. Who pays more?","What is elasticity?"]}
    extra={i=>undo?.index===i&&<button disabled={pending} onClick={revert}>Undo changes</button>} />;
}
