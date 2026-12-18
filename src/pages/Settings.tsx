import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSpace } from '../contexts/Space'
import { supabase } from '../lib/supabase'
import { download, journal, monthly, ratings } from '../services/export'
import { Install } from '../components/Install'

export function Account() {
  const {owner,paired,email}=useSpace()
  const [error,fail]=useState('')
  return <section className="card stack"><h1>Account</h1><p>{email}</p><p>{owner?'Personal growth account':'Partner account'} · {paired?'Paired':'Not paired'}</p>
    <Link className="alt" to="/invite">Relationship & invitation</Link>
    <button className="btn" onClick={async()=>{const {error}=await supabase!.auth.signOut({scope:'local'});if(error)fail(error.message)}}>Sign out on this device</button>{error&&<p role="alert">{error}</p>}
  </section>
}
export function Settings() {
  const {owner,data,save,today,busy}=useSpace()
  const prefs=data.user_preferences[0]
  const [pendingReminders,setPendingReminders]=useState<boolean>()
  const [month,choose]=useState(today.slice(0,7))
  async function changeReminders(reminders:boolean) {
    setPendingReminders(reminders)
    await save('user_preferences',today,{reminders},prefs)
    setPendingReminders(undefined)
  }
  return <div className="stack"><h1>Settings</h1><Install/>
    <section className="card stack"><h2>Gentle reminders</h2><p className="hint">Optional in-app notifications while you’re here. {owner?'An evening reflection prompt and new feedback.':'New replies only. No rating reminders.'}</p>
      <label className="row"><input type="checkbox" disabled={busy} checked={pendingReminders??prefs?.reminders??false} onChange={e=>changeReminders(e.target.checked)}/>Show reminders</label>
    </section>
    <section className="card stack"><h2>Export my data</h2><p className="hint">JSON files contain sensitive information. Keep downloads somewhere private.</p>
      {owner&&<button className="alt" onClick={()=>download('journal',journal(data))}>Private journal · Entries & drafts</button>}
      <button className="alt" onClick={()=>download('ratings',ratings(data))}>Shared history · Self & category ratings</button>
      <hr/><label>Month<input type="month" required pattern="[0-9]{4}-(0[1-9]|1[0-2])" value={month} onChange={e=>choose(e.target.value)}/></label>
      <button disabled={!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)} className="alt" onClick={()=>download(month,monthly(data,month))}>Monthly progress · Ratings, task percentages & goal changes</button>
    </section>
  </div>
}
