import {useEffect,useRef,useState} from "react";
import type {ReactNode} from "react";
export function ChatPanel({name,title,intro,prompts,extra,subtitle,lines,pending,error,send,clear,active,open,close}:{
  name:string; title:string; intro:string; prompts:string[]; extra:(i:number)=>ReactNode; subtitle?:ReactNode;
  lines:{role:string;content:string}[]; pending:boolean; error:string; send:(message:string,retry?:boolean)=>void;
  clear:()=>void; active:boolean; open:boolean; close:()=>void;
}){
  const [text,setText]=useState("");
  const [expanded,setExpanded]=useState(false);
  const panel=useRef<HTMLElement>(null);
  const resize=useRef<HTMLButtonElement>(null);
  const log=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLTextAreaElement>(null);
  useEffect(()=>{
    if(!open||!active){setExpanded(false);return;}
    // A mobile keyboard would obscure the graph before a question is typed.
    const target=resize.current?.offsetWidth?resize.current:input.current;
    target?.focus({preventScroll:true});
  },[active,open]);
  useEffect(()=>{
    const viewport=window.visualViewport;
    const sheet=panel.current;
    if(!viewport||!sheet)return;
    // Some browsers resize only the visual viewport for the on-screen keyboard.
    const alignSheet=()=>{
      const inset=window.innerHeight-viewport.height-viewport.offsetTop;
      sheet.style.setProperty("--chat-bottom",viewport.scale===1?Math.max(0,inset)+"px":"0px");
      sheet.style.setProperty("--chat-height",viewport.scale===1?viewport.height+"px":"100dvh");
    };
    alignSheet();
    viewport.addEventListener("resize",alignSheet);
    viewport.addEventListener("scroll",alignSheet);
    return ()=>{
      viewport.removeEventListener("resize",alignSheet);
      viewport.removeEventListener("scroll",alignSheet);
    };
  },[active,open]);
  useEffect(()=>{if(log.current)log.current.scrollTop=lines.length?log.current.scrollHeight:0;},[lines,pending,error,open]);
  if(!open||!active)return null;
  return <section ref={panel} className="tutor" data-expanded={expanded} aria-label={title} onKeyDown={e=>{if(e.key==="Escape")close();}}>
    <div className="flex items-center gap-3"><h2 className="grow">{title}</h2>
      <button onClick={clear}>Clear</button>
      <button ref={resize} className="chatResize" aria-label={expanded?"Show chart and chat":"Expand chat"}
        onClick={()=>setExpanded(!expanded)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={expanded?"M6 9l6 6 6-6":"M6 15l6-6 6 6"}/>
        </svg>
      </button>
      <button aria-label={"Close "+name.toLowerCase()} onClick={close}>✕</button></div>
    {subtitle}
    <div ref={log} role="log" className="overflow-auto grow space-y-3">
      {!lines.length && <><p>{intro}</p>
        {prompts.map(s=>
          <button className="block text-left" key={s} onClick={()=>send(s)}>{s}</button>)}</>}
      {lines.map((line,i)=><div key={i} className="whitespace-pre-wrap wrap-anywhere">
        <strong>{line.role==="user"?"You":name}</strong><p>{line.content}</p>
        {extra(i)}</div>)}
      {pending&&<p>Thinking…</p>}
      {error&&<p>{error} <button onClick={()=>send(lines.at(-1)!.content,true)}>Retry</button></p>}
    </div>
    <form onSubmit={e=>{e.preventDefault();send(text);setText("");}}>
      <textarea ref={input} aria-label={"Ask the "+title.toLowerCase()} placeholder={name==="Tutor"?"Ask about economics…":"Ask about this chart…"} maxLength={2000} value={text}
        onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
      <button disabled={pending||!text.trim()}>Send</button>
      <small className="block">Messages and graph settings go to OpenAI. AI can make mistakes.</small>
    </form>
  </section>;
}
