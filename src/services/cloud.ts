import { tables, type Data, type Member, type Row, type Table, type Tables, type RecordOf } from '../lib/model'
import { supabase } from '../lib/supabase'

export type State=Member & {paired:boolean; revision:string}
export async function membership():Promise<State|null> {
  const {data,error}=await supabase!.rpc('space_state').maybeSingle<State>()
  if(error)throw error
  return data
}
async function rows(table:Table,space:State) {
  if(space.role==='partner'&&['journal_entries','goal_notes'].includes(table))return []
  const result:Row[]=[]
  for(;;){
    const {data,error}=await supabase!.from(table).select('*').eq('relationship_id',space.relationship_id)
      .order('entry_date',{ascending:false}).order('created_at',{ascending:false}).order('id').range(result.length,result.length+199)
    if(error)throw error
    result.push(...data)
    if(data.length<200)return result
  }
}
export async function history(state:State):Promise<Data> {
  return Object.fromEntries(await Promise.all(tables.map(async t=>[t,await rows(t,state)]))) as Data
}
export async function put<K extends Table>(space:State,table:K,date:string,fields:Tables[K],previous?:Row):Promise<RecordOf<K>> {
  const db=supabase!.from(table)
  const changes=table==='goal_notes'&&'body' in fields?{body:fields.body}:fields
  const request=previous?db.update(changes).eq('id',previous.id).eq('updated_at',previous.updated_at):
    db.insert({...fields,entry_date:date,relationship_id:space.relationship_id})
  const {error,data}=await request.select().maybeSingle<RecordOf<K>>()
  if(error&&error.code!=='23505')throw error
  if(!data)throw Error('Another save changed this record. Copy unsaved text and reload before editing.')
  return data
}
