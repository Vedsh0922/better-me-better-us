import { categories, type Data, percent, prompts, reviewScore } from '../lib/model.ts'

export function ratings(data:Data,month='') {
  return {
    self:data.self_ratings.filter(r=>r.entry_date.startsWith(month)).map(r=>({date:r.entry_date,score:r.score})),
    reviews:data.behaviour_reviews.filter(r=>r.entry_date.startsWith(month)).map(r=>({date:r.entry_date,average:reviewScore(r),
      scores:Object.fromEntries(categories.map((c,i)=>[c,r.items[i].score]))})),
  }
}
export function monthly(data:Data,month:string) {
  return {month,...ratings(data,month),
    tasks:data.daily_tasks.filter(r=>r.entry_date.startsWith(month)).map(r=>({date:r.entry_date,completionPercent:percent(r.tasks)})),
    goalChanges:data.goal_updates.map(r=>({date:new Date(r.created_at),goal:data.improvement_goals.find(g=>g.id===r.goal_id)?.title,status:r.status}))
      .filter(r=>`${r.date.getFullYear()}-${String(r.date.getMonth()+1).padStart(2,'0')}`===month),
  }
}
export function journal(data:Data) {
  return {prompts,entries:data.journal_entries.map(r=>({date:r.entry_date,answers:r.answers,draft:r.draft}))}
}
export function download(name:string,content:unknown) {
  const url=URL.createObjectURL(new Blob([JSON.stringify(content,null,2)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download=`better-us-${name}.json`;a.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),30000)
}
