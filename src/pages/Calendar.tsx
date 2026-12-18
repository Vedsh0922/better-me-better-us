import { motion } from 'motion/react'
import { Link } from 'react-router-dom'
import { ChevronLeft,ChevronRight } from 'lucide-react'
import { useSpace } from '../contexts/Space'
import { localDay,offset,onDay,parse,pretty,prompts,scoreText } from '../lib/model'
import { Answers } from '../components/ui'
import { PartnerActions,Review,Thread } from './Feedback'

export function Calendar() {
  const {data,day,today,owner,changeDay}=useSpace()
  const first=day.slice(0,7)+'-01'
  const next=offset(first,32).slice(0,7)+'-01'
  const count=parse(offset(next,-1)).getDate()
  const tasks=onDay(data.daily_tasks,day)?.tasks
  const entry=onDay(data.journal_entries,day)
  const review=onDay(data.behaviour_reviews,day)
  const notes=data.feedback_notes.filter(n=>n.entry_date===day||data.feedback_responses.some(r=>r.note_id===n.id&&r.entry_date===day))
  const changes=data.goal_updates.filter(r=>localDay(new Date(r.created_at))===day)
  const labels=owner?['Checklist complete','Reflection saved','Review','Written feedback']:['His checklist complete','My review','My note','His reply']
  const colors=owner?['#a84262','#8670b6','#37817c','#c17224']:['#a84262','#37817c','#c17224','#8670b6']
  const partnerId=data.feedback_notes[0]?.user_id
  const replyDays=new Set(data.feedback_responses.filter(r=>r.user_id!==partnerId).map(r=>r.entry_date))
  return <div className="stack">
    <div className="between"><h1>Calendar</h1><button className="alt" onClick={()=>changeDay(today)}>Today</button></div>
    {!owner&&<PartnerActions day={day}/>}
    <div className="card stack"><div className="between">
      <button aria-label="Previous month" className="icon" onClick={()=>changeDay(offset(first,-1))}><ChevronLeft/></button><h2>{pretty(first,{month:'long',year:'numeric'})}</h2>
      <button aria-label="Next month" className="icon" disabled={next>today} onClick={()=>changeDay(next)}><ChevronRight/></button>
    </div>
    <motion.div key={first} initial={{opacity:0,x:6}} animate={{opacity:1,x:0}} className="grid grid-cols-7 gap-1 text-center">{'MTWTFSS'.split('').map((l,i)=><b className="hint" key={i}>{l}</b>)}
      {Array.from({length:count},(_,i)=>{
        const d=offset(first,i),r=onDay(data.behaviour_reviews,d)
        const complete=onDay(data.daily_tasks,d)?.tasks.every(t=>t.done)
        const hasNote=!!onDay(data.feedback_notes,d)
        const flags=owner?[complete,!!onDay(data.journal_entries,d)?.answers,!!r,hasNote||r?.answers.some(Boolean)||r?.items.some(v=>v.feedback||v.example)]:
          [complete,!!r,hasNote,replyDays.has(d)]
        return <motion.button whileTap={{scale:.94}} aria-label={pretty(d)+' '+labels.filter((_,j)=>flags[j]).join(', ')} aria-pressed={day===d} key={i} disabled={d>today} onClick={()=>changeDay(d)} style={{gridColumnStart:i?undefined:1+(parse(d).getDay()+6)%7}} className="rounded-xl min-h-12 aria-pressed:bg-blush aria-pressed:ring-1 ring-berry disabled:opacity-30 hover:bg-mist">{i+1}
          <span className="flex justify-center gap-0.5 h-1.5">{flags.map((f,j)=>f&&<i key={j} className="size-1.5 rounded-full" style={{background:colors[j]}}/>)}</span>
        </motion.button>
      })}</motion.div>
    <div className="row flex-wrap hint">{labels.map((l,i)=><span className="row gap-1" key={l}><i className="size-2 rounded-full" style={{background:colors[i]}}/>{l}</span>)}</div></div>
    <h2>{pretty(day)}</h2>
    {!owner&&<>
      {notes.map(n=><Thread key={n.id} note={n}/>)}
      {!notes.length&&!review&&<p className="hint">No notes or reviews for this day. You can leave a note without rating anything.</p>}
      {review&&<details className="card"><summary>View my review</summary><Review record={review}/></details>}
      <Link className="link" to={'/feedback?date='+day}>All conversations</Link>
    </>}
    <section className="card stack"><h3>{owner?'Self-rating':'His self-rating'} · {scoreText(onDay(data.self_ratings,day)?.score,'Not rated')}</h3>
      <Link className="link justify-start" to={'/tasks?date='+day}>{tasks?`${tasks.filter(t=>t.done).length} / ${tasks.length} tasks`:'No saved tasks'} · Open day</Link>
      {tasks&&<details><summary>Checklist & notes</summary>{tasks.map((t,i)=><p key={i} className="mb-3 whitespace-pre-wrap">{t.done?'✓':'○'} {t.text} {t.note&&'— '+t.note}</p>)}</details>}
    </section>
    {owner&&<section className="card stack"><Link className="link justify-start" to={'/journal?date='+day}>{entry?.answers?'Reflection':entry?.draft?'Private draft':'No reflection'} · Open journal</Link>{entry?.answers&&<Answers labels={prompts} values={entry.answers}/>}</section>}
    {owner&&<section className="card stack">{review?<Review record={review}/>:'Not reviewed'}<Link className="link" to={'/feedback?date='+day}>Open feedback</Link></section>}
    {owner&&notes.map(n=><Thread key={n.id} note={n} reply={false}/>)}
    {changes.map(c=><p className="card" key={c.id}>{data.improvement_goals.find(g=>g.id===c.goal_id)?.title} · {c.status}</p>)}
  </div>
}
