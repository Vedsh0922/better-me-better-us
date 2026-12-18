import { useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Float } from '@react-three/drei/core/Float'
import { Shape, type Mesh } from 'three'

const shape=new Shape()
shape.moveTo(0,-1.05)
shape.bezierCurveTo(-2.3,.3,-.85,1.75,0,.61)
shape.bezierCurveTo(.85,1.75,2.3,.3,0,-1.05)
const options={depth:.25,bevelThickness:.25,bevelSize:.15,bevelSegments:5,curveSegments:18}
function Heart({visible}:{visible:boolean}){
  const mesh=useRef<Mesh>(null)
  const invalidate=useThree(state=>state.invalidate)
  useEffect(()=>{
    if(!visible)return
    const timer=setInterval(()=>{if(!document.hidden)invalidate()},1000/24)
    return ()=>clearInterval(timer)
  },[visible,invalidate])
  useFrame(({pointer})=>{
    if(mesh.current){
      mesh.current.rotation.y+=(pointer.x*.6-.24-mesh.current.rotation.y)*.1
      mesh.current.rotation.x+=(-pointer.y*.45-mesh.current.rotation.x)*.1
    }
  })
  return <Float speed={2} rotationIntensity={1.2} floatIntensity={1.3}>
    <mesh ref={mesh} rotation-z={-.2}><extrudeGeometry args={[shape,options]}/><meshStandardMaterial color="#ee92aa" roughness={.36}/></mesh>
  </Float>
}
export default function FloatingHeart({visible}:{visible:boolean}){
  return <Canvas frameloop="demand" gl={{powerPreference:'low-power'}} dpr={1} camera={{position:[0,0,5],fov:45}}>
    <ambientLight intensity={1.6}/><directionalLight intensity={2.6} position={[-3,5,4]}/><Heart visible={visible}/>
  </Canvas>
}
