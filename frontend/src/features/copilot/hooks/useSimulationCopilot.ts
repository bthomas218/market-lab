import {useLayoutEffect,useRef,useState} from "react";
import {lastParameter,applyCommand,type Line} from "../../../../../shared/copilot";
import type {Simulation} from "../../market/lib/simulation";
import {ask} from "../api/tutor";
import {changes} from "../tools/changes";

function economicKey(sim:Simulation){
  const {scenario,trade,policy}=sim;
  return JSON.stringify([scenario,trade?.open,trade?.worldPrice,trade?.tariff,trade?.quota,trade?.quotaEnabled,policy]);
}

export function useSimulationCopilot(sim:Simulation,restore:(s:Simulation)=>void,active:boolean){
  const [lines,setLines]=useState<(Line & {changes?:string[]})[]>([]);
  const [pending,setPending]=useState(false);
  const [error,setError]=useState("");
  const [undo,setUndo]=useState<{before:Simulation;after:string;index:number}>();
  const request=useRef<AbortController|null>(null);
  const key=economicKey(sim);
  const applying=useRef<{before:Simulation;after:string;index:number;content:string;changes:string[]} | null>(null);
  function cancel(){
    request.current?.abort();
    request.current=null;
    setPending(false);
  }
  useLayoutEffect(()=>{
    const change=applying.current;
    if(change){
      applying.current=null;
      if(active && key===change.after){
        setUndo(change);
        setLines(list=>[...list,{role:"assistant",content:change.content,changes:change.changes}]);
      }else setError("Graph update could not be confirmed.");
    }
    if(!change && undo && undo.after!==key) setUndo(undefined);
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
      const parameter=undo?.after===key && undo.index>=0?lastParameter(undo.before,sim):undefined;
      const recent=history.slice(-10).map(({role,content,changes})=>({
        role,
        content:(changes?"Applied · "+changes.join(" · ")+"\n\n"+content:content).slice(0,4000)
      }));
      const question={message,sim,history:recent,lastParameter:parameter};
      while(recent.length && new Blob([JSON.stringify(question)]).size>32768) recent.shift();
      const reply=await ask(question,controller.signal);
      if(controller.signal.aborted)return;
      const content=reply.text;
      if(reply.type==="simulation"){
        const next=applyCommand(sim,reply.command);
        const summary=changes(sim,next);
        if(summary.length){
          applying.current={before:sim,after:economicKey(next),index:history.length+1,
            content,changes:summary};
          restore(next);
          return;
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
    if(!undo||pending||key!==undo.after)return;
    setError("");
    restore({...undo.before,display:sim.display});
    setUndo(undefined);
    setLines(list=>[...list,{role:"assistant",content:"Changes undone."}]);
  }
  return {lines,pending,error,send,revert,undo,clear(){
    cancel();setLines([]);setError("");
    // Detach Undo from the transcript and forget the conversational parameter.
    setUndo(previous=>previous && {...previous,index:-1});
  }};
}
