import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {PGlite} from '@electric-sql/pglite'

test('migrations, invitation lifecycle, visibility and author permissions',async()=>{
  const db=new PGlite()
  const q=(s,params=[])=>db.query(s,params)
  const one=async(s,p)=>Object.values((await q(s,p)).rows[0])[0]
  const user=async id=>{await db.exec(`reset role; set role authenticated; set app.uid='${id}'`)}
  const [a,b,c,d]=Array.from({length:4},()=>crypto.randomUUID())
  await db.exec(`create role anon; create role authenticated; create schema auth;
    create table auth.users(id uuid primary key);grant usage on schema auth to authenticated;
    create function auth.uid() returns uuid language sql stable as $$ select current_setting('app.uid')::uuid $$;
    insert into auth.users values ('${a}'),('${b}'),('${c}'),('${d}');`)
  for(const name of ['001_pair','002_records'])await db.exec(await readFile(`supabase/migrations/${name}.sql`,'utf8'))
  await db.exec('set role anon')
  await assert.rejects(q('select create_space()'),/permission denied/)
  await user(a)
  await q('select create_space()')
  const rid=await one('select relationship_id from space_state()')
  const invite=()=>one('select issue_invite()')
  const join=code=>q('select join_space($1)',[code])
  const expired=await invite()
  await db.exec("reset role; update invitations set expires_at=now()-interval '1 day'")
  await user(b);await assert.rejects(join(expired),/expired/)
  await user(a);const old=await invite(),code=await invite()
  await user(b);await assert.rejects(join(old),/invalid/);await join(code)
  await assert.rejects(invite());await assert.rejects(q('select * from invitations'))
  await user(c);await assert.rejects(join(code),/used/)
  await q('select create_space()')
  const other=await one('select relationship_id from space_state()')
  const insert=(table,fields,values,space=rid)=>q(`insert into ${table}(relationship_id,entry_date,${fields}) values($1,'2026-02-01',${values}) returning *`,[space])
  const answers="array_fill('words'::text,array[8])"
  const journal=()=>insert('journal_entries','answers',answers)
  const rating=()=>insert('self_ratings','score','4')
  const review=(n=4)=>insert('behaviour_reviews','items,answers',`'${JSON.stringify(Array(8).fill({score:n,feedback:'',example:''}))}',array_fill(''::text,array[5])`)
  await assert.rejects(rating(),/row-level/)
  const foreignId=(await insert('improvement_goals','title,description,status',"'Other','','Planned'",other)).rows[0].id
  await user(a);await assert.rejects(review(),/row-level/)
  await assert.rejects(insert('self_ratings','user_id,score',`'${b}',4`),/permission/)
  await rating();await journal();await assert.rejects(rating(),/unique/)
  const goal=(await insert('improvement_goals','title,description,status',"'Listen','','Planned'")).rows[0].id
  await insert('goal_notes','goal_id,body',`'${goal}','Private'`)
  assert.equal(await one("update goal_notes set body='Edited' returning body"),'Edited')
  await assert.rejects(q('update goal_notes set goal_id=$1',[foreignId]),/permission/)
  await assert.rejects(insert('goal_notes','goal_id,body',`'${foreignId}','Private'`),/foreign key/)
  await q("update improvement_goals set status='Completed'")
  await insert('daily_tasks','tasks',`'[{"group":"Trust","done":false,"text":"Listen","note":""}]'`)
  await assert.rejects(q('delete from daily_tasks'),/permission/)
  await assert.rejects(q("update daily_tasks set entry_date=current_date"),/permission/)
  const count=t=>one(`select count(*)::int from ${t}`)
  await user(b);const rev=await one('select revision from space_state()')
  for(const t of ['journal_entries','goal_notes'])assert.equal(await count(t),0)
  for(const t of ['improvement_goals','daily_tasks','self_ratings'])assert.equal(await count(t),1)
  assert.equal(await count('goal_updates'),2)
  await assert.rejects(journal(),/row-level/);await assert.rejects(rating(),/row-level/)
  assert.equal((await q('update self_ratings set score=2')).affectedRows,0)
  await assert.rejects(review(6),/check constraint/);await review()
  const note=(await insert('feedback_notes','kind,body',"'Appreciation','Thanks'")).rows[0].id
  await user(a);assert.equal(await count('behaviour_reviews'),1)
  assert.equal((await q('update behaviour_reviews set answers=answers')).affectedRows,0)
  await insert('feedback_responses','note_id,body,change_plan',`'${note}','Thank you','Listen first'`)
  await user(b);assert.notEqual(await one('select revision from space_state()'),rev)
  assert.equal(await count('feedback_responses'),1)
  await user(c);for(const t of ['journal_entries','self_ratings','behaviour_reviews','feedback_notes','feedback_responses','daily_tasks'])assert.equal(await count(t),0)
  await user(d);await assert.rejects(q(`insert into relationship_members(user_id,relationship_id,role) values('${d}','${other}','partner')`),/permission/)
  await db.close()
})
