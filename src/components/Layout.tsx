import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { motion } from 'motion/react'
import { BookHeart, CalendarDays, ChartNoAxesCombined, CircleUser, Cloud, Home as House, ListChecks, Menu, MessageCircleHeart, Settings as Gear, Sprout, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Brand, Loading, Modal } from './ui'
import { useSpace } from '../contexts/Space'
import { Home } from '../pages/Home'
import { Tasks } from '../pages/Tasks'
import { Journal } from '../pages/Journal'
import { Feedback } from '../pages/Feedback'
import { Calendar } from '../pages/Calendar'
import { Goals } from '../pages/Goals'
import { Account, Settings } from '../pages/Settings'
import { Invite } from '../pages/Pair'
const Progress=lazy(()=>import('../pages/Progress').catch(()=>({default:()=>
  <div className="card stack" role="alert">Charts could not load. Check your connection and reload.
    <button className="btn" onClick={()=>window.location.reload()}>Reload</button>
  </div>
})))
function ProgressPage(){
  const {offline}=useSpace()
  return offline?<p className="card">Reconnect to view progress charts.</p>:<Progress/>
}

export function Layout({status,error}:{status:string;error:string}) {
  const {owner,refresh,day}=useSpace()
  const location=useLocation()
  const [open,show]=useState(false)
  useEffect(()=>{window.scrollTo(0,0);show(false)},[location])
  const routes: (readonly [string,LucideIcon,string,ComponentType])[]=[
    ['/',House,'Home',Home],
    owner?['/tasks',ListChecks,'Daily Tasks',Tasks]:['/calendar',CalendarDays,'Calendar',Calendar],
    owner?['/journal',BookHeart,'Journal',Journal]:['/feedback',MessageCircleHeart,'My Feedback',Feedback],
    owner?['/feedback',MessageCircleHeart,'Her Feedback',Feedback]:['/goals',Sprout,'Goals',Goals],
    ['/progress',ChartNoAxesCombined,'Progress',ProgressPage],
    ...(owner?[['/calendar',CalendarDays,'Calendar',Calendar] as const,['/goals',Sprout,'Goals',Goals] as const]:[['/tasks',ListChecks,'His Tasks',Tasks] as const]),
    ['/settings',Gear,'Settings',Settings],['/account',CircleUser,'Account',Account],['/invite',Users,'Relationship',Invite],
  ]
  const links=routes.map(([path,Icon,name])=><NavLink key={path} onClick={()=>show(false)} to={path} className={({isActive})=>'row rounded-xl px-4 min-h-12 '+(isActive?'text-berry bg-blush':'text-soft hover:bg-blush/60')}><Icon size={21}/>{name}</NavLink>)
  return <div className="min-h-dvh lg:pl-68">
    <aside className="hidden lg:flex flex-col fixed inset-y-0 left-0 w-68 px-5 py-9 bg-white border-r border-border overflow-auto"><Brand/><nav className="stack gap-1 mt-10">{links.slice(0,5)}<hr className="my-4"/>{links.slice(5)}</nav></aside>
    <header className="sticky top-0 z-20 bg-[#fff9f6f7] pt-[env(safe-area-inset-top)]"><div className="between max-w-5xl mx-auto p-3 sm:px-6">
      <button className="icon lg:hidden" aria-label="More pages" onClick={()=>show(true)}><Menu/></button>
      <div className="row hint" role="status"><Cloud size={18} className={status==='Saving'?'pulse':''}/>{status}</div>
      {owner?<NavLink to="/calendar" aria-label="Calendar" className="icon"><CalendarDays size={22}/></NavLink>:
        <NavLink to="/tasks" aria-label="His Tasks" className="icon"><ListChecks size={22}/></NavLink>}
    </div>{error&&<div className="notice between max-w-5xl mx-auto" role="alert">{error}<button className="link" onClick={refresh}>Refresh</button></div>}</header>
    <motion.main key={location.pathname+day} initial={{opacity:0,y:10}} animate={{opacity:1,y:0}} transition={{duration:.24}} className="mx-auto px-4 sm:px-6 pt-2 pb-32 max-w-5xl">
      <Suspense fallback={<Loading/>}><Routes>{routes.map(([path,,,Page])=><Route key={path} path={path} element={<Page/>}/>)}<Route path="*" element={<Navigate to="/" replace/>}/></Routes></Suspense>
    </motion.main>
    <nav className="dock fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 lg:hidden bg-white border-t border-border pt-2 pb-[calc(.5rem+env(safe-area-inset-bottom))]">{links.slice(0,5)}</nav>
    {open&&<Modal title="Your space" close={()=>show(false)}><nav className="stack gap-1">{links.slice(5)}</nav></Modal>}
  </div>
}
