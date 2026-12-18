import { useEffect,useRef,useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell,X } from 'lucide-react'
import { motion } from 'motion/react'
import { useSpace } from '../contexts/Space'
import { onDay } from '../lib/model'

export function Reminders(){
  const {owner,data,today}=useSpace()
  const prefs=data.user_preferences[0]
  const [notice,setNotice]=useState('')
  const latest=[...data.feedback_responses,...(owner?[...data.feedback_notes,...data.behaviour_reviews]:[])]
    .filter(r=>r.user_id!==prefs?.user_id).map(r=>r.updated_at).sort().at(-1)
  const previous=useRef(latest)
  useEffect(()=>{
    if(!prefs?.reminders)setNotice('')
    else if(latest&&previous.current!==latest)setNotice('You have new feedback.')
    previous.current=latest
  },[latest,prefs?.reminders])
  useEffect(()=>{
    if(!prefs?.reminders||!owner)return
    const check=()=>{
      const key='reflection:'+prefs.id
      if(!document.hidden&&new Date().getHours()>=19&&localStorage.getItem(key)!==today&&!onDay(data.journal_entries,today)?.answers){
        localStorage.setItem(key,today);setNotice('Take a moment to reflect on your day.')
      }
    }
    check();const id=setInterval(check,60000);return ()=>clearInterval(id)
  },[prefs,owner,today,data.journal_entries])
  return notice&&<motion.aside initial={{y:16,opacity:0}} animate={{y:0,opacity:1}} className="row fixed z-40 right-4 left-4 sm:left-auto bottom-24 card p-3 shadow-lg" role="status">
    <Bell size={18} className="pulse text-berry"/><Link to={notice.includes('feedback')?'/feedback':'/journal'} onClick={()=>setNotice('')}>{notice}</Link><button className="icon" aria-label="Dismiss" onClick={()=>setNotice('')}><X/></button>
  </motion.aside>
}
