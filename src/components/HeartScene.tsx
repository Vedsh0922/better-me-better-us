import { Component,lazy,Suspense,useEffect,useRef,useState,type ReactNode } from 'react'
import { useReducedMotion } from 'motion/react'
import { Heart } from 'lucide-react'

const FloatingHeart=lazy(()=>import('./FloatingHeart'))
const still=<Heart className="size-3/5 text-[#e8acbb] fill-[#f3bfca] rotate-12" strokeWidth={1}/>
class Fallback extends Component<{children:ReactNode}>{
  state={failed:false}
  static getDerivedStateFromError(){return {failed:true}}
  render(){return this.state.failed?still:this.props.children}
}
export function HeartScene(){
  const reduce=useReducedMotion()
  const ref=useRef<HTMLDivElement>(null)
  const [enabled,enable]=useState(false)
  const [visible,show]=useState(false)
  useEffect(()=>{
    const device=navigator as Navigator & {deviceMemory?:number;connection?:{saveData?:boolean}}
    if(reduce||device.connection?.saveData||(device.deviceMemory??4)<4||device.hardwareConcurrency<4||!window.IntersectionObserver)return
    const timer=setTimeout(()=>{
      const gl=document.createElement('canvas').getContext('webgl2',{failIfMajorPerformanceCaveat:true})
      if(gl){gl.getExtension('WEBGL_lose_context')?.loseContext();enable(true)}
    },900)
    const observer=new IntersectionObserver(([entry])=>show(entry.isIntersecting))
    observer.observe(ref.current!)
    return ()=>{clearTimeout(timer);observer.disconnect()}
  },[reduce])
  return <div ref={ref} aria-hidden className="absolute grid place-items-center top-10 right-1 size-[19vw] max-w-24 max-h-24 sm:max-w-40 sm:max-h-40 sm:top-auto sm:bottom-0 sm:right-5 opacity-80">
    {enabled&&!reduce?<Fallback><Suspense fallback={still}><FloatingHeart visible={visible}/></Suspense></Fallback>:still}
  </div>
}
