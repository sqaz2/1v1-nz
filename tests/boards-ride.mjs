import {endRide,tour,create,advance,step,clip,centre,airtime,clock,ghostAt} from '../boards/tour.mjs'
import {compare,snapshot} from '../boards/duel.mjs'
import {dailyRival} from '../boards/daily.mjs'
import assert from 'node:assert/strict'
assert.equal(clock(59.998),'1:00.00')
// Show that a full player run can outscore both versions of each daily
// opponent, while simply letting the board coast loses both matchups.
const daily=new Map()
for(const [gear,n] of [['snow',9],['skate',10]]){
  for(let day=0;day<2*n;day++){
    const rival=dailyRival(gear,day)
    if(!daily.has(rival.id))daily.set(rival.id,[])
    daily.get(rival.id).push(rival)
  }
}
function verifyTarget(s,active){
  assert.equal(daily.get(s.id).length,2)
  for(const rival of daily.get(s.id)){
    assert.equal(compare(snapshot(s),rival),active?1:-1,s.c.name+' vs '+rival.name)
  }
}
function run(i,mode){
  let s=create(i),dir=0,events={},score=0
  for(let l=0;l<180/step&&!s.done;l++){
    let c=s.c,p=s.obs.filter(o=>o.z>s.z+1),o=p[0], k={}
    if(mode!=='idle'){
      // Update the stick only every 100 ms. Aim for each feature within view.
      if(l%9===0){
        let dist=o?.z-s.z,x=centre(c,s.z+13)
        if(o&&dist<43){
          if(['fir','rock'].includes(o.type)){
            x=o.x+(s.x>o.x?3:-3)
            if(Math.abs(x-centre(c,o.z))>=c.w-1)x=o.x+(s.x>o.x?-3:3)
          }else if(o.type!=='finish')x=o.x
        }
        dir=clip((x-s.x-.085*s.dx)*.65,-1,1)
        if(mode==='keys')dir=Math.abs(dir)>.35?Math.sign(dir):0
      }
      k.dir=dir
      if(c.kind==='race')k.boost=s.boost>5
      if(c.kind==='park'&&s.air){
        k.hold=true
        if(!s.turn&&l%9===0){
          if(airtime(s)>.74&&s.tricks.length===0)k.flip=true
          else if(airtime(s)>.57)k.jump=true
        }
      }
    }
    advance(s,k)
    for(let e of s.events)events[e.kind]=(events[e.kind]||0)+1
    s.events.length=0
    for(let v of [s.x,s.z,s.air,s.v,s.score,s.t,s.dx,s.spin,s.flip])assert(Number.isFinite(v))
    assert(s.score>=score&&s.air>=0&&s.boost>=0&&s.boost<=100)
    score=s.score
  }
  assert(s.done);assert.equal(events.end,1);assert.equal(s.z,s.c.len)
  let t=s.t;advance(s,{jump:true});assert.equal(s.t,t)
  if(s.c.count)assert.equal(s.passed,s.c.count)
  assert(ghostAt(s.trace,1).z>5)
  if(mode!=='pad')verifyTarget(s,mode==='keys')
  return {course:s.c.name,mode,t:clock(s.t),mark:s.mark,medal:s.medal,crashes:s.crashes,rails:events.rail||0,pads:events.power||0}
}
let stats=[]
for(let i=0;i<tour.length;i++){
 if(tour[i].town)continue
 for(let mode of ['idle','pad','keys'])stats.push(run(i,mode))
}
console.table(stats)
for(let row of stats)assert(row.mode==='idle'?row.medal===0:row.medal===3,JSON.stringify(row))
assert.equal(stats[8].rails,3)
let s=create(2);advance(s,{jump:true})
while(airtime(s)>.35)advance(s)
advance(s,{flip:true})
while(s.air)advance(s)
assert.equal(s.crashes,1)
assert.equal(s.score,0)

for(let i=9;i<tour.length;i++)for(let ai of [false,true]){
 let s=create(i),last=0,dir=0
 while(!s.done){
  let k={}
  if(ai){
    if(s.tick%8===0){
      let x=-3*Math.sign(s.z),heading=s.heading
      let forward=Math.cos(heading)>0?1:-1
      let angle=Math.atan2(x-s.x,forward*10)
      let error=Math.atan2(Math.sin(angle-heading),Math.cos(angle-heading))
      dir=Math.abs(error)>.11?Math.sign(error):0
    }
    k.dir=dir
    if(s.rail)k.trick=!s.railStyle
    else if(s.air){
      if(!s.turn&&airtime(s)>.51&&s.tick%7===1){
        if(s.tricks.length>0||s.landed%2){k.trick=true;k.dir=[0,-1,1][s.unique.size%3]}
        else if(airtime(s)>.79)k.flip=true
        else k.jump=true
      }
      k.hold=true
    }else{
      if(s.t-last>1.83&&s.t>2.3&&!s.obs.some(o=>o.type==='ramp'&&Math.abs(o.x-s.x)<5&&Math.abs(o.z-s.z)<10)){k.jump=true;last=s.t}
    }
  }
  advance(s,k)
 }
 verifyTarget(s,ai)
 assert.equal(s.medal,ai?3:0)
 assert.equal(s.t,s.c.limit)
 assert.equal(s.events.filter(e=>e.kind==='end').length,1)
 assert.equal(s.events.filter(e=>e.label==='All three styles').length,ai?1:0)
 assert(ghostAt(s.trace,3.25))
 console.log(s.c.name,ai?'active':'idle',s.score,s.medal)
}
// Simulate every style on a real jump and make sure the replay stores the action.
const {moves,railStyles}=await import('../boards/sports.mjs')
for(let i of [2,9,12,14]){
  for(let dir of [0,-1,1]){
    let s=create(i),name=moves[s.c.gear][[0,-1,1].indexOf(dir)][0]
    advance(s,{jump:true})
    advance(s,{trick:true,dir})
    while(s.air)advance(s)
    assert(s.unique.has(name),name);assert(s.score>0)
    assert.equal(ghostAt(s.trace,.2).move,name)
  }
  for(let dir of [0,1]){
    let s=create(i),o=s.obs.find(o=>o.type==='rail'&&(o.a||0)===0)
    s.x=o.x;s.z=o.z-(s.c.town?o.length/2:0)-.035
    advance(s);assert(s.rail)
    advance(s,{trick:true,dir})
    while(s.rail&&s.t<7)advance(s)
    assert(s.events.find(e=>e.kind==='trick'&&e.label===railStyles[s.c.gear][dir]))
  }
}
for(let i=9;i<tour.length;i++){
  let s=create(i,true)
  for(let j=0;j<=s.c.limit/step+12;j++)advance(s)
  assert.equal(s.done,false);assert.equal(s.trace.length,0)
  for(let o of s.obs.filter(o=>o.type==='star'&&!o.cleared)){
    s.rail=null;s.x=o.x;s.z=o.z;advance(s)
  }
  assert.equal(s.stars,5)
  assert.equal(s.events.filter(e=>e.label==='All five stars!').length,1)
  endRide(s)
  assert(s.done);assert.equal(s.medal,0)
}
let turn=create(9,true)
advance(turn,{reverse:true})
for(let i=0;i<40;i++)advance(turn)
assert(Math.abs(turn.heading-Math.PI)<.001)
let link=create(11)
link.x=4;link.z=link.c.length*.5*.379-14
for(let j=0;j<330;j++)advance(link)
assert(link.events.find(e=>e.label.includes('Transfer')))
let manual=create(9)
for(let j=0;j<65;j++)advance(manual,{manual:true})
advance(manual)
assert(manual.score>0&&manual.events.some(e=>e.label==='Manual'))
for(let j=0;j<65;j++)advance(manual,{manual:true,dir:1})
assert.equal(manual.crashes,1)
console.log('All 19 events, 6 air styles, 4 rail styles, manual, transfer, collection and free ride passed.')
