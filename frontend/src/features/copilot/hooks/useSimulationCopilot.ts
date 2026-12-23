import {useLayoutEffect,useRef,useState} from "react";
import {applyCommand,type Line} from "../../../../../shared/copilot";
import type {Simulation} from "../../market/lib/simulation";
import {ask} from "../api/tutor";
import {changes} from "../tools/changes";

function economicKey(sim:Simulation){
  const {scenario,trade,policy}=sim;
  return JSON.stringify([scenario,trade?.open,trade?.worldPrice,trade?.tariff,trade?.quota,trade?.quotaEnabled,policy]);
}

export function useSimulationCopilot(sim:Simulation,restore:(s:Simulation)=>void,active:boolean){
  const [lines,setLines]=useState<Line[]>([]);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [undo,setUndo]=useState<{before:Simulation;after:string;index:number}>();
  const request=useRef<AbortController|null>(null);
  const key=economicKey(sim);
  function cancel(){
    request.current?.abort();
    request.current=null;
    setPending(false);
  }
  useLayoutEffect(()=>{
    if(undo && undo.after!==key) setUndo(undefined);
    if(request.current){
      cancel();
      setError("Market or tab changed. Ask again for the latest graph.");
    }
  },[key,active]);
  async function send(message:string,retry=false){
    if(!message.trim()||request.current)return;
    const history=retry?lines.slice(0,-1):lines;
    const controller=request.current=new AbortController();
    setPending(true);
    setError("");
    setLines([...history,{role:"user",content:message}]);
    try{
      const recent=history.slice(-10);
      while(recent.length && new Blob([JSON.stringify({message,sim,history:recent})]).size>32768) recent.shift();
      const reply=await ask({message,history:recent,sim},controller.signal);
      if(controller.signal.aborted)return;
      let content=reply.text;
      if(reply.type==="simulation"){
        const next=applyCommand(sim,reply.command);
        const summary=changes(sim,next);
        if(summary){
          setUndo({before:sim,after:economicKey(next),index:history.length+1});
          restore(next);
          content=summary+"\n\n"+content;
        }
      }
      setLines(list=>[...list,{role:"assistant",content}]);
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Unable to reach tutor.");
    }finally{
      if(request.current===controller)cancel();
    }
  }
  function revert(){
    if(!undo||key!==undo.after)return;
    restore({...undo.before,display:sim.display});
    setUndo(undefined);
    setLines(list=>[...list,{role:"assistant",content:"Changes undone."}]);
  }
  return {lines,pending,error,send,revert,undo,clear(){
    cancel();setLines([]);setUndo(undefined);setError("");
  }};
}
