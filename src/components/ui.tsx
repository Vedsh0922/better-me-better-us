import { useEffect, useRef, type ReactNode } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { offset, pretty, scale } from '../lib/model'

export function Brand() {
  return <div className="row font-serif text-xl font-medium tracking-tight"><img width="39" height="39" src="./icons/heart.svg" alt=""/>Better Me, Better Us</div>
}
export function Loading({text='Opening your space…'}:{text?:string}) {
  return <div role="status" className="min-h-[60dvh] grid place-content-center justify-items-center gap-5"><motion.img initial={{scale:.8,opacity:0}} animate={{scale:1,opacity:1}} className="pulse" src="./icons/heart.svg" alt="" width={58}/><p className="script text-berry">{text}</p></div>
}
export function Modal({title,close,children}:{title:string;close:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const el=ref.current!;el.showModal();return ()=>el.close()},[])
  return <dialog ref={ref} aria-label={title} onCancel={close}>
    <div className="between mb-4"><h2>{title}</h2><button className="icon" aria-label="Close" onClick={close}><X/></button></div>{children}
  </dialog>
}
export function Ring({value}:{value:number}) {
  const reduce=useReducedMotion()
  return <div className="relative w-24 shrink-0"><svg viewBox="0 0 100 100" fill="none" strokeWidth="8" className="-rotate-90"><circle cx="50" cy="50" r="43" stroke="#f6e2e5"/><motion.circle cx="50" cy="50" r="43" stroke="#bb5572" strokeLinecap="round" initial={{pathLength:0}} animate={{pathLength:value/100}} transition={{duration:reduce?0:.7}}/></svg><b className="absolute inset-0 grid place-items-center text-xl">{value}%</b></div>
}
export function DayPicker({day,today,change}:{day:string;today:string;change:(s:string)=>void}) {
  return <div className="row justify-center bg-white rounded-2xl border border-border p-1">
    <button className="icon" aria-label="Previous day" onClick={()=>change(offset(day,-1))}><ChevronLeft/></button>
    <label className="relative text-center flex-1 cursor-pointer focus-within:ring-2 ring-berry rounded-lg">{day===today?'Today · ':''}{pretty(day)}<input aria-label="Choose date" className="absolute inset-0 opacity-0 cursor-pointer" type="date" value={day} max={today} onClick={e=>e.currentTarget.showPicker?.()} onChange={e=>{const d=e.target.value;if(d&&d<=today)change(d)}}/></label>
    <button className="icon" aria-label="Next day" disabled={day>=today} onClick={()=>change(offset(day,1))}><ChevronRight/></button>
  </div>
}
export function Rating({label,value,set}:{label:string;value?:number;set:(n:number)=>void}) {
  return <fieldset><legend>{label}</legend><div className="grid grid-cols-5 gap-2 mt-3">{scale.map((s,i)=><button type="button" aria-pressed={value===i+1} title={s} aria-label={`${i+1}: ${s}`} key={s} className={value===i+1?'btn px-1':'alt px-1'} onClick={()=>set(i+1)}>{i+1}</button>)}</div><p className="hint mt-2">{value?scale[value-1]:'Choose a rating'}</p></fieldset>
}
export function Answers({labels,values,set}:{labels:string[];values:string[];set?:(v:string[])=>void}) {
  return <div className="stack">{labels.map((label,i)=>set?<label key={label}>{label}<textarea maxLength={5000} rows={3} value={values[i]} onChange={e=>set(values.map((v,j)=>i===j?e.target.value:v))}/></label>:values[i]&&<div key={label}><b>{label}</b><p className="whitespace-pre-wrap">{values[i]}</p></div>)}</div>
}
