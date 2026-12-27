import {readCircuit} from "./circuit.mjs"
import {tour,suits} from './tour.mjs'
export const key='1v1.boards.1'
export function readProfile(raw,reduced=false) {
  const save={circuit:readCircuit(),graphics:'auto',rider:0,records:{},goals:{},daily:{wins:0,snow:-1,skate:-1},course:0,lastCourse:{},suit:0,sound:true,ghost:true,music:true,reduced,zones:false,
    guided:true,landings:true,replays:true,blood:true,voices:true,buttons:true,swipes:true,bloopers:true}
  let src
  try {src=JSON.parse(raw)} catch {return save}
  if(!src||typeof src!=='object')return save
  save.circuit=readCircuit(src.circuit)
  if(['auto','detail','speed','classic'].includes(src.graphics))save.graphics=src.graphics
  for(const field of ['wins','snow','skate']){
    const n=src.daily?.[field]
    if(Number.isSafeInteger(n)&&n>=0)save.daily[field]=n
  }
  for(const flag of ['guided','landings','replays','sound','ghost','music','reduced','zones','blood','voices','buttons','swipes','bloopers'])if(typeof src[flag]==='boolean')save[flag]=src[flag]
  if(src.rider===1)save.rider=1
  if(Number.isInteger(src.suit)&&suits[src.suit])save.suit=src.suit
  if(Number.isInteger(src.course)&&tour[src.course])save.course=src.course
  for(const c of tour){
    if(src.lastCourse?.[c.gear]===c.id)save.lastCourse[c.gear]=c.id
    const mask=src.goals?.[c.id]
    if(Number.isInteger(mask)&&mask>=0&&mask<8)save.goals[c.id]=mask
    const r=src.records?.[c.id]
    if(!r||!Number.isFinite(r.time)||r.time<=0||!Number.isInteger(r.medal)||r.medal<0||r.medal>3||!Number.isFinite(r.mark))continue
    const best=save.records[c.id]={time:r.time,medal:r.medal,mark:r.mark}
    if(Array.isArray(r.trace)&&r.trace.length&&r.trace.length<=3100&&
       r.trace.every(row=>Array.isArray(row)&&row.length>=6&&row.length<=18&&row.every(Number.isFinite))){
      best.trace=r.trace
    }
  }
  return save
}
// When the browser is short on space, keep earned progress ahead of ghost data.
export function writeProfile(storage,save){
  try {storage.setItem(key,JSON.stringify(save));return 'saved'}
  catch {
    try {storage.setItem(key,JSON.stringify(save,(k,v)=>k==='trace'?undefined:v));return 'no ghosts'}
    catch {return 'session'}
  }
}
