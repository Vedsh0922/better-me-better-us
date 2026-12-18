import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useReducedMotion } from 'motion/react'
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { parse, scoreText } from '../lib/model'
import { timeline, groupByPeriod, categoryStats, summary } from '../lib/stats'
import { useSpace } from '../contexts/Space'

const rose='#ad4868',violet='#7662aa'
const pct=(n:number|null)=>n===null?'No tasks':`${+n.toFixed(1)}%`
function Periods({rows}:{rows:ReturnType<typeof groupByPeriod>}) {
  return <div className="overflow-auto max-h-64"><table className="text-left w-full text-sm"><thead><tr><th>From</th><th>Self</th><th>Review</th><th>Tasks</th></tr></thead>
    <tbody>{rows.slice().reverse().map(p=><tr className="border-t border-border" key={p.date}><td className="py-3 pr-2">{p.date}</td><td>{scoreText(p.self,'—')}</td><td>{scoreText(p.review)}</td><td>{pct(p.tasks)}</td></tr>)}</tbody></table></div>
}
export default function Progress() {
  const {data,owner,today}=useSpace()
  const [range,setRange]=useState(7)
  const points=timeline(data,today,range)
  const stats=summary(points),weeks=groupByPeriod(points),categories=categoryStats(points)
  const repeat=categories.filter(c=>c.repeat>=2)
  const animate=!useReducedMotion()&&points.length<400
  const activity=points.some(p=>p.tasks!==null||p.review||p.self||p.journal||p.note)
  const lines=[{key:'self',name:owner?'Self-rating':'His self-rating',color:rose},{key:'review',name:owner?'Her review':'My review',color:violet}]
  const common=<><CartesianGrid vertical={false} stroke="#f3e3e8"/><YAxis width={28} domain={[0,5]} ticks={[1,2,3,4,5]}/><Tooltip/><Legend/></>
  return <div className="stack"><div className="between"><h1>Progress</h1><label>Period<select value={range} onChange={e=>setRange(+e.target.value)}>{[7,30,90,0].map(n=><option key={n} value={n}>{n?`Last ${n} days`:'All time'}</option>)}</select></label></div>
    <p className="hint">Two perspectives, not a measure of relationship health. Reviews average eight categories. Only recorded days count toward averages; gaps aren’t zeros.</p>
    {!activity?<p className="card">No activity in this period · Not reviewed</p>:<>
      <section className="card grid grid-cols-2 md:grid-cols-4 gap-5">{[[lines[0].name,scoreText(stats.self,'Not rated')],[lines[1].name,scoreText(stats.review)],['Daily completion',pct(stats.tasks)],...(owner?[['Journal entries',stats.entries]]:[])].map(([k,v])=><div key={k}><p className="hint mb-2">{k}</p><h2>{v}</h2></div>)}</section>
      <section className="card stack"><h2>Rating history</h2>
        {stats.self||stats.review?<ResponsiveContainer width="100%" height={240}><LineChart data={points}>{common}<XAxis dataKey="date" tickFormatter={d=>d.slice(5)} minTickGap={20}/>{lines.map(l=><Line key={l.key} name={l.name} dataKey={l.key} stroke={l.color} strokeWidth={2.5} isAnimationActive={animate} dot={{r:3}}/>)}</LineChart></ResponsiveContainer>:<p>Not reviewed</p>}
        <details><summary>Daily values</summary><Periods rows={points.map(p=>({...p,entries:Number(p.journal)}))}/></details>
      </section>
      <section className="card stack"><h2>Weekly progress</h2><p className="hint">Weeks start Monday. First and last periods may be partial.</p>
        <ResponsiveContainer width="100%" height={220}><BarChart data={weeks}>{common}<XAxis dataKey="date" minTickGap={20}/>{lines.map(l=><Bar key={l.key} dataKey={l.key} name={l.name} fill={l.color} maxBarSize={38} radius={[6,6,0,0]} isAnimationActive={animate}/>)}</BarChart></ResponsiveContainer>
        <h3>Weekly averages</h3><Periods rows={weeks}/><h3>Monthly averages</h3><Periods rows={groupByPeriod(points,true)}/>
      </section>
      <section className="card stack"><h2>Review categories</h2>{!stats.review?'Not reviewed':<>
        <ResponsiveContainer width="100%" height={210}><BarChart data={categories}><XAxis dataKey="label"/><YAxis width={25} domain={[0,5]}/><Tooltip/><Bar dataKey="avg" name="Mean" fill={violet} radius={[6,6,0,0]} isAnimationActive={animate}/></BarChart></ResponsiveContainer>
        <p className="hint">Average · First → latest when two or more reviews exist</p>
        {categories.map(c=><div className="between text-sm" key={c.name}><span>{c.label}. {c.name}</span><b>{scoreText(c.avg)} {c.count>1&&` · ${c.first} → ${c.latest}`}</b></div>)}
        <h3>Areas to revisit</h3><p className="hint">Rated 1 or 2 at least twice: {repeat.map(c=>`${c.name} (${c.repeat})`).join(', ')||'None in this period'}</p>
      </>}</section>
      <section className="card stack"><h2>Activity calendar</h2><p className="hint">Darker days have more kinds of activity, not higher ratings. Monday first.</p>
        <div className="grid grid-cols-7 gap-1 max-h-80 overflow-auto">{points.map((p,i)=>{
          const count=[p.self,p.review,p.journal,p.note,p.tasks!==null].filter(Boolean).length
          return <Link aria-label={`${p.date}, ${count} activities`} to={'/calendar?date='+p.date} key={p.date} className="grid place-items-center rounded-lg min-h-11 text-xs" style={{gridColumnStart:i?undefined:1+(parse(p.date).getDay()+6)%7,background:['#f8f5f5','#f8e2e8','#f8d2dc','#efb4ca','#e79bb2','#dc8fa9'][count]}}>{p.date.slice(5)}</Link>
        })}</div></section>
    </>}
  </div>
}
