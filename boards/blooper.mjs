// The reel is a cutaway. No random numbers, extra ticks or toggles enter
// a scored run, a rival's clock or a replay. Give Brace its full window.
import {canBrace} from './spills.mjs'
import {groundY} from './lines.mjs'
const {sin,cos,PI}=Math
const smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)}
export const duration=60
export class RareFall{
  try(f,enabled,random=Math.random){
    if(!f?.hit||canBrace(f)||f===this.seen)return false
    this.seen=f
    if(!enabled||this.used||f.braced||f.speed<14||random()>=.04)return false
    return this.used=true
  }
}
// Play a real missed rotation at Ross Plaza. The visitor's selected park,
// paint, medals and tape are never used by the preview.
export function demoInput(tick){
  return {boost:tick<89,jump:tick===89,flip:tick===123}
}
const beats=[
  [0,'The Nutcracker'],[6.5,'Left nut out for the season'],[15,'Family tree −1 branch'],
  [23,'Paternity pending'],[31,'Crowd favourite'],[39,'Laugh track disabled'],
  [47,'New record for highest pitch'],[54,'Walk it off'],[57,'Maybe crawl it off']
]
export function headline(t){return beats.findLast(([at])=>t>=at)?.[1]||beats[0][1]}
export function rollPose(t,side,less=false){
  const weight=smooth(t/.29)*smooth((duration-t)/.58)
  const turn=smooth((t-.64)/1.23)*smooth((59.32-t)/1.16)
  const rocking=turn*smooth((t-1.42)/.87)*smooth((58.2-t)/1.4)
  // A hard flop, both hands to the lap, a roll onto the back, then bouts
  // of rocking with uneven pauses and a failed sit-up on the last line.
  const phase=(t-1.9)*(less?1.15:2.86)+.56*sin(t*1.26)+.21*sin(t*3.9)
  const attempt=smooth((t-53.75)/1.4)*smooth((56.8-t)/.63)
  const effort=(.75+.25*sin(t*1.05)+.15*cos(t*.69))*(1-.9*attempt)
  const rock=rocking*effort*sin(phase)*(less?.32:1.34)
  const guard=smooth((t-.87)/.82)*smooth((59.25-t)/.93)
  const curl=guard*(.71+.11*cos(phase*2)+.094*sin(t*3.47)+attempt*.61)
  return {weight,guard,curl,theta:side*(PI*turn+rock),shift:side*rock*.21,
    kick:guard*(.6+.4*effort)*sin(phase*1.65),attempt}
}
export function reelFrame(s,t,less){
  const f=s.dynamics.spill,b=f.deck
  const roll=rollPose(t,f.side,less)
  const zoom=less?0:smooth(t/1.46)*smooth((duration-t)/1.48)
  const settle=smooth(t/.43)*smooth((duration-t)/.39)
  const deck={...b,y:b.y+(groundY(s.c,b.x,b.z)-b.y)*settle,pitch:b.pitch*(1-settle),tilt:b.tilt*(1-settle)}
  const spill={...f,deck,reel:roll,lastBang:-1}
  return {...s,cutaway:{zoom},v:0,dynamics:{...s.dynamics,spill}}
}
