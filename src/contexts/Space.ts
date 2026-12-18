import { createContext, useContext } from 'react'
import type { Data, Row, Table, Tables, RecordOf } from '../lib/model'

export type Save = <K extends Exclude<Table,'goal_updates'>>(table:K, day:string, fields:Tables[K], previous?:Row)=>Promise<RecordOf<K>|null>
export type SpaceValue = {
  data:Data; owner:boolean; paired:boolean; email:string; today:string; day:string;
  changeDay:(day:string)=>void; save:Save; busy:boolean; offline:boolean; refresh:()=>void
}
export const Space=createContext<SpaceValue|null>(null)
export const useSpace=()=>useContext(Space)!
