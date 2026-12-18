import { useEffect, useState } from 'react'
import { installPrompt, promptInstall } from '../lib/install'

export function Install(){
  const [ready,setReady]=useState(!!installPrompt)
  const [installed,setInstalled]=useState(matchMedia('(display-mode: standalone)').matches)
  useEffect(()=>{
    const available=()=>setReady(true),done=()=>setInstalled(true)
    window.addEventListener('installready',available);window.addEventListener('appinstalled',done)
    return ()=>{window.removeEventListener('installready',available);window.removeEventListener('appinstalled',done)}
  },[])
  return <section className="card stack"><h2>{installed?'App installed':'On your home screen'}</h2>
    {!installed&&(ready?<button className="btn" onClick={async()=>{setReady(false);await promptInstall()}}>Install Better Us</button>:
      <p className="hint">On iPhone, open in Safari → Share → Add to Home Screen. On Android, use Chrome’s menu → Install app or Add to Home screen.</p>)}
  </section>
}
