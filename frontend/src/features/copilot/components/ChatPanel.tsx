import {useEffect,useRef,useState} from "react";
import type {ReactNode} from "react";
type Prompt = { label:string; message?:string; updatesChart?:boolean };

function Examples({prompts,send}:{prompts:Prompt[];send:(message:string)=>void}){
  const buttons=prompts.map(({label,message,updatesChart})=>
    <button className="chatPrompt" key={label} onClick={()=>send(message??label)}>
      <span>{label}</span>
      {updatesChart&&<small>Updates chart</small>}
    </button>
  );
  return <>
    {buttons.slice(0,3)}
    {buttons.length>3&&<details className="chatExamples">
      <summary>More examples</summary>
      {buttons.slice(3)}
    </details>}
  </>;
}

export function ChatPanel({name,title,intro,prompts,extra,subtitle,thinking,lines,pending,error,send,clear,active,open,close}:{
  name:string; title:string; intro:string; thinking:string; prompts:Prompt[]; extra:(i:number)=>ReactNode; subtitle?:ReactNode;
  lines:{role:string;content:string;changes?:string[]}[]; pending:boolean; error:string; send:(message:string,retry?:boolean)=>void;
  clear:()=>void; active:boolean; open:boolean; close:()=>void;
}){
  const [text,setText]=useState("");
  const log=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{if(active&&open&&document.activeElement===document.body)input.current?.focus({preventScroll:true});},[lines,active,open]);
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines,pending,error,open]);
  if(!open||!active)return null;
  return <section className="tutor" aria-label={title} onKeyDown={e=>{if(e.key==="Escape")close();}}>
    <div className="flex items-center gap-3"><h2 className="grow">{title}</h2>
      <button onClick={clear}>Clear</button><button aria-label={"Close "+name.toLowerCase()} onClick={close}>✕</button></div>
    {subtitle}
    <div ref={log} role="log" className="overflow-auto grow space-y-3">
      {!lines.length && <><p>{intro}</p>
        <Examples prompts={prompts} send={send}/></>}
      {lines.map((line,i)=><div key={i} className="whitespace-pre-wrap wrap-anywhere">
        <strong>{line.role==="user"?"You":name}</strong>
        {line.changes&&<div className="chatChanges">
          <strong>Simulation updated</strong>
          <ul>{line.changes.map(change=><li key={change}>{change}</li>)}</ul>
          {extra(i)}
        </div>}
        <p>{line.content}</p>
        {!line.changes&&extra(i)}</div>)}
      {pending&&<p className="chatPending">{thinking}</p>}
      {error&&<p>{error} <button onClick={()=>send(lines.at(-1)!.content,true)}>Retry</button></p>}
    </div>
    <form onSubmit={e=>{e.preventDefault();send(text);setText("");}}>
      <textarea ref={input} autoFocus aria-label={"Ask the "+title.toLowerCase()} placeholder={name==="Tutor"?"Ask about economics…":"Ask about this chart…"} maxLength={2000} value={text}
        onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
      <button disabled={pending||!text.trim()}>Send</button>
      <small className="block">Messages and graph settings go to OpenAI. AI can make mistakes.</small>
    </form>
  </section>;
}
