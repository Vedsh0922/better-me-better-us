import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import type { Session } from '@supabase/supabase-js'
import './styles/base.css'
import './styles/mobile.css'
import { supabase } from './lib/supabase'
import { Auth } from './pages/Auth'
import { Connected } from './contexts/Connected'
import { Loading } from './components/ui'
import { register } from './lib/install'

function App(){
  const [session,setSession]=useState<Session|null>()
  const [recovery,setRecovery]=useState(location.hash.includes('type=recovery'))
  const [opening,setOpening]=useState(true)
  useEffect(()=>{
    const timer=window.setTimeout(()=>setOpening(false),450)
    const subscription=supabase?.auth.onAuthStateChange((event,next)=>{
      if(event==='PASSWORD_RECOVERY')setRecovery(true)
      if(event==='SIGNED_OUT')setRecovery(false)
      setSession(next)
    })
    if(!supabase)setSession(null)
    return ()=>{clearTimeout(timer);subscription?.data.subscription.unsubscribe()}
  },[])
  if(opening||session===undefined)return <Loading/>
  if(!session)return <Auth/>
  if(recovery)return <Auth recovered={()=>setRecovery(false)}/>
  return <HashRouter><Connected key={session.user.id} session={session}/></HashRouter>
}
register()
createRoot(document.getElementById('root')!).render(<MotionConfig reducedMotion="user"><App/></MotionConfig>)
