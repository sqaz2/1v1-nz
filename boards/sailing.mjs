// Last Sailing. Each challenger rides from the same mark on the normal physics
// clock. Save only complete victories and per-course splits, never a live race.
import {heightsID,currentStamp,stamps} from './heights.mjs'
import {advance,create,clip} from './tour.mjs'
import {Tape} from './duel.mjs'

export const lanes=[
  {name:'Ticket hall',rival:'Kit',x:0,z:-155,order:[0,1,2,9],tip:'Ride the centre stripe. Both side ledges also count for Kingfisher.'},
  {name:'Roof rush',rival:'Bea',x:-116,z:-124,order:[3,4,5,10],tip:'Ride down the west roof. Pop out of the stone ledge before the descent.'},
  {name:'Dry dock',rival:'Mo',x:116,z:-152,order:[6,7,8,11],tip:'Follow the sunken channel. Stay straight for both big ramps.'}
]
export const races=[false,true].flatMap(final=>lanes.map((lane,i)=>({
  ...lane,id:i+(final?3:0),final,limit:final?40:20,order:lane.order.slice(0,final?4:2)
})))
// Two cross-town pursuits close the series. Both use the centre hall,
// then turn at the viaduct and ride out to opposite sides of the harbour.
for(const side of [-1,1]){
  const west=side<0
  races.push({...lanes[0],id:west?6:7,name:west?'Westbound':'Eastbound',side,
    rival:west?'Indy':'Vale',limit:54,order:[0,1,2,west?10:11],
    tip:'After Clock out, ride past the bridge. Turn '+(west?'left for the promenade, then right onto the long rail.':'right for the docks, then left to the hidden ramp.')})
}
const valid=(n,max)=>Number.isInteger(n)&&n>0&&n<=max
export const countBits=n=>n.toString(2).split('1').length-1
export const wonCount=(data,final=false)=>races.filter(r=>!r.side&&r.final===final&&data.wins[r.id]).length
export const canEnter=(data,id)=>!!races[id]&&(races[id].side?wonCount(data,true)>0:id<3||wonCount(data)>=2&&!!data.wins[id-3])
export function readSailing(raw){
  const data={v:1,mask:0,wins:{}}
  if(raw?.v!==1)return data
  if(valid(raw.mask,4095))data.mask=raw.mask
  for(const r of races){
    const list=raw.wins?.[r.id]
    if(!canEnter(data,r.id)||!Array.isArray(list)||list.length!==r.order.length||
       !list.every((n,i)=>valid(n,90*r.limit)&&n>(list[i-1]||0)))continue
    data.wins[r.id]=list.slice()
  }
  return data
}
export function sailingLock(data,kit){
  const q=wonCount(data),f=wonCount(data,true)
  if(kit==='Pilot')return {open:q>=2,label:'Win two Last Sailing qualifiers · '+Math.min(q,2)+' / 2.'}
  if(kit==='Afterdeck')return {open:f>0,label:'Win a Last Sailing final in Ferry Heights.'}
  if(kit==='Skipper')return {open:f===3,label:'Win the final on all three routes · '+f+' / 3.'}
  if(kit==='Beacon')return {open:!!(data.wins[6]&&data.wins[7]),label:'Win both cross-town races after your first Last Sailing final.'}
  if(kit==='Signal')return {open:data.mask===4095,label:'Land all 12 Ferry Heights lines in score runs or victories · '+countBits(data.mask)+' / 12.'}
}
function startRace(s,r){
  s.x=r.x;s.z=r.z;s.heading=0;s.free=true
  s.port.order=r.order
  s.port.side=r.side
  s.stopTick=90*r.limit
}
// Rivals use the same quantized commands, launch conditions, landing checks
// and drift as the player. The qualifying pace leaves room for a first ride.
function paceInput(s,r){
  const k={},o=currentStamp(s),task=o?.task
  if(s.t<(r.final?1.24:.8))k.boost=true
  if(!r.final&&!r.side&&s.t>.82&&s.t<1.72)k.brake=true
  if(r.side&&s.port.splits.length===3){
    const sign=r.side,u=s.x*sign
    const [x,z]=u>112?[116*sign,s.z+12]:u>105?[116*sign,53]:s.z<40&&u<4?[0,48]:[116*sign,47]
    const a=Math.atan2(x-s.x,z-s.z)-s.heading
    k.dir=clip((Math.atan2(Math.sin(a),Math.cos(a))-s.angleSpeed*.075)*3,-1,1)
  }
  if(s.rail){
    const distance=s.railDist-s.railEntry
    if(task==='exit')k.jump=distance>7
    if(task==='switch'&&s.rail.spot!==undefined)k.trick=!s.railStyle&&distance>2
    k.dir=Math.abs(s.balance)>.32&&s.rail.length-s.railDist>1.5?-s.balance*.7:0
  }else if(s.air){
    k.hold=['flip','grab','styleGrab'].includes(task)
    if(!s.turn){
      if(task==='flip'&&!s.tricks.length)k.flip=true
      else if(task==='spin'&&!s.tricks.length)k.jump=true
      else if(!['grab','flip'].includes(task)&&s.tricks.length<(task==='double'||task==='spin'?2:1))k.trick=true
    }
  }
  return k
}
const challengers=new Map()
export function rivalRun(id){
  if(challengers.has(id))return challengers.get(id)
  const r=races[id],s=create(heightsID,true),tape=new Tape(heightsID)
  startRace(s,r)
  s.recordPace=true
  if(!r.side)s.x+=id%2?1.14:-1.14
  while(s.port.splits.length<r.order.length&&s.tick<s.stopTick){
    advance(s,tape.sample(paceInput(s,r)))
    s.events.length=0
  }
  if(s.crashes||s.port.splits.length!==r.order.length)throw Error('Missing rival finish on '+r.name)
  const pace={name:r.rival,tick:s.tick,splits:s.port.splits,trace:s.trace}
  challengers.set(id,pace)
  return pace
}
export function enterRace(s,id){
  const r=races[id]
  startRace(s,r)
  s.port.rival=rivalRun(id)
}
// Drop immediately before the obstacle. Stay clear of the previous ramp and
// start far enough back to allow a balance correction on the longer rails.
export function enterDrill(s,id){
  const o=stamps[id]
  const approach=o.length?o.length/2+15:18
  startRace(s,{x:o.x,z:o.z-approach,order:[id],limit:15})
}
export function raceOver(s){
  const p=s.port
  if(p.splits.length===p.order.length)return true
  const next=currentStamp(s)
  // Stop after a missed landing, not at takeoff. The next attempt is one tap.
  if(!s.air&&!s.rail&&s.z>next.z+(next.length?next.length/2+3:9))p.missed=true
  if(s.crashes)p.missed=true
  return !!p.missed||s.tick>=s.stopTick
}
export function postRace(data,s){
  const p=s.port,id=s.session?.id,r=races[id]
  if(!s.done||!s.free||s.id!==heightsID||s.session?.kind!=='sailing'||s.duel||s.posted||!canEnter(data,id))return
  s.posted=true
  const list=p.splits,complete=list.length===r.order.length&&list.at(-1)===s.tick
  const won=complete&&!s.crashes&&s.tick<p.rival.tick&&s.tick<=s.stopTick
  const previous=data.wins[id]
  const record=won&&(!previous||previous.at(-1)>s.tick)
  if(record)data.wins[id]=list.slice()
  if(won)data.mask|=p.mask
  return {won,complete,record,previous}
}
export function logPort(data,s){
  if(s.done&&s.id===heightsID&&!s.free&&!s.duel&&!s.session)data.mask|=s.port.mask
}
