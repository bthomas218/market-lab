import {useEffect,useRef,useState} from "react";
import {useSimulationCopilot} from "../hooks/useSimulationCopilot";
import type {Simulation} from "../../market/lib/simulation";
export function Tutor({sim,restore,active,open,close}:{sim:Simulation;restore:(s:Simulation)=>void;active:boolean;open:boolean;close:()=>void}){
  const {lines,pending,error,send,revert,undo,clear}=useSimulationCopilot(sim,restore,active);
  const [text,setText]=useState("");
  const log=useRef<HTMLDivElement>(null);
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines,pending,error,open]);
  if(!open||!active)return null;
  return <section className="tutor" aria-label="Economics Tutor" onKeyDown={e=>{if(e.key==="Escape")close();}}>
    <div className="flex items-center gap-3"><h2 className="grow">Economics Tutor</h2>
      <button onClick={clear}>Clear</button><button aria-label="Close tutor" onClick={close}>✕</button></div>
    <div ref={log} role="log" className="overflow-auto grow space-y-3">
      {!lines.length && <><p>Ask about your graph or describe a market to try. Scenarios update your controls automatically.</p>
        {["Explain my graph","Show a $10 tax with inelastic demand and elastic supply. Who pays more?","What is elasticity?"].map(s=>
          <button className="block text-left" key={s} onClick={()=>send(s)}>{s}</button>)}</>}
      {lines.map((line,i)=><div key={i} className="whitespace-pre-wrap wrap-anywhere">
        <strong>{line.role==="user"?"You":"Tutor"}</strong><p>{line.content}</p>
        {undo?.index===i&&<button disabled={pending} onClick={revert}>Undo changes</button>}</div>)}
      {pending&&<p>Thinking…</p>}
      {error&&<p>{error} <button onClick={()=>send(lines.at(-1)!.content,true)}>Retry</button></p>}
    </div>
    <form onSubmit={e=>{e.preventDefault();send(text);setText("");}}>
      <textarea autoFocus aria-label="Ask the economics tutor" placeholder="Ask about economics…" maxLength={2000} value={text}
        onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
      <button disabled={pending||!text.trim()}>Send</button>
      <small className="block">Messages and graph settings go to OpenAI. AI can make mistakes.</small>
    </form>
  </section>;
}
