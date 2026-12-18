import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import type { Session } from '@supabase/supabase-js'
import { type Data, localDay, parse } from '../lib/model'
import { message, supabase } from '../lib/supabase'
import { membership, history, put, type State } from '../services/cloud'
import { Space, type Save } from './Space'
import { Loading } from '../components/ui'
import { Layout } from '../components/Layout'
import { Pair } from '../pages/Pair'
import { Reminders } from '../components/Reminders'

export function Connected({session}:{session:Session}) {
  const [state,setState]=useState<State|null>()
  const [data,setData]=useState<Data>()
  const [failure,fail]=useState('')
  const [writeError,reject]=useState('')
  const [pending,setPending]=useState(0)
  const [offline,setOffline]=useState(!navigator.onLine)
  const [today,setToday]=useState(()=>localDay())
  const [params,setParams]=useSearchParams()
  const selected=params.get('date')??''
  const day=selected<=today&&/^\d{4}-\d\d-\d\d$/.test(selected)&&localDay(parse(selected))===selected?selected:today
  const revision=useRef('')
  const epoch=useRef(0)
  const writes=useRef(0)
  const needsRefresh=useRef(false)
  const refresh=useCallback(async()=>{
    if(!navigator.onLine)return
    if(writes.current){needsRefresh.current=true;return}
    needsRefresh.current=false
    const token=++epoch.current
    try {
      const current=await membership()
      if(current&&current.user_id!==session.user.id) return
      const snapshot=current&&current.revision!==revision.current?await history(current):null
      if(token!==epoch.current)return
      if(snapshot&&current){setData(snapshot);revision.current=current.revision}
      setState(current);fail('')
    }catch(err){if(token===epoch.current)fail(message(err))}
  },[session.user.id])
  useEffect(()=>{
    const check=()=>{
      setOffline(!navigator.onLine);setToday(localDay())
      if(!document.hidden)void refresh()
    }
    check()
    const timer=window.setInterval(check,30000)
    const events=['online','offline','focus','pageshow']
    events.forEach(event=>window.addEventListener(event,check))
    document.addEventListener('visibilitychange',check)
    return ()=>{
      clearInterval(timer);epoch.current++
      events.forEach(event=>window.removeEventListener(event,check))
      document.removeEventListener('visibilitychange',check)
    }
  },[refresh])
  const save:Save=async(table,date,fields,previous)=>{
    if(!state||!navigator.onLine){reject('Offline. Nothing queued. Reconnect and save again.');return null}
    writes.current++;setPending(writes.current);epoch.current++
    try {
      const row=await put(state,table,date,fields,previous)
      setData(old=>old&&({...old,[table]:[row,...old[table].filter(r=>r.id!==row.id)].sort((a,b)=>b.entry_date.localeCompare(a.entry_date)||b.created_at.localeCompare(a.created_at))}))
      reject('')
      if(table==='improvement_goals')needsRefresh.current=true
      return row
    }catch(err){reject(message(err));return null}finally{
      writes.current--;setPending(writes.current)
      if(!writes.current&&needsRefresh.current)void refresh()
    }
  }
  const retry=()=>{reject('');void refresh()}
  const error=writeError||failure
  if(!state&& (error||offline))return <main className="card stack mx-auto mt-20 max-w-md"><h1>{offline?'Offline':'Sync failed'}</h1><p>{error||'Reconnect to access your private space.'}</p><button className="btn" onClick={retry}>Retry</button><button className="link" onClick={()=>supabase!.auth.signOut({scope:'local'})}>Sign out</button></main>
  if(state===null)return <Pair refresh={refresh}/>
  if(!state||!data)return <Loading/>
  const status=offline?'Offline':pending?'Saving':error?'Sync failed':'Saved'
  return <Space.Provider value={{data,owner:state.role==='owner',paired:state.paired,email:session.user.email??'',today,day,changeDay:d=>setParams({date:d}),save,busy:pending>0,offline,refresh:retry}}>
    <Layout status={status} error={error}/><Reminders/>
  </Space.Provider>
}
