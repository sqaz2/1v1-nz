import test from 'node:test'
import assert from 'node:assert/strict'
import {airtime, advance, centre, clip, create, tour} from '../boards/tour.mjs'
import {bankGoals, completed, goalCount} from '../boards/career.mjs'
import {Tape} from '../boards/duel.mjs'

// Complete rides from the starting line with player inputs alone. Keeping these
// routes executable guards against making a goal impossible while editing a park.
function ride(c, driver) {
  const s=create(c.id), tape=new Tape(c.id)
  for(let tick=0;tick<27000&&!s.done;tick++)advance(s,tape.sample(driver(s)))
  assert(s.done,c.name)
  return s
}
function mountain(s){
  const c=s.c, o=s.obs.find(o=>o.z>s.z+1)
  let x=centre(c,s.z+13)
  if(o&&o.z-s.z<43){
    if(o.type==='fir'||o.type==='rock'){
      x=o.x+(s.x>o.x?3:-3)
      if(Math.abs(x-centre(c,o.z))>=c.w-1)x=o.x+(s.x>o.x?-3:3)
    }else if(o.type!=='finish')x=o.x
  }
  let k={dir:clip((x-s.x-.085*s.dx)*.65,-1,1),boost:c.kind==='race'&&s.boost>5}
  if(s.rail){
    if(!s.railStyle)k.trick=true
    if(s.railDist>6&&!s.skills.exits)k.jump=true
  }else if(s.air&&c.kind==='park'){
    k.hold=true
    if(!s.turn){
      if(s.id===2&&s.unique.size<3&&airtime(s)>.74){
        k.dir=[0,-1,1][s.unique.size]
        k.trick=true
      }else if(!s.tricks.length&&airtime(s)>.74)k.flip=true
      else if(airtime(s)>.57)k.jump=true
    }
  }
  return k
}
function aim(s,x,z){
  const desired=Math.atan2(x-s.x,z-s.z),a=desired-s.heading
  return clip((Math.atan2(Math.sin(a),Math.cos(a))-s.angleSpeed*.075)*3,-1,1)
}
function follow(points){
  let index=0
  return s=>{
    const [x,z]=points[index%points.length]
    if(Math.hypot(x-s.x,z-s.z)<3.35)index++
    return {dir:aim(s,x,z)}
  }
}
function street(s) {
  const k={}
  if(s.c.map===1&&s.t<1.2)return {manual:true}
  const line=({1:0,2:3.65,3:4,7:0,8:3.8,9:0,10:0,11:3,12:0,13:0,14:0})[s.c.map]
  k.dir=aim(s,line,s.z+Math.sign(Math.cos(s.heading))*10)
  if(s.rail){
    if(!s.railStyle)k.trick=true
    if(s.railDist-s.railEntry>4&&s.skills.transfers&&s.skills.exits<2)k.jump=true
  }else if(s.air){
    k.hold=true
    if(!s.turn&&airtime(s)>.48){
      if(s.c.map===9&&!s.skills.mix&&airtime(s)>.74&&!s.tricks.length)k.flip=true
      else if(s.c.map===9&&!s.skills.mix&&s.tricks.includes('flip')&&airtime(s)>.57)k.jump=true
      else{k.trick=true;k.dir=[0,-1,1][s.unique.size%3]}
    }
  }else if(s.c.map===9&&s.tick%125===0)k.jump=true
  return k
}
test('every goal has an input-only route from spawn',()=>{
  const save={records:{},goals:{}}
  for(const c of tour){
    const drivers=[c.town?street:mountain]
    if(c.map>=10)drivers.push(s=>{
      if(s.rail)return {jump:s.railDist-(s.railEntry||0)>4}
      if(s.air)return {hold:true,trick:!s.turn&&airtime(s)>.5}
      return {jump:s.tick%130===0}
    })
    if(c.map===10)drivers.push(s=>({manual:s.z>-47&&s.z<-36&&!s.rail,jump:!!s.rail&&s.railDist>10}))
    if(c.map===11){
      drivers.push(s=>({brake:!s.air&&s.z>71}))
      drivers.push(s=>({dir:aim(s,3,s.z+Math.sign(Math.cos(s.heading))*10),jump:!!s.rail&&s.railDist-s.railEntry>4,hold:!!s.air,trick:!!s.air&&!s.turn&&airtime(s)>.5}))
    }
    if(c.map===1)drivers.push(follow([[-26,-76],[0,-75],[0,0],[0,76],[26,76],[0,76],[0,0],[52,0],[52,-38],[52,0],[-52,0],[-52,38]]))
    if(c.map===7){
      drivers.push(follow([[-30,-70],[-53,-69],[-53,-5],[-53,68],[30,70],[53,70],[53,5],[53,-60],[0,-60],[0,-5]]))
      // Bridge the first kicker and the centre rail with a manual. The
      // waterfront boundary no longer supplies a free second launch.
      drivers.push(s=>({...street(s),manual:!s.air&&!s.rail&&s.z> -57&&s.z< -48}))
    }
    for(const driver of drivers)bankGoals(save,ride(c,driver))
  }
  const missing=tour.flatMap(c=>completed(save,c).filter(g=>!g.done).map(g=>c.name+' / '+g.label))
  assert.deepEqual(missing,[])
  assert.equal(goalCount(save),60)
})
