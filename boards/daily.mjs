// Each sport rotates independently at 00:00 UTC. Build the opponent with the
// same controls and course geometry as a player, including mistakes and bails.
import {airtime, advance, centre, clip, create, tour} from './tour.mjs'
import {Tape, compare, snapshot} from './duel.mjs'

export const utcDay = (ms=Date.now()) => Math.floor(ms / 86400000)
export const dailyTarget = 5
export function dailyCourse(gear, day=utcDay()) {
  const courses=tour.filter(c=>c.gear===gear)
  const index=day%courses.length
  return {course:courses[index], fast:Math.floor(day/courses.length)%2===1}
}
function mountainLine(s,fast){
  const c=s.c, o=s.obs.find(o=>o.z>s.z+1)
  let x=centre(c,s.z+13)
  if(o&&o.z-s.z<43){
    if(o.type==='fir'||o.type==='rock'){
      const side=s.x>o.x?3:-3
      x=o.x+side
      if(Math.abs(x-centre(c,o.z))>=c.w-1)x=o.x-side
    }else if(o.type==='gate'&&s.passed%(fast?4:3)===1){
      // Cut inside a few turns. A clean slalom can beat either line.
      x=o.x+(o.x>centre(c,o.z)?-4:4)
    }else if(o.type!=='finish')x=o.x
  }
  return clip((x-s.x-.085*s.dx)*.65,-1,1)
}
function skateLine(s){
  const offset=({2:3.65,3:4})[s.c.map]||0
  const turn=Math.atan2(offset-s.x,Math.cos(s.heading)>0?10:-10)-s.heading
  return clip((Math.atan2(Math.sin(turn),Math.cos(turn))-s.angleSpeed*.075)*3,-1,1)
}
function controls(s,dir,fast){
  const c=s.c,k={dir}
  if(c.kind==='race')k.boost=s.boost>5&&s.t<(fast?12:3)
  if(c.kind!=='park')return k
  const ready=s.air&&!s.turn&&!s.tricks.length&&s.tick%9===0
  if(c.town){
    const flat=[1,8,9].includes(c.map)||c.map>=10
    if(s.rail&&flat&&!s.railStyle)k.trick=true
    if(ready&&airtime(s)>.52&&(fast||flat))k.trick=true
    if(s.air&&(!fast||flat))k.hold=true
    if(flat&&!s.rail&&!s.air&&s.tick%(fast?152:185)===0)k.jump=true
  }else if(s.air&&(s.id!==6||s.landed%3!==1)){
    if(!fast)k.hold=true
    else if(ready&&airtime(s)>.6)k.jump=true
  }
  return k
}
export function dailyRival(gear,day=utcDay()){
  const {course:c,fast}=dailyCourse(gear,day)
  const s=create(c.id), tape=new Tape(c.id)
  let dir=0
  while(!s.done&&s.tick<27000){
    if(s.tick%9===0)dir=c.town?skateLine(s):mountainLine(s,fast)
    advance(s,tape.sample(controls(s,dir,fast)))
    s.events.length=0
  }
  return {...snapshot(s),day,name:fast?'Nova':'Jett'}
}
export function dailyWin(profile,run,rival){
  const gear=tour[rival.id].gear
  if(!Number.isInteger(rival.day)||dailyCourse(gear,rival.day).course.id!==rival.id||
    profile.daily[gear]>=rival.day||compare(run,rival)<=0)return false
  profile.daily[gear]=rival.day
  profile.daily.wins++
  return true
}
