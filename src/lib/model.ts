export const categories = ['Communication','Patience','Understanding','Emotional maturity','Attention and availability','Initiative and effort','Honesty and transparency','Consistency between promises and actions']
export const scale = ['Needs significant improvement','Needs improvement','Okay, but inconsistent','Good','Excellent']
export const questions = ['What did he do today that made you happy?', 'Was there anything that hurt you?', 'Did you feel heard and understood?', 'What is one thing he could improve?', 'Is there anything you want him to know?']
export const prompts = [
  'How did I behave today?', 'Did I listen to her properly?', 'Did I make her feel valued?',
  'Did I become defensive or angry?', 'Did I fulfil my commitments?', 'What mistake did I make today?',
  'What did I learn?', 'What will I do differently tomorrow?',
]
export const defaults = {
  Communication: ['I listened without interrupting.', 'I communicated calmly.', 'I did not raise my voice.', 'I expressed my feelings without blaming her.', 'I avoided becoming defensive.'],
  Understanding: ['I tried to understand her feelings.', 'I respected her perspective.', 'I acknowledged when she was hurt.', 'I did not dismiss her concerns.'],
  Efforts: ['I took initiative.', 'I gave her meaningful attention.', 'I checked in with her.', 'I made time for quality conversations.', 'I followed through on commitments.'],
  Trust: ['I was honest and transparent.', 'My actions matched my words.', 'I respected boundaries.', 'I communicated important things clearly.'],
  'Personal growth': ['I controlled my reactions.', 'I reflected on my behaviour.', 'I accepted responsibility for mistakes.', 'I identified one thing to improve tomorrow.'],
}
export const suggestions = ['Stop raising my voice during disagreements', 'Listen before responding', 'Become more consistent', 'Take more initiative', 'Communicate clearly', 'Respect boundaries', 'Keep promises', 'Make quality time a priority']
export const philosophy = 'Improvement is my responsibility. Her feedback helps me understand how my actions affect her. My job is to listen, reflect and make meaningful changes.'
export type Member = {user_id:string; relationship_id:string; role:'owner'|'partner'}
export type Task = {group:string; text:string; done:boolean; note:string}
export type Item = {score:number; feedback:string; example:string}
export type Row = {id:string; user_id:string; relationship_id:string; entry_date:string; created_at:string; updated_at:string}
export type Tables = {
  daily_tasks: {tasks:Task[]}
  self_ratings: {score:number}
  behaviour_reviews: {items:Item[]; answers:string[]}
  journal_entries: {answers:string[]|null; draft:string[]|null}
  improvement_goals: {title:string; description:string; target:string|null; status:string}
  goal_updates: {goal_id:string; status:string}
  goal_notes: {goal_id:string; body:string}
  feedback_notes: {kind:string; body:string}
  feedback_responses: {note_id:string; body:string; change_plan:string}
  user_preferences: {reminders:boolean}
}
export type Table = keyof Tables
export type RecordOf<K extends Table> = Row & Tables[K]
export type Data = {[K in Table]:RecordOf<K>[]}
export const tables = ['daily_tasks','self_ratings','behaviour_reviews','journal_entries','improvement_goals','goal_updates','goal_notes','feedback_notes','feedback_responses','user_preferences'] as const
export function localDay(d = new Date()) {
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
export const parse = (day:string) => new Date(day+'T12:00:00')
export function offset(day:string, delta:number) {
  const d = parse(day)
  d.setDate(d.getDate()+delta)
  return localDay(d)
}
export function pretty(day:string, options:Intl.DateTimeFormatOptions = {day:'numeric',month:'short',year:'numeric'}) {
  return parse(day).toLocaleDateString(undefined,options)
}
export const onDay = <T extends Row>(rows:T[], day:string) => rows.find(r=>r.entry_date===day)
export const mean = (values:number[]) => values.length ? values.reduce((a,b)=>a+b,0)/values.length : null
export const scoreText = (score?:number|null, empty='Not reviewed') => score == null ? empty : `${+score.toFixed(2)} / 5`
export const reviewScore = (review?:Tables['behaviour_reviews']) => mean(review?.items.map(i=>i.score) ?? [])
export function tasksFor(data:Data, day:string) {
  const latest = data.daily_tasks.find(row=>row.entry_date<=day)
  if (latest?.entry_date===day) return latest.tasks
  const template = latest?.tasks ?? Object.entries(defaults).flatMap(([group,list])=>list.map(text=>({group,text})))
  return template.map(({group,text})=>({group,text,note:'',done:false}))
}
export const percent = (tasks:Task[]) => tasks.length ? Math.round(100*tasks.filter(t=>t.done).length/tasks.length) : null
