import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {heightsID,heightsY,stamps,currentStamp,crossingGuide,pinRoute} from '../boards/heights.mjs'
import {advance,create,suits,endRide,clip,ghostAt} from '../boards/tour.mjs'
import {Tape,snapshot} from '../boards/duel.mjs'
import {beginSession,sessionOver,readCircuit,sign} from '../boards/circuit.mjs'
import {readProfile,writeProfile} from '../boards/profile.mjs'
import {requirement,bankGoals} from '../boards/career.mjs'
import {canEnter,races,rivalRun,postRace,readSailing,logPort} from '../boards/sailing.mjs'
import {sailingBoard,raceResult,raceBrief,portTracker,drillResult,drillList} from '../boards/manifest.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {athlete,recovery} from '../boards/athlete.mjs'
import {district} from '../boards/district.mjs'
import {features} from '../boards/terrain.mjs'
import {decodeSkin} from '../boards/skinner.mjs'
import {trafficData} from '../boards/harbour.mjs'
import {footTraffic} from '../boards/footpaths.mjs'

function pursuit(id,driver=skate){
  const s=create(heightsID,true),tape=new Tape(heightsID)
  beginSession(s,{kind:'sailing',id})
  while(!s.done&&s.tick<s.stopTick){
    advance(s,tape.sample(driver(s,races[id])))
    if(sessionOver(s))endRide(s)
    s.events.length=0
  }
  assert(s.done)
  assert.equal(s.trace.length,0)
  assert.throws(()=>snapshot(s))
  return s
}
// A separate player strategy with time to react to the ramp, a shorter
// rail-out, a sustained boost and cornering from just before the junction.
function skate(s,r){
  const task=currentStamp(s)?.task
  const k={boost:r.final?s.t<1.85:r.side&&s.t<1.6}
  if(r.side&&s.port.splits.length===3){
    const i=r.side,x=i*s.x
    const [tx,tz]=x>108?[116*i,Math.max(57,s.z+9)]:s.z<39&&x<3?[0,50]:[116*i,47]
    const angle=Math.atan2(tx-s.x,tz-s.z)-s.heading
    k.dir=clip(3.4*(Math.atan2(Math.sin(angle),Math.cos(angle))-.082*s.angleSpeed),-1,1)
    if(x>49&&x<73)k.boost=true
  }
  if(s.rail){
    const metres=s.railDist-s.railEntry
    k.dir=s.balance>.36&&s.rail.length-s.railDist>1?-.42:0
    k.trick=task==='switch'&&!s.railStyle&&metres>3.5&&s.rail.spot!==undefined
    k.jump=task==='exit'&&metres>=5
  }else if(s.air&&s.air>1.25){
    if(task==='grab'||task==='flip'||task==='styleGrab')k.hold=true
    if(!s.turn&&s.tick%5===0){
      if(!s.tricks.length&&task==='spin')k.jump=true
      else if(!s.tricks.length&&task==='flip')k.flip=true
      else if(!['grab','flip'].includes(task))k.trick=s.tricks.length<(task==='spin'||task==='double'?2:1)
    }
  }
  return k
}

const button=(name,t)=>'<button>'+t+'</button>'
test('pinned directions go around the terminal, roofs and warehouses from every named line and junction',()=>{
  const s=create(heightsID,true)
  const grid=[-143,-47,47,143].flatMap(z=>[-116,-66,0,66,116].map(x=>({x,z})))
  s.port.pin=3
  const roof=pinRoute(s)
  assert(roof.z<=-156&&Math.hypot(s.x-roof.x,s.z-roof.z)+roof.cost<170)
  for(const from of [...stamps,...grid])for(const to of stamps){
    s.x=from.x;s.z=from.z;s.port.pin=to.id
    let legs=0
    while(s.x!==to.x||s.z!==to.z){
      const q=pinRoute(s)||to
      assert(++legs<10,'pin must keep advancing')
      const n=Math.ceil(Math.hypot(q.x-s.x,q.z-s.z)*3)
      for(let i=1;i<=n;i++){
        const x=s.x+(q.x-s.x)*i/n,z=s.z+(q.z-s.z)*i/n
        for(const b of s.blocks)if(Math.abs(x-b.x)<b.hw+1.45&&Math.abs(z-b.z)<b.hl+1.45)
          assert.fail('blocked leg to '+to.name+' near '+x+', '+z)
      }
      s.x=q.x;s.z=q.z
    }
  }
})
test('all 12 single-line practices can be landed, retried and returned to a race without banking anything',()=>{
  const p=readProfile(null),initial=JSON.stringify(p),data=p.circuit.sailing
  const list=drillList(data,button)
  for(const o of stamps){
    assert(list.includes(o.name))
    const race=races.find(r=>r.order.includes(o.id))
    for(const attempt of [false,true]){
      const s=create(heightsID,true)
      beginSession(s,{kind:'drill',id:o.id,fromRace:race.id})
      while(!s.done&&s.tick<s.stopTick){
        advance(s,attempt?skate(s,{}):{})
        if(sessionOver(s))endRide(s)
        s.events.length=0
      }
      assert(s.done)
      assert.equal(s.port.mask,attempt?1<<o.id:0,o.name)
      const ui=drillResult(s,true,button)
      assert(ui.includes('Race '+race.rival+' again'))
      assert(ui.includes(attempt?'Line landed':'Try again'))
      assert.equal(postRace(data,s),undefined)
      assert.deepEqual(sign(p.circuit,s,1),[])
      assert.deepEqual(bankGoals(p,s),[])
      logPort(data,s)
    }
  }
  assert.equal(JSON.stringify(p),initial)
  const missed=pursuit(0,()=>({}))
  assert.match(raceResult(missed,data,postRace(data,missed),'',true,button),/Practise Shop drop/)
})
test('three qualifiers, three finals and both cross-town races can be won with controls and reloaded',()=>{
  let profile=readProfile(null)
  const kit=name=>requirement(profile,suits.findIndex(o=>o[0]===name)).open
  for(const r of races){
    const data=profile.circuit.sailing
    assert(canEnter(data,r.id))
    assert.match(raceBrief(data,r.id,true,button),new RegExp('Race '+r.rival))
    const pace=rivalRun(r.id)
    assert.equal(pace.splits.length,r.order.length)
    assert.equal(pace.tick,pace.splits.at(-1))
    assert(ghostAt(pace.trace,2))
    const s=pursuit(r.id)
    assert.equal(s.crashes,0,r.name)
    assert.equal(s.port.splits.length,r.order.length,r.name+' '+s.z+' '+s.x+' '+s.port.splits)
    assert(s.tick<pace.tick,r.id+' '+s.tick+' vs '+pace.tick)
    assert.equal(s.port.mask,r.order.reduce((a,i)=>a|1<<i,0))
    const result=postRace(data,s)
    assert(result.record&&result.won)
    assert(raceResult(s,data,result,'',true,button).includes('New best'))
    assert.equal(postRace(data,s),undefined)
    assert.deepEqual(data.wins[r.id],s.port.splits)
    assert.deepEqual(sign(profile.circuit,s,1),[])
    assert.deepEqual(bankGoals(profile,s),[])
    assert.deepEqual(profile.records,{})
    profile=readProfile(JSON.stringify(profile))
    assert.deepEqual(profile.circuit.sailing,data)
    assert.equal(kit('Pilot'),r.id>=1)
    assert.equal(kit('Afterdeck'),r.id>=3)
    assert.equal(kit('Skipper'),r.id>=5)
    assert.equal(kit('Signal'),r.id>=5)
    assert.equal(kit('Beacon'),r.id===7)
  }
  assert.equal(profile.circuit.sailing.mask,4095)
  assert.match(sailingBoard(profile.circuit.sailing,button),/12 \/ 12/)
})
test('no coasting, practising, crossing the wrong finish, replaying a result or bypassing qualifications',()=>{
  const data=readSailing()
  for(const r of races){
    const missed=pursuit(r.id,()=>({}))
    assert(!missed.port.splits.length)
    assert(!postRace(data,missed)?.won)
    assert(!data.wins[r.id])
    assert.equal(canEnter(data,r.id),r.id<3)
  }
  assert.equal(postRace(data,pursuit(3)),undefined)
  const s=pursuit(0);s.duel=true
  assert.equal(postRace(data,s),undefined)
  s.duel=false;s.tick=s.port.rival.tick;s.port.splits[1]=s.tick
  assert.equal(postRace(data,s).won,false)
  for(const [free,duel,done] of [[true,false,true],[false,true,true],[false,false,false],[false,false,true]]){
    const ride=create(heightsID,free)
    ride.duel=duel
    while(ride.tick<1400)advance(ride,skate(ride,{}))
    if(done)endRide(ride)
    logPort(data,ride)
    assert.equal(data.mask,done&&!free&&!duel?7:0)
  }
})
test('old circuit fields survive migration and quota fallback, invalid races do not grant kits',()=>{
  const legacy={v:1,mask:1023,days:4,found:true,spotDay:19873,skate:{best:261,marks:[72,80]},snow:{best:270,marks:[90]},best:{0:300},routes:{1:1500},pace:{1:[201,890,1500]}}
  const bad={v:1,mask:4096,wins:{0:[0,1],1:[7,4],2:[2,999999],3:[1,2,3,4],7:[22,33,44,55]}}
  for(let i=0;i<19;i++){
    const old={course:i,lastCourse:{snow:5,skate:18},sound:false,rider:1,graphics:'detail',suit:i,zones:true,daily:{wins:8,snow:100,skate:105},goals:{18:7},records:{18:{time:150,medal:2,mark:33333,trace:[[1,2,3,4,5,6]]}}}
    const up=readProfile(JSON.stringify({...old,circuit:{...legacy,sailing:bad}}))
    for(const k in old)assert.deepEqual(up[k],old[k],k)
    assert.deepEqual(up.circuit,readCircuit(legacy))
    assert.deepEqual(up.circuit.sailing,readSailing())
    for(const k in legacy)assert.deepEqual(legacy[k],up.circuit[k])
    up.circuit.sailing.wins[0]=[300,645]
    let raw
    assert.equal(writeProfile({setItem(k,v){if(v.includes('"trace"'))throw Error();raw=v}},up),'no ghosts')
    assert.deepEqual(readProfile(raw).circuit,up.circuit)
  }
})

import {chaseLift} from '../boards/terrain.mjs'
import {groundY} from '../boards/lines.mjs'
import {altitude} from '../boards/tour.mjs'
test('every race keeps the camera above the ground at both phone distances',()=>{
  let checks=0
  for(const race of races){
    let directions=0
    const s=pursuit(race.id,(r,job)=>{
      if(crossingGuide(r))directions++
      const [title,tip]=portTracker(r,true)
      assert(title&&tip)
      const b=groundY(r.c,r.x,r.z)
      const sn=Math.sin(r.heading),cs=Math.cos(r.heading)
      for(const d of [3.91,5.15]){
        const alt=altitude(r)
        const lift=chaseLift(r,sn,cs,d,b,alt)
        const eye=b+1.77+alt*.877+lift
        assert(Number.isFinite(eye))
        assert(eye>heightsY(r.x-sn*d,r.z-cs*d)+.15,race.name+' at '+r.z)
        checks++
      }
      return skate(r,job)
    })
    assert.equal(s.port.splits.length,race.order.length)
    assert.equal(directions>0,!!race.side)
  }
  assert(checks>22000)
  assert.equal(heightsY(-116,-98),14.5)
  assert.equal(heightsY(-116,-29),4.25)
})
test('a rail exit must be landed and either side ledge in the terminal can sign the switch',()=>{
  for(const sign of [-1,1]){
    const s=create(heightsID,true)
    s.x=6.7*sign;s.z=-103
    while(s.z< -80)advance(s,{trick:!!s.rail&&!s.railStyle})
    assert(s.port.mask&2)
    assert(s.lines.mask&2)
  }
  const s=pursuit(1,(s,r)=>{
    if(s.air&&s.exitTrick)return {}
    return skate(s,r)
  })
  assert.equal(s.port.mask,8)
  assert(s.port.missed)
  assert.equal(s.port.splits.length,1)
  const fast=pursuit(1)
  assert.equal(fast.port.mask,24)
})
test('walking schedules, recovery, terrain, both rigs and ghosts fit the fixed render buffers',()=>{
  const read=p=>Uint8Array.from(readFileSync(new URL('../boards/'+p,import.meta.url))).buffer
  const api=new WebAssembly.Instance(new WebAssembly.Module(read('raster.wasm'))).exports
  const m=new Mesh(api),s=create(heightsID)
  assert(api.texture_ptr(24)>0)
  assert.equal(api.texture_ptr(25),0)
  const all=()=>true
  m.streetCrew={people:['man','hoodie'].map((n,i)=>decodeSkin(read('crew/'+n+'-walk.bin'),14+i)),traffic:trafficData(read('crew/traffic.bin'))}
  for(const [i,n] of ['man','hoodie'].entries()){
    m.rider=decodeSkin(read('crew/'+n+'.bin'),14+i)
    for(const [x,z] of [[0,-155],[0,-90],[0,-49],[0,0],[0,47],[-116,-106],[-116,-76],[-116,-29],[116,47],[116,94]]){
      s.x=x;s.z=z;s.t=17;s.fall=i?.24:0
      for(const limit of [4,8]){
        const crowd=footTraffic(s,s.t,all,limit)
        assert(crowd.length<=limit)
        assert.deepEqual(crowd,footTraffic(s,s.t,all,limit))
      }
      const before=JSON.stringify(s)
      m.reset()
      athlete(m,s,24,true)
      athlete(m,s,7,true,false)
      features(m,s,all,17)
      district(m,s,all,17,x,z-4)
      assert.equal(m.level,0)
      assert(m.n<=api.available()&&m.count<=api.capacity(),x+' '+z+' '+m.n+' / '+m.count)
      assert(m.i.subarray(0,m.count).every(k=>k<m.n))
      assert(m.v.subarray(0,m.n*10).every(Number.isFinite))
      assert.equal(JSON.stringify(s),before)
    }
  }
  assert.equal(recovery(0).skate,0)
  assert.equal(recovery(0).body,0)
  assert.equal(recovery(1.02).skate,0)
  assert(recovery(.1).skate===0&&recovery(.1).knees>0)
})
