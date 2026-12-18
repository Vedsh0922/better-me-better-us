import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Answers, DayPicker, Modal, Rating } from '../components/ui'
import { useSpace } from '../contexts/Space'
import { categories, questions, scale, pretty, onDay, scoreText, reviewScore, type RecordOf } from '../lib/model'

export function Review({record}:{record:RecordOf<'behaviour_reviews'>}) {
  return <div className="stack"><h2>Review · {scoreText(reviewScore(record))}</h2>
    {record.items.map((item,i)=><div key={i} className="border-t border-border pt-3"><div className="between"><b>{categories[i]}</b><span className="pill">{item.score} · {scale[item.score-1]}</span></div>
      <p className="whitespace-pre-wrap">{item.feedback}</p>{item.example&&<p className="hint whitespace-pre-wrap">Example: {item.example}</p>}</div>)}
    <Answers labels={questions} values={record.answers}/>
  </div>
}
function ReviewForm({record,day,close,onSaved}:{record?:RecordOf<'behaviour_reviews'>;day:string;close:()=>void;onSaved:()=>void}) {
  const {save,busy,offline}=useSpace()
  const [source]=useState(record)
  const [items,setItems]=useState(source?.items??categories.map(()=>({score:0,feedback:'',example:''})))
  const [answers,setAnswers]=useState(source?.answers??questions.map(()=>''))
  const [failed,setFailed]=useState(false)
  const rated=items.filter(i=>i.score).length
  return <Modal title="Your perspective" close={close}><div className="stack">
    <p className="hint">Only shared with your partner when you submit. You can skip any day or just leave a note instead.</p>
    <div className="bg-mist rounded-2xl p-4 text-sm">{scale.map((s,i)=><p key={s}>{i+1} · {s}</p>)}</div>
    {items.map((item,i)=>{
      const update=(patch:Partial<typeof item>)=>setItems(items.map((v,j)=>i===j?{...v,...patch}:v))
      return <div key={i} className="border-b border-border pb-3"><Rating label={categories[i]} value={item.score} set={score=>update({score})}/>
        <details><summary>Feedback & example {item.feedback||item.example?'· Added':'· Optional'}</summary>
          <label>Feedback<textarea maxLength={2000} value={item.feedback} onChange={e=>update({feedback:e.target.value})}/></label>
          <label>Example<textarea maxLength={2000} value={item.example} onChange={e=>update({example:e.target.value})}/></label>
        </details></div>
    })}
    <details open={!!source?.answers.some(Boolean)}><summary>In your own words · Optional</summary><Answers labels={questions} values={answers} set={setAnswers}/></details>
    <div className="sticky bottom-0 bg-white rounded-2xl p-2 border border-border">
      <p className="hint" role="status">{offline?'Reconnect to share your review.':failed?'Not saved. Keep this open and check your connection.':`${rated} of ${items.length} rated · ${pretty(day)}`}</p>
      <div className="between"><button className="link" onClick={close}>Cancel</button><button className="btn" disabled={busy||offline||rated!==items.length} onClick={async()=>{
        if(await save('behaviour_reviews',day,{items,answers},source))onSaved()
        else setFailed(true)
      }}>{source?'Save changes':'Share review'}</button></div>
    </div>
  </div></Modal>
}
function NoteForm({day,onSaved}:{day:string;onSaved?:()=>void}) {
  const {save,busy,offline}=useSpace()
  const [kind,choose]=useState('Appreciation'),[body,setBody]=useState('')
  const [failed,setFailed]=useState(false)
  return <form className="stack" onSubmit={async e=>{
    e.preventDefault()
    const result=await save('feedback_notes',day,{kind,body})
    setFailed(!result)
    if(result){setBody('');onSaved?.()}
  }}>
    <label>Kind<select disabled={busy} value={kind} onChange={e=>choose(e.target.value)}><option>Appreciation</option><option>Suggestion</option><option>Constructive feedback</option></select></label>
    <label>Message · {pretty(day)}<textarea rows={4} disabled={busy} maxLength={5000} required value={body} onChange={e=>setBody(e.target.value)}/></label>
    {(offline||failed)&&<p className="notice" role="alert">{offline?'Reconnect to share your note.':'Not saved. Keep this open and try again.'}</p>}
    <button className="btn" disabled={busy||offline||!body.trim()}>Share note</button>
  </form>
}
export function PartnerActions({day}:{day:string}) {
  const {data,owner,today}=useSpace()
  const [action,open]=useState<'note'|'review'>()
  const [status,notify]=useState('')
  if(owner)return null
  const review=onDay(data.behaviour_reviews,day)
  const close=()=>open(undefined)
  const saved=()=>{notify(action==='note'?'Note shared':review?'Review updated':'Review shared');close()}
  return <section className="card stack gap-3" aria-label="Share feedback">
    <div className="between"><h2>{day===today?'Today · ':''}{pretty(day)}</h2>
      {review&&<span className="pill">My review · {scoreText(reviewScore(review))}</span>}
    </div>
    <div className="grid grid-cols-2 gap-2">
      <button className="btn px-2" onClick={()=>{notify('');open('note')}}>Leave a note</button>
      <button className="alt px-2" onClick={()=>{notify('');open('review')}}>{review?'Edit review':'Write a review'}</button>
    </div>
    {status&&<p role="status" className="hint">{status}</p>}
    {action==='note'&&<Modal title="Leave a shared note" close={close}><NoteForm day={day} onSaved={saved}/></Modal>}
    {action==='review'&&<ReviewForm day={day} record={review} close={close} onSaved={saved}/>}
  </section>
}
export function Thread({note,reply=true}:{note:RecordOf<'feedback_notes'>;reply?:boolean}) {
  const {data,today,save,busy,owner}=useSpace()
  const [body,setBody]=useState(''), [plan,setPlan]=useState('')
  const responses=data.feedback_responses.filter(r=>r.note_id===note.id).reverse()
  return <article className="card stack"><div className="between"><span className="pill">{note.kind}</span><span className="hint">{pretty(note.entry_date)}</span></div><p className="whitespace-pre-wrap">{note.body}</p>
    {responses.map(r=><div key={r.id} className={'rounded-2xl p-4 whitespace-pre-wrap '+(r.user_id===note.user_id?'bg-blush mr-4':'bg-mist ml-4')}><p className="hint">{(r.user_id===note.user_id)!==owner?'You':'Partner'} · {new Date(r.created_at).toLocaleString()}</p>{r.body}{r.change_plan&&<p><b>What I’ll change: </b>{r.change_plan}</p>}</div>)}
    {reply&&<details><summary>Reply thoughtfully</summary><form className="stack" onSubmit={async e=>{e.preventDefault();if(await save('feedback_responses',today,{note_id:note.id,body,change_plan:plan})){setBody('');setPlan('')}}}>
      <label>Response<textarea required maxLength={5000} value={body} onChange={e=>setBody(e.target.value)}/></label>
      {owner&&<label>What I’ll change<textarea maxLength={5000} value={plan} onChange={e=>setPlan(e.target.value)}/></label>}
      <button className="btn" disabled={!body.trim()||busy}>Send reply</button></form></details>}
  </article>
}
export function Feedback() {
  const {owner,today,day,changeDay,data,paired}=useSpace()
  const review=onDay(data.behaviour_reviews,day)
  const [editing,edit]=useState(false)
  const close=()=>edit(false)
  return <div className="stack"><h1>{owner?'Her feedback':'My feedback'}</h1>
    {!paired&&<Link className="link" to="/invite">Invite your partner to share this space</Link>}
    <DayPicker day={day} today={today} change={changeDay}/>
    <section className="card stack">{editing&&!owner?<ReviewForm day={day} record={review} close={close} onSaved={close}/>:<>
      {review?<Review record={review}/>:<p className="hint">Not reviewed · Sharing a review is always optional.</p>}
      {!owner&&<button className="alt" onClick={()=>edit(true)}>{review?'Edit review':'Write a review'}</button>}</>}</section>
    {!owner&&<section className="card stack"><h2>Leave a shared note</h2><NoteForm day={day}/></section>}
    <h2>All conversations</h2>{data.feedback_notes.map(note=><Thread key={note.id} note={note}/>)}{!data.feedback_notes.length&&<p className="hint">No shared notes yet.</p>}
  </div>
}
