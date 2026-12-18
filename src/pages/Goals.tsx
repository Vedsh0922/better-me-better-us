import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Modal } from '../components/ui'
import { useSpace } from '../contexts/Space'
import { pretty, suggestions, type RecordOf } from '../lib/model'

type Goal=RecordOf<'improvement_goals'>
function Editor({goal,close}:{goal?:Goal;close:()=>void}) {
  const {save,today,busy}=useSpace()
  const [title,setTitle]=useState(goal?.title??'')
  const [start,setStart]=useState(goal?.entry_date??today)
  const [target,setTarget]=useState(goal?.target??'')
  const [status,setStatus]=useState(goal?.status??'Planned')
  const [description,setDescription]=useState(goal?.description??'')
  const [failed,setFailed]=useState(false)
  return <Modal title={goal?'Edit goal':'New shared goal'} close={close}><form className="stack" onSubmit={async e=>{
    e.preventDefault()
    if(await save('improvement_goals',start,{title,description,target:target||null,status},goal))close()
    else setFailed(true)
  }}>
    <label>Title<input list="ideas" required maxLength={150} value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <datalist id="ideas">{suggestions.map(s=><option value={s} key={s}/>)}</datalist>
    <label>Description<textarea maxLength={5000} value={description} onChange={e=>setDescription(e.target.value)}/></label>
    <label>Start date<input required disabled={!!goal} type="date" value={start} onChange={e=>setStart(e.target.value)}/></label>
    <label>Target date · Optional<input type="date" min={start} value={target} onChange={e=>setTarget(e.target.value)}/></label>
    <label>Status<select value={status} onChange={e=>setStatus(e.target.value)}><option>Planned</option><option>In progress</option><option>Completed</option></select></label>
    {failed&&<p className="notice">Not saved. Check your connection or reload if changed elsewhere.</p>}
    <button disabled={busy||!title.trim()} className="btn">Save shared goal</button>
  </form></Modal>
}
function PersonalNote({goal}:{goal:Goal}) {
  const {data,save,today,busy}=useSpace()
  const current=data.goal_notes.find(n=>n.goal_id===goal.id)
  const [edit,setEdit]=useState<{source:typeof current;body:string}>()
  return <details><summary>Private notes</summary><label>Only visible to me<textarea maxLength={5000} value={edit?.body??current?.body??''} onChange={e=>setEdit({source:edit?edit.source:current,body:e.target.value})}/></label>
    <button className="link" disabled={!edit||busy} onClick={async()=>{if(edit&&await save('goal_notes',today,{goal_id:goal.id,body:edit.body},edit.source))setEdit(undefined)}}>Save private notes</button></details>
}
export function Goals() {
  const {owner,data}=useSpace()
  const [edit,setEdit]=useState<Goal|null>()
  return <div className="stack"><div className="between"><h1>Shared goals</h1>{owner&&<button className="btn" onClick={()=>setEdit(null)}><Plus size={18}/>New goal</button>}</div>
    {!data.improvement_goals.length&&<p className="card">No goals yet. {owner&&'Start with one small, specific change.'}</p>}
    {data.improvement_goals.map(g=><article key={g.id} className="card stack gap-3"><div className="between"><span className="pill">{g.status}</span>{owner&&<button className="link" onClick={()=>setEdit(g)}>Edit goal</button>}</div>
      <h2>{g.title}</h2><p className="hint">From {pretty(g.entry_date)} {g.target&&' · Target '+pretty(g.target)}</p><p className="whitespace-pre-wrap">{g.description}</p>
      <details><summary>Status history</summary>{data.goal_updates.filter(u=>u.goal_id===g.id).map(u=><p key={u.id}>{new Date(u.created_at).toLocaleString()} · {u.status}</p>)}</details>
      {owner&&<PersonalNote goal={g}/>}
    </article>)}{edit!==undefined&&<Editor goal={edit??undefined} close={()=>setEdit(undefined)}/>}
  </div>
}
