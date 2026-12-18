import { Link } from 'react-router-dom'
import { ArrowUpRight, BookHeart, CalendarDays, CircleCheck, MessageCircleHeart, Sprout } from 'lucide-react'
import { motion } from 'motion/react'
import { useSpace } from '../contexts/Space'
import { mean, offset, onDay, percent, philosophy, pretty, reviewScore, scoreText, tasksFor } from '../lib/model'
import { Ring } from '../components/ui'
import { HeartScene } from '../components/HeartScene'
import { PartnerActions } from './Feedback'

export function Home() {
  const {owner,data,today,paired}=useSpace()
  const tasks=tasksFor(data,today)
  const journal=data.journal_entries[0]
  const note=data.feedback_notes[0]
  const review=data.behaviour_reviews[0]
  const open=data.feedback_notes.filter(n=>!data.feedback_responses.some(r=>r.note_id===n.id&&r.user_id!==n.user_id))
  const goals=data.improvement_goals.filter(g=>g.status!=='Completed')
  const week=Array.from({length:7},(_,i)=>offset(today,i-6))
  const weekly=week.map(d=>onDay(data.daily_tasks,d)).flatMap(r=>r?[percent(r.tasks)!]:[])
  return <motion.div className="stack" initial="hidden" animate="show" variants={{show:{transition:{staggerChildren:.05}}}}>
    <section className="card relative bg-linear-to-br from-blush via-[#ffece1] to-mist border-white overflow-hidden">
      <HeartScene/>
      <div className="relative pointer-events-none"><Link to="/calendar" className="eyebrow row pointer-events-auto w-fit mb-5"><CalendarDays size={16}/>{pretty(today,{weekday:'long',day:'numeric',month:'long'})}</Link>
      <h1 className="max-sm:max-w-56">Better Me, Better Us ❤️</h1>
      {owner?<><p className="mt-2 text-berry font-medium">Small actions. Consistent efforts. A better version of me.</p>
      <p className="mt-5 max-w-lg sm:w-2/3 text-soft">Every day is another opportunity to listen better, understand more and show love through actions.</p></>:
      <p className="mt-3 sm:w-2/3 text-berry">How did today feel? A few words are enough. Ratings are optional.</p>}</div>
    </section>
    {!owner&&<PartnerActions day={today}/>}
    {!paired&&<Link to="/invite" className="alt">Invite your partner <ArrowUpRight size={16}/></Link>}
    <div className="grid md:grid-cols-2 gap-4">
      {[
        <Link to="/tasks" className="row gap-5"><Ring value={percent(tasks)!}/><div><h2>{owner?'Daily tasks':'His daily tasks'}</h2><p className="hint mt-2">{tasks.filter(t=>t.done).length} of {tasks.length} today</p></div></Link>,
        <div className="grid grid-cols-2 gap-2">
          <Link to="/tasks"><p className="hint">{owner?'My':'His'} self-rating</p><h3 className="my-2">{scoreText(onDay(data.self_ratings,today)?.score,'Not rated')}</h3><span className="hint">Today</span></Link>
          <Link to={'/feedback?date='+(review?.entry_date??today)}><p className="hint">{owner?'Her latest':'My latest'} review</p><h3 className="my-2">{scoreText(reviewScore(review))}</h3><span className="hint">{review&&pretty(review.entry_date)}</span></Link>
        </div>,
        <div><Link to="/progress" className="between mb-4"><h2>Seven days</h2><ArrowUpRight size={18}/></Link><div className="flex justify-between">{week.map(d=>{
          const row=onDay(data.daily_tasks,d)
          return <Link key={d} to={'/calendar?date='+d} className="text-center hint"><span className="block mb-2">{pretty(d,{weekday:'narrow'})}</span>{row?<span className="text-berry text-xs">{percent(row.tasks)}%</span>:'–'}</Link>
        })}</div><p className="hint mt-4">{weekly.length?`${mean(weekly)!.toFixed(1)}% average on recorded days`:'No task records yet'}</p></div>,
        <div><Link className="between mb-4" to="/goals"><h2 className="row"><Sprout className="text-berry"/>Current goals</h2><ArrowUpRight size={18}/></Link>{goals.slice(0,3).map(g=><p key={g.id} className="row my-2"><CircleCheck size={15}/>{g.title}</p>)}{!goals.length&&<p className="hint">No active goals yet.</p>}</div>,
        ...(owner?[<Link to={'/journal?date='+(journal?.entry_date??today)} className="block"><h2 className="row mb-3"><BookHeart className="text-berry"/>Recent journal</h2><p className="script text-soft line-clamp-2">{(journal?.draft??journal?.answers)?.find(v=>v.trim())??'A quiet space for your thoughts…'}</p></Link>]:[]),
        <Link to="/feedback" className="block"><h2 className="row mb-3"><MessageCircleHeart className="text-berry"/>Recent feedback</h2><p className="line-clamp-2 hint">{note?.body??review?.answers.find(Boolean)??'No written notes yet.'}</p>{owner&&open.length>0&&<span className="pill inline-block mt-3">{open.length} without a response</span>}</Link>
      ].map((content,i)=><motion.section className="card" key={i} variants={{hidden:{opacity:0,y:9},show:{opacity:1,y:0}}}>{content}</motion.section>)}
    </div>
    <p className="font-serif italic text-center p-5 text-soft">{owner?philosophy:'Share only what feels right. His growth is his responsibility.'}</p>
  </motion.div>
}
