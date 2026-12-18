import { useState, type FormEvent } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck } from 'lucide-react'
import { message, returnUrl, supabase } from '../lib/supabase'
import { Brand } from '../components/ui'
import '../styles/auth.css'

const titles={login:'Welcome back',register:'Create your account',forgot:'Reset password',reset:'New password'}
const copy={login:'Sign in to your personal space.',register:'Start your own space or join your partner.',forgot:'We’ll email you a secure reset link.',reset:'Choose a new password for your account.'}
const actions={login:'Sign in',register:'Create account',forgot:'Send reset link',reset:'Save password'}
export function Auth({recovered}:{recovered?:()=>void}) {
  const [mode,setMode]=useState<keyof typeof titles>(recovered?'reset':'login')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [visible,show]=useState(false)
  const [error,fail]=useState('')
  const [info,notify]=useState('')
  const [busy,setBusy]=useState(false)
  function go(next:typeof mode) {setMode(next);fail('');notify('');setPassword('');show(false)}
  async function submit(e:FormEvent) {
    e.preventDefault();fail('');notify('')
    if(!supabase) return fail('Connect Supabase first. See setup below.')
    if(!navigator.onLine) return fail('Offline. Reconnect to continue.')
    setBusy(true)
    try {
      const auth=supabase.auth
      const creds={email:email.trim(),password}
      const result=mode==='login'?await auth.signInWithPassword(creds):mode==='register'?
        await auth.signUp({...creds,options:{emailRedirectTo:returnUrl}}):mode==='forgot'?
        await auth.resetPasswordForEmail(creds.email,{redirectTo:returnUrl}):await auth.updateUser({password})
      if(result.error) throw result.error
      if(mode==='reset') recovered?.()
      if(mode==='forgot'||mode==='register') {go('login');notify('Check your inbox for a secure link to continue.')}
    } catch(err) {fail(message(err))} finally {setBusy(false)}
  }
  return <main className="entry">
    <section className="book">
      <div className="cover">
        <Brand/>
        <div className="motto">Grow as individuals.<br/><em>Bloom together.</em></div>
        <p className="script">A little better, every day.</p>
        {[0,1,2,3,4].map(i=><i key={i} style={{left:`${13+i*18}%`,animationDelay:`-${i*1.35}s`}}/>)}
      </div>
      <div className="paper">
        <div className="w-full max-w-[370px] mx-auto">
          {mode!=='reset'&&<div className="tabs mb-8">{(['login','register'] as const).map(m=><button key={m} disabled={busy} aria-pressed={mode===m} onClick={()=>go(m)}>{mode===m&&<motion.span layoutId="tab"/>}<b className="relative font-semibold">{m==='login'?'Sign in':'Sign up'}</b></button>)}</div>}
          <AnimatePresence mode="wait" initial={false}><motion.form key={mode} initial={{opacity:0,x:12}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-12}} transition={{duration:.18}} onSubmit={submit} className="stack">
            <div className="mb-2"><h1 className="text-[clamp(2rem,3vw,2.55rem)]">{titles[mode]}</h1><p className="text-soft mt-2">{copy[mode]}</p></div>
            {mode!=='reset'&&<label>Email address<span className="field"><Mail/><input type="email" required autoComplete="email" placeholder="you@example.com" value={email} onChange={e=>setEmail(e.target.value)}/></span></label>}
            {mode!=='forgot'&&<div><label htmlFor="password">Password</label><div className="field"><LockKeyhole/><input id="password" required minLength={mode==='login'?1:8} type={visible?'text':'password'} autoComplete={mode==='login'?'current-password':'new-password'} placeholder={mode==='login'?'Enter your password':'At least 8 characters'} value={password} onChange={e=>setPassword(e.target.value)}/><button type="button" className="icon" aria-label={visible?'Hide password':'Show password'} onClick={()=>show(!visible)}>{visible?<EyeOff size={19}/>:<Eye size={19}/>}</button></div>
              {mode==='login'&&<button disabled={busy} type="button" className="link text-sm flex ml-auto" onClick={()=>go('forgot')}>Forgot password?</button>}</div>}
            {error&&<p role="alert" className="notice">{error}</p>}{info&&<p role="status" className="notice">{info}</p>}
            <button className="btn min-h-13 text-base" disabled={busy}>{busy?'Please wait…':actions[mode]}<ArrowRight size={19}/></button>
            {mode==='forgot'&&<button type="button" className="link" onClick={()=>go('login')}>Back to sign in</button>}
          </motion.form></AnimatePresence>
          <p className="row justify-center text-soft text-sm mt-7"><ShieldCheck size={17}/>Private by design · Just for two</p>
          {!supabase&&<details className="hint text-center mt-2"><summary>Supabase setup required</summary>Copy .env.example to .env.local. Add your project URL and publishable key, run the SQL migration and restart Vite. See README for details.</details>}
        </div>
      </div>
    </section>
  </main>
}
