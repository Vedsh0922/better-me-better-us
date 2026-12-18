import { useEffect, useRef, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { DayPicker, Answers } from '../components/ui'
import { useSpace } from '../contexts/Space'
import { onDay, pretty, prompts } from '../lib/model'

export function Journal() {
  const {day,today,changeDay,data,save,offline}=useSpace()
  const current=onDay(data.journal_entries,day)
  const base=useRef(current)
  const [values,setValues]=useState(current?.draft??current?.answers??prompts.map(()=>''))
  const [query,search]=useState('')
  const [status,setStatus]=useState(current?.draft?'Draft saved':current?.answers?'Entry saved':'')
  const dirty=useRef(false)
  const retryManually=useRef(false)
  const saving=useRef(false)
  const timer=useRef<number>(0)
  const latest=useRef(values)
  const write=useRef(save)
  write.current=save
  const matches=data.journal_entries.filter(r=>[...r.answers??[],...r.draft??[]].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  useEffect(()=>{
    if(!dirty.current&&!saving.current&&current?.updated_at!==base.current?.updated_at){
      base.current=current
      latest.current=current?.draft??current?.answers??prompts.map(()=>'')
      setValues(latest.current);setStatus(current?.draft?'Draft saved':'Entry saved')
    }
  },[current])
  async function persist(final:boolean) {
    clearTimeout(timer.current)
    if(saving.current||(!final&&(!dirty.current||retryManually.current)))return
    saving.current=true
    const snapshot=latest.current
    setStatus('Saving…')
    const row=await write.current('journal_entries',day,{
      answers:final?snapshot:base.current?.answers??null,draft:final?null:snapshot,
    },base.current)
    saving.current=false
    if(!row){retryManually.current=true;setStatus('Not saved. Keep this page open and retry, or copy your text before reloading.');return}
    retryManually.current=false
    base.current=row
    dirty.current=snapshot!==latest.current
    if(dirty.current) void persist(false)
    else setStatus(final?'Entry saved':'Draft saved')
  }
  useEffect(()=>{
    const flush=()=>{if(document.hidden) void persist(false)}
    const warn=(e:BeforeUnloadEvent)=>{if(dirty.current)e.preventDefault()}
    document.addEventListener('visibilitychange',flush);window.addEventListener('beforeunload',warn)
    return ()=>{document.removeEventListener('visibilitychange',flush);window.removeEventListener('beforeunload',warn);void persist(false)}
  },[])
  return <div className="stack">
    <div className="between"><h1>My journal</h1><span className="pill row"><LockKeyhole size={14}/>Only me</span></div>
    <DayPicker day={day} today={today} change={changeDay}/>
    <details className="card py-2"><summary>Search journal history</summary>
      <input aria-label="Search journal" type="search" placeholder="Search entries and drafts" value={query} onChange={e=>search(e.target.value)}/>
      <div className="max-h-52 overflow-auto">{matches.map(r=><button key={r.id} className="block text-left w-full py-3 border-b border-border" onClick={()=>changeDay(r.entry_date)}>{pretty(r.entry_date)} {r.draft&&'· Draft'}<span className="hint block truncate">{(r.draft??r.answers)?.join(' ')}</span></button>)}{!matches.length&&<p className="hint py-3">No matching entries yet.</p>}</div>
    </details>
    <section className="card stack"><p className="script text-berry">A moment to be honest with myself…</p>
      {offline&&<p className="notice">Offline · Reconnect to continue writing. Keep this page open if you have unsaved changes.</p>}
      <fieldset disabled={offline}><Answers labels={prompts} values={values} set={next=>{
        latest.current=next;setValues(next);dirty.current=true;clearTimeout(timer.current)
        retryManually.current=false
        setStatus(offline?'Offline · Unsaved':'Unsaved changes')
        if(!offline)timer.current=window.setTimeout(()=>void persist(false),700)
      }}/></fieldset>
      <div className="between sticky bottom-20 lg:bottom-3 bg-white rounded-2xl py-2"><span className="hint flex-1" role="status">{status}</span>
        <button className="btn" disabled={offline||saving.current||!values.some(v=>v.trim())} onClick={()=>persist(true)}>Save entry</button>
      </div>
    </section>
  </div>
}
