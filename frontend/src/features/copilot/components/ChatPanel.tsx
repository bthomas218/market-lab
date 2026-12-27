import {useEffect,useLayoutEffect,useRef,useState} from "react";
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

export function ChatPanel({name,title,intro,prompts,extra,subtitle,thinking,lines,pending,error,send,clear,detachedUndo,active,open,close}:{
  name:string; title:string; intro:string; thinking:string; prompts:Prompt[]; extra:(i:number)=>ReactNode; subtitle?:ReactNode;
  lines:{role:string;content:string;changes?:string[]}[]; pending:boolean; error:string; send:(message:string,retry?:boolean)=>void;
  clear:()=>void; detachedUndo?:()=>void; active:boolean; open:boolean; close:()=>void;
}){
  const [text,setText]=useState("");
  const [expanded,setExpanded]=useState(false);
  const panel=useRef<HTMLElement>(null);
  const resize=useRef<HTMLButtonElement>(null);
  const log=useRef<HTMLDivElement>(null);
  const input=useRef<HTMLTextAreaElement>(null);
  function focusChat(){
    // A mobile keyboard would obscure the graph before a question is typed.
    const target=resize.current?.offsetWidth?resize.current:input.current;
    target?.focus({preventScroll:true});
  }
  useEffect(()=>{
    if(!open||!active){setExpanded(false);return;}
    focusChat();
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
  // A starter, Clear, Retry or Undo button can disappear while focused.
  useEffect(()=>{
    if(active && open && document.activeElement===document.body){
      focusChat();
    }
  },[lines,active,open]);
  const latest=useRef<HTMLDivElement>(null);
  const following=useRef(true);
  const [showJump,setShowJump]=useState(false);
  function trackScroll(){
    const el=log.current;
    if(!el)return;
    following.current=el.scrollHeight-el.scrollTop-el.clientHeight<=24;
    setShowJump(!following.current);
  }
  useEffect(()=>{
    const el=log.current;
    if(!el||!lines.length)return;
    const observer=new ResizeObserver(trackScroll);
    observer.observe(el);
    return ()=>observer.disconnect();
  },[active,open,lines.length]);
  function jumpToLatest(){
    const el=log.current;
    if(!el)return;
    el.scrollTop=el.scrollHeight;
    trackScroll();
  }
  useLayoutEffect(()=>{
    const el=log.current;
    if(!el){
      following.current=true;
      return;
    }
    if(!lines.length){
      el.scrollTop=0;
      following.current=true;
      setShowJump(false);
    }else if(pending){
      jumpToLatest();
    }else if(following.current){
      // Keep the start of a long reply in view without moving the page.
      if(latest.current && !error){
        el.scrollTop+=latest.current.getBoundingClientRect().top-el.getBoundingClientRect().top;
        trackScroll();
      }else jumpToLatest();
    }
  },[lines,pending,error,open,active]);
  if(!open||!active)return null;
  return <section id="copilot-chat" ref={panel} className="tutor" data-expanded={expanded} aria-label={title} onKeyDown={e=>{if(e.key==="Escape")close();}}>
    <div className="chatHeader">
      <div><h2>{title}</h2>{subtitle}</div>
      {lines.length>0&&<button className="chatClear" title="Clear conversation" aria-label="Clear conversation" onClick={clear}>
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>
        </svg>
      </button>}
      <button ref={resize} className="chatResize" aria-label={expanded?"Show chart and chat":"Expand chat"}
        onClick={()=>setExpanded(!expanded)}>
        <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d={expanded?"M6 9l6 6 6-6":"M6 15l6-6 6 6"}/>
        </svg>
      </button>
      <button aria-label={"Close "+name.toLowerCase()} onClick={close}>✕</button></div>
    {detachedUndo&&<button className="chatUndo" disabled={pending} onClick={detachedUndo}>Undo changes</button>}
    <div ref={log} onScroll={trackScroll} role="log" className="overflow-auto grow space-y-3">
      {!lines.length && <><p>{intro}</p>
        <Examples prompts={prompts} send={send}/></>}
      {lines.map((line,i)=><div ref={i===lines.length-1?latest:undefined} key={i} className={line.role==="user"?"chatUser":undefined}>
        <strong>{line.role==="user"?"You":name}</strong>
        {line.changes&&<div className="chatChanges">
          <strong>Simulation updated</strong>
          <ul>{line.changes.map(change=><li key={change}>{change}</li>)}</ul>
          {extra(i)}
        </div>}
        <p className="whitespace-pre-wrap">{line.content}</p>
        {!line.changes&&extra(i)}</div>)}
      {pending&&<p className="chatPending">{thinking}</p>}
      {error&&<p className="chatError">{error} <button onClick={()=>send(lines.at(-1)!.content,true)}>Retry</button></p>}
    </div>
    {showJump&&lines.length>0&&<button className="chatJump" onClick={()=>{jumpToLatest();focusChat();}}>Jump to latest</button>}
    <form onSubmit={e=>{
      e.preventDefault();
      if(pending||!text.trim())return;
      send(text);
      setText("");
    }}>
      <div className="chatComposer">
        <textarea rows={1} ref={input} aria-label={"Ask "+title} placeholder={name==="Tutor"?"Ask about economics…":"Ask about this chart…"} maxLength={2000} value={text}
        onChange={e=>setText(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&!e.shiftKey&&!e.nativeEvent.isComposing){e.preventDefault();e.currentTarget.form?.requestSubmit();}}}/>
        <button aria-label="Send" title="Send" disabled={pending||!text.trim()}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 20V4m-7 7 7-7 7 7"/>
          </svg>
        </button>
      </div>
      <small className="block">Messages and graph settings go to OpenAI. AI can make mistakes.</small>
    </form>
  </section>;
}
