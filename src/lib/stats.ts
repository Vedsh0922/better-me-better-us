import { categories, type Data, mean, offset, parse, percent, reviewScore, type Row } from './model.ts'

export function timeline(data:Data, end:string, days:number) {
  const {daily_tasks:tasks,behaviour_reviews:reviews,self_ratings:ratings,journal_entries:journal,feedback_notes:notes}=data
  const dates=[tasks,reviews,ratings,journal,notes].flatMap(list=>list.map(x=>x.entry_date)).sort()
  const start=days?offset(end,1-days):dates[0]??end
  const byDay=<T extends Row>(rows:T[])=>new Map(rows.map(r=>[r.entry_date,r]))
  const t=byDay(tasks),r=byDay(reviews),s=byDay(ratings),j=byDay(journal),n=byDay(notes)
  const result=[]
  for(let date=start;date<=end;date=offset(date,1)) {
    const record=t.get(date)
    result.push({date,self:s.get(date)?.score??null,review:reviewScore(r.get(date)),tasks:record?percent(record.tasks):null,
      journal:!!j.get(date)?.answers,note:n.has(date),items:r.get(date)?.items})
  }
  return result
}
type Point=ReturnType<typeof timeline>[number]
const present=(v:number|null):v is number=>v!==null
export function summary(points:Point[]) {
  return {self:mean(points.map(p=>p.self).filter(present)),review:mean(points.map(p=>p.review).filter(present)),
    tasks:mean(points.map(p=>p.tasks).filter(present)),entries:points.filter(p=>p.journal).length}
}
export function groupByPeriod(points:Point[],monthly=false) {
  const groups=new Map<string,Point[]>()
  for(const p of points){
    const key=monthly?p.date.slice(0,7):offset(p.date,-((parse(p.date).getDay()+6)%7))
    if(!groups.has(key))groups.set(key,[])
    groups.get(key)!.push(p)
  }
  return Array.from(groups,([date,list])=>({date,...summary(list)}))
}
export function categoryStats(points:Point[]) {
  return categories.map((name,i)=>{
    const scores=points.flatMap(p=>p.items?[p.items[i].score]:[])
    return {name,label:String(i+1),avg:mean(scores),first:scores[0],latest:scores.at(-1),count:scores.length,repeat:scores.filter(n=>n<=2).length}
  })
}
