import { useState } from 'react'
import { Brand } from '../components/ui'
import { message,supabase } from '../lib/supabase'
import { useSpace } from '../contexts/Space'

function usePair() {
  const [busy,setBusy]=useState(false),[error,setError]=useState('')
  async function run(name:'join_space'|'issue_invite'|'create_space',success:(result:string)=>void,code?:string) {
    setBusy(true);setError('')
    try {
      if(!navigator.onLine)throw Error('Offline. Reconnect first.')
      const {data,error}=await supabase!.rpc(name,code?{code}:undefined)
      if(error)throw error
      success(data)
    }catch(err){setError(message(err))}finally{setBusy(false)}
  }
  return {busy,error,run}
}
export function Pair({refresh}:{refresh:()=>void}) {
  const [code,setCode]=useState('')
  const {busy,error,run}=usePair()
  return <main className="max-w-lg mx-auto p-5 mt-[7vh] stack"><Brand/>
    <h1>Make room for growth.</h1><p>Each account can belong to one space. Choose your permanent role carefully.</p>
    <section className="card stack"><h2>I’m working on myself</h2><p className="hint">Keep a private journal and share tasks, self-ratings and goals. Invite your partner after setup.</p><button disabled={busy} className="btn" onClick={()=>run('create_space',refresh)}>Create my space</button></section>
    <form className="card stack" onSubmit={e=>{e.preventDefault();void run('join_space',refresh,code.trim())}}><h2>I’m the invited partner</h2><p className="hint">View shared progress and leave feedback whenever you choose.</p><label>One-time invitation code<input required pattern="[A-Fa-f0-9]{32}" value={code} onChange={e=>setCode(e.target.value.trim())}/></label><button className="alt" disabled={busy}>Join with code</button></form>
    {error&&<p role="alert" className="notice">{error}</p>}<button className="link" onClick={()=>supabase!.auth.signOut({scope:'local'})}>Sign out</button>
  </main>
}
export function Invite() {
  const {paired,owner}=useSpace()
  const [code,setCode]=useState('')
  const [status,notify]=useState('')
  const {error,busy,run}=usePair()
  return <div className="card stack"><h1>Relationship</h1>
    {paired?<><h2>Paired · Just the two of you</h2><p>You share tasks, ratings, reviews, goals and conversations. Journal entries and personal goal notes remain private.</p></>:owner&&<>
      <p>Share the code directly with your partner only. It expires in 24 hours, works once and is replaced if you generate another.</p>
      {code&&<><code className="p-4 rounded-xl bg-mist select-all">{code}</code><button className="alt" onClick={async()=>{try{await navigator.clipboard.writeText(code);notify('Copied')}catch{notify('Select the code above to copy manually.')}}}>Copy code</button><p role="status">{status}</p></>}
      <button className="btn" disabled={busy} onClick={()=>run('issue_invite',value=>{setCode(value);notify('')})}>{code?'Replace code':'Generate invitation code'}</button>
      {error&&<p role="alert">{error}</p>}
    </>}
  </div>
}
