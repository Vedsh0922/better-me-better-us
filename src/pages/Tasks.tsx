import { useState } from 'react'
import { motion } from 'motion/react'
import { Check, PencilLine, Plus } from 'lucide-react'
import { Link } from 'react-router-dom'
import { defaults, onDay, percent, tasksFor, type Task } from '../lib/model'
import { DayPicker, Modal, Rating, Ring } from '../components/ui'
import { useSpace } from '../contexts/Space'

export function Tasks() {
  const {data,day,today,changeDay,owner,busy,save}=useSpace()
  const record=onDay(data.daily_tasks,day)
  const tasks=tasksFor(data,day)
  const rating=onDay(data.self_ratings,day)
  const [edit,setEdit]=useState<{index:number;task:Task;source:typeof record}>()
  const [failed,setFailed]=useState(false)
  const close=()=>{setEdit(undefined);setFailed(false)}
  const update=(items:Task[])=>save('daily_tasks',day,{tasks:items},record)
  return <div className="stack">
    <div className="between"><h1>Daily tasks</h1>{owner&&tasks.length<100&&<button className="alt" onClick={()=>setEdit({index:tasks.length,task:{group:'Personal growth',text:'',done:false,note:''},source:record})}><Plus size={18}/>Add task</button>}</div>
    <DayPicker day={day} today={today} change={changeDay}/>
    <div className="card row gap-5"><Ring value={percent(tasks)!}/><div><h2>{tasks.filter(t=>t.done).length} of {tasks.length} complete</h2><p className="hint mt-1">{owner?'Notice what helped, not just what got done. Tasks and notes are shared.':record?'Shared by your partner.':'No checklist saved for this day.'}</p></div></div>
    {owner&&<div className="card"><fieldset disabled={busy}><Rating label="How do I rate my actions today? · Shared" value={rating?.score} set={score=>void save('self_ratings',day,{score},rating)}/></fieldset></div>}
    {(owner||record)&&Object.keys(defaults).map(group=><section key={group} className="card"><h2 className="mb-3">{group}</h2>{tasks.map((task,index)=>task.group===group&&<div key={index} className="row border-t border-border py-1">
      <button className="flex-1 row py-3 text-left font-normal disabled:opacity-100" role="checkbox" aria-checked={task.done} disabled={!owner||busy} onClick={()=>update(tasks.map((t,i)=>index===i?{...t,done:!t.done}:t))}>
        <span className={'grid place-items-center size-6 rounded-lg border shrink-0 '+(task.done?'bg-berry border-berry text-white':'border-[#ccb5bf]')}>{task.done&&<motion.span initial={{scale:.4}} animate={{scale:1}}><Check size={17}/></motion.span>}</span>
        <span>{task.text}{task.note&&<span className="block hint whitespace-pre-wrap">{task.note}</span>}</span>
      </button>{owner&&<button className="icon" aria-label={'Edit '+task.text} onClick={()=>setEdit({task,index,source:record})}><PencilLine size={18}/></button>}
    </div>)}</section>)}
    {owner&&<Link to={'/journal?date='+day} className="btn">Reflect on this day</Link>}
    {edit&&<Modal title="Task & reflection" close={close}><form className="stack" onSubmit={async e=>{
      e.preventDefault();const next=[...tasks];next[edit.index]=edit.task
      if(await save('daily_tasks',day,{tasks:next},edit.source))close()
      else setFailed(true)
    }}>
      <label>Category<select value={edit.task.group} onChange={e=>setEdit({...edit,task:{...edit.task,group:e.target.value}})}>{Object.keys(defaults).map(g=><option key={g}>{g}</option>)}</select></label>
      <label>Action<input required maxLength={250} value={edit.task.text} onChange={e=>setEdit({...edit,task:{...edit.task,text:e.target.value}})}/></label>
      <label>Shared note<textarea maxLength={2000} value={edit.task.note} onChange={e=>setEdit({...edit,task:{...edit.task,note:e.target.value}})}/></label>
      <p className="hint">Actions carry forward to new days. Notes and checks stay on this date.</p>
      {failed&&<p className="notice" role="alert">Not saved. Check your connection or reload if changed elsewhere.</p>}
      <button className="btn" disabled={busy||!edit.task.text.trim()}>Save task</button>
    </form></Modal>}
  </div>
}
