import {test} from 'node:test'
import assert from 'node:assert/strict'
import {localDay, offset, tables, tasksFor, percent, scoreText} from '../src/lib/model.ts'
import {categoryStats,groupByPeriod,summary,timeline} from '../src/lib/stats.ts'
import {monthly,journal,ratings} from '../src/services/export.ts'

const empty=()=>Object.fromEntries(tables.map(t=>[t,[]]))
test('local days and historical task snapshots',()=>{
  for(const zone of ['Asia/Kolkata','America/New_York','Pacific/Auckland']){
    process.env.TZ=zone
    assert.equal(localDay(new Date(2024,1,29,0,1)),'2024-02-29')
    assert.equal(offset('2024-02-29',1),'2024-03-01')
    assert.equal(offset('2024-03-10',1),'2024-03-11')
    assert.equal(offset('2024-11-03',-1),'2024-11-02')
  }
  const data=empty(),tasks=tasksFor(data,'2024-02-29')
  assert.equal(tasks.length,22);assert.equal(percent(tasks),0)
  tasks[1]={...tasks[1],text:'Custom',done:true,note:'Remember'}
  data.daily_tasks.push({entry_date:'2024-02-29',tasks})
  assert.equal(tasksFor(data,'2024-03-01')[1].text,'Custom')
  assert.equal(tasksFor(data,'2024-03-01')[1].note,'')
  assert.equal(percent(tasksFor(data,'2024-03-01')),0)
  assert.equal(tasksFor(data,'2024-02-29')[1].note,'Remember')
  assert.notEqual(tasksFor(data,'2024-02-28')[1].text,'Custom')
})
test('separate perspectives, calendar gaps, period filters and scoped exports',()=>{
  const data=empty(),end='2025-03-04'
  for(const n of [7,30,90])assert.equal(timeline(data,end,n).length,n)
  assert.equal(scoreText(summary(timeline(data,end,7)).review),'Not reviewed')
  data.self_ratings=[{entry_date:end,score:2},{entry_date:'2025-02-28',score:4}]
  data.behaviour_reviews=['2025-02-28','2025-03-01'].map((entry_date,i)=>({entry_date,items:Array.from({length:8},()=>({score:i+1,example:'sensitive'}))}))
  data.journal_entries=[{entry_date:end,answers:['sensitive']},{entry_date:'2025-02-28',draft:['draft']}]
  const days=timeline(data,end,0)
  assert.equal(days.length,5);assert.equal(days[2].review,null)
  assert.deepEqual(summary(days),{self:3,review:1.5,entries:1,tasks:null})
  assert.equal(groupByPeriod(days,true)[1].self,2)
  assert.equal(groupByPeriod(days)[1].review,null)
  assert.equal(categoryStats(days)[0].repeat,2)
  assert.equal(monthly(data,'2025-03').reviews.length,1)
  assert.equal(ratings(data).reviews.length,2)
  assert.ok(!JSON.stringify(monthly(data,'2025-03')).includes('sensitive'))
  assert.ok(!JSON.stringify(ratings(data)).includes('sensitive'))
  assert.equal(journal(data).entries[1].draft[0],'draft')
})
