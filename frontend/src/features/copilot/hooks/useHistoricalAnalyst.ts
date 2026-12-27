import {useLayoutEffect,useRef,useState} from "react";
import type {AnalystContext,AnalystReply,AnalystTurn} from "../../../../../shared/analyst";
import {ask} from "../api/analyst";

type Entry=AnalystTurn & {reply?:AnalystReply};
export function useHistoricalAnalyst(context:AnalystContext,active:boolean){
  const [lines,setLines]=useState<Entry[]>([]);
  const [error,setError]=useState("");
  const [pending,setPending]=useState(false);
  const current=useRef<AbortController|null>(null);
  function cancel(){
    current.current?.abort();
    current.current=null;
    setPending(false);
  }
  useLayoutEffect(()=>()=> {
    if(current.current){
      cancel();
      setError("Chart or tab changed. Retry for the current chart.");
    }
  },[active,context.year,context.demand,context.supply]);

  async function send(message:string,retry=false){
    if(!message.trim()||current.current)return;
    const previous=retry?lines.slice(0,-1):lines;
    const history=previous.slice(-10).map(({role,content,context,reply})=>({
      role,context,content:[content,...(reply?.facts.map(f=>f.text)??[])].join("\n").slice(0,4000)
    }));
    const question={message,history,context};
    while(history.length && new Blob([JSON.stringify(question)]).size>32768)history.shift();
    const controller=current.current=new AbortController();
    setError("");
    setPending(true);
    setLines([...previous,{role:"user",content:message,context}]);
    try{
      const reply=await ask(question,controller.signal);
      if(!controller.signal.aborted)
        setLines(list=>[...list,{role:"assistant",content:reply.text,context,reply}]);
    }catch(e){
      if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Analyst unavailable.");
    }finally{
      if(current.current===controller)cancel();
    }
  }
  return {lines,error,pending,send,clear(){cancel();setLines([]);setError("");}};
}
