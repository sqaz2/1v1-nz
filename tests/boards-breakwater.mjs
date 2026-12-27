import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,create,clip,endRide,suits,airtime,centre} from '../boards/tour.mjs'
import {districtID,spots,traffic,has,howMany} from '../boards/breakwater.mjs'
import {paceText} from '../boards/office.mjs'
import {cups,routes,beginSession,sessionOver,postRoute,postHeat,sign,readCircuit,contracts,completedContract,trophy} from '../boards/circuit.mjs'
import {readProfile,writeProfile} from '../boards/profile.mjs'
import {requirement,bankGoals} from '../boards/career.mjs'
import {Tape,snapshot} from '../boards/duel.mjs'
import {decodeSkin} from '../boards/skinner.mjs'
import {trafficData} from '../boards/harbour.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {features} from '../boards/terrain.mjs'
import {district} from '../boards/district.mjs'
import {athlete} from '../boards/athlete.mjs'

function play(session,driver=()=>({})){
  const id=session.kind==='cup'?cups[session.gear].heats[session.round].id:districtID
  const s=create(id,true),tape=new Tape(id)
  beginSession(s,session)
  while(!s.done&&s.tick<27000){
    advance(s,tape.sample(driver(s)))
    if(sessionOver(s))endRide(s)
  }
  assert.ok(s.done)
  assert.equal(s.free,true)
  assert.equal(s.trace.length,0)
  assert.deepEqual(bankGoals({},s),[])
  assert.throws(()=>snapshot(s))
  return s
}
function drive(s,i){
 const k={}
 if(s.rail){
   const d=s.railDist-s.railEntry
   if(i===1||i===4&&s.rail.second)k.trick=!s.railStyle&&d>1
   if(i===5&&d>5)k.jump=true
   if(i===7)k.dir=-s.balance*.8
 }else if(s.air){
   if(i===8){k.flip=!s.turn&&!s.tricks.length;k.hold=true}
   else if(!s.turn){
     const spin=i===2||i===9
     if(spin&&!s.tricks.length)k.jump=true
     else if(s.tricks.length<(i===6||spin?2:1))k.trick=true
   }
 }else if(i===3&&s.z>=-127&&s.z< -108)k.manual=true
 return k
}
test('every spot requires input, can be ridden and persists across save / load',()=>{
  let save=readProfile(null)
  for(const {id,name} of spots){
    const job={kind:'spot',id}
    const missed=play(job)
    assert.deepEqual(sign(save.circuit,missed,id),[],name)
    const s=play(job,s=>drive(s,id))
    assert(!s.crashes&&has(s.lines.mask,id),name)
    assert.deepEqual(sign(save.circuit,s,id).map(o=>o.id),[id])
    assert.deepEqual(sign(save.circuit,s,id),[])
    assert.equal(save.circuit.best[id],s.tick)
    save=readProfile(JSON.stringify(save))
  }
  assert.equal(save.circuit.days,9)
  assert.equal(howMany(save.circuit.mask),10)
  assert.equal(save.circuit.found,true)
  assert(contracts.every(c=>completedContract(save.circuit,c)))
  assert.deepEqual(save.records,{})
  for(const name of ['Foam','Sunset','Kingfisher','Daybreak']){
    assert(requirement(save,suits.findIndex(a=>a[0]===name)).open)
  }
})
test('three uninterrupted routes including the east turn and dry dock use input alone',()=>{
  let data=readCircuit()
  for(let id=0;id<routes.length;id++){
    const job={kind:'route',id}
    assert(!postRoute(data,play(job)))
    let waypoint=0
    const s=play(job,s=>{
      const k=drive(s,s.target)
      if(s.target===9){
        const points=[[66,45],[116,46],[116,79],[116,136]]
        const [x,z]=points[waypoint]
        const a=Math.atan2(x-s.x,z-s.z)-s.heading
        k.dir=clip((Math.atan2(Math.sin(a),Math.cos(a))-s.angleSpeed*.075)*3,-1,1)
        if(Math.hypot(x-s.x,z-s.z)<4&&waypoint<3)waypoint++
      }
      return k
    })
    assert.equal(s.crashes,0)
    assert.equal(s.splits.length,routes[id].ids.length)
    assert.ok(s.splits.every((n,j)=>j===0||n>s.splits[j-1]))
    assert(postRoute(data,s))
    data=readCircuit(data)
    assert.equal(data.routes[id],s.tick)
    assert.deepEqual(data.pace[id],s.splits)
    s.pace=data.pace[id]
    const last=s.splits.length-1
    assert.match(paceText(s,last),/Even/)
    const original=s.tick
    s.splits[last]=s.tick=original+90
    assert.match(paceText(s,last),/1.00 s behind/)
    assert(postRoute(data,s))
    assert.equal(data.pace[id][last],original)
    s.splits[last]=s.tick=original-1
    assert.match(paceText(s,last),/0.01 s ahead/)
    assert(postRoute(data,s))
    assert.equal(readCircuit(data).pace[id][last],original-1)
    assert.equal(s.pace[last],original)
    const broken=readCircuit({...data,pace:{[id]:[22,12,original-1]}})
    assert.equal(broken.pace[id],undefined)
    assert.equal(broken.routes[id],original-1)
  }
  assert(data.found)
  assert.equal(data.mask,0)
  assert(requirement({circuit:data},suits.findIndex(a=>a[0]==='Courier')).open)
})
test('one failed landing, a free ride or a duel cannot sign a sponsor contract',()=>{
  const data=readCircuit()
  const missed=play({kind:'spot',id:0},s=>({trick:!!s.air&&!s.turn&&!s.tricks.length,flip:!!s.air&&s.tricks.length===1&&airtime(s)<.4}))
  assert(missed.crashes)
  assert.deepEqual(sign(data,missed,4),[])
  for(const [free,duel] of [[true,false],[false,true],[false,false]]){
    const s=create(districtID,free);s.duel=duel
    while(s.t<5)advance(s,drive(s,0))
    assert(has(s.lines.mask,0))
    assert.deepEqual(sign(data,s,0),[])
    if(free)endRide(s)
    else while(!s.done)advance(s)
    assert.equal(sign(data,s,0).length,free||duel?0:1)
  }
})
test('sessions start with the old profile intact and ignore corrupt or unknown extensions',()=>{
  const goalBits={},records={}
  for(let i=0;i<districtID;i++){
    goalBits[i]=i%8
    records[i]={time:41.25,mark:i+1,medal:i%4,trace:[[1,2,3,4,5,6]]}
  }
  for(let i=0;i<districtID;i++){
    const old={records,goals:goalBits,course:i,suit:i%13,rider:i%2,zones:true,graphics:'speed',lastCourse:{snow:4,skate:17},daily:{wins:7,snow:100,skate:99}}
    const up=readProfile(JSON.stringify(old))
    for(const k of Object.keys(old))assert.deepEqual(up[k],old[k],k)
    assert.deepEqual(up.circuit,readCircuit())
    assert.equal(readProfile(JSON.stringify(up)).course,i)
  }
  for(const v of [1,2]){
    const data=readCircuit({v,mask:-1,skate:{best:990,marks:[-1]},days:-2,spotDay:0,routes:{1:-1}})
    assert.deepEqual(data,readCircuit())
  }
  const profile=readProfile(null)
  profile.circuit.mask=127
  profile.records=records
  let value
  assert.equal(writeProfile({setItem(k,v){if(v.includes('"trace"'))throw Error();value=v}},profile),'no ghosts')
  assert.equal(readProfile(value).circuit.mask,127)
})
test('road traffic follows the simulation clock, with contact and jump clearance',()=>{
  const cars=[]
  traffic(.5,(x,z,j)=>cars.push({x,z,j}))
  for(const {x,z,j} of cars){
    for(const jumping of [false,true]){
      const s=create(districtID)
      s.t=.5;s.x=x;s.z=z
      if(jumping){s.air=2;s.vy=0;s.flight=1}
      advance(s)
      assert.equal(s.crashes,jumping?0:1)
    }
  }
})
function cupRide(s){
  const k={},c=s.c
  if(c.town){
    const d=s.railDist-s.railEntry
    if(s.rail){
      k.trick=!s.railStyle
      if(d>8)k.jump=true
    }else if(s.air){
      k.hold=true
      if(!s.turn&&airtime(s)>.49){
        if(s.session.round===0&&s.takeoff?.spot===2&&!s.tricks.length)k.jump=true
        else k.trick=true
      }
    }else k.jump=s.tick%135===0&&!s.obs.some(o=>o.type==='ramp'&&Math.hypot(o.x-s.x,o.z-s.z)<11)
    return k
  }
  const o=s.obs.find(o=>o.z>s.z+1)
  let x=centre(c,s.z+13)
  if(o&&o.z-s.z<43){
    if(['fir','rock'].includes(o.type)){
      x=o.x+(s.x>o.x?3:-3)
      if(Math.abs(x-centre(c,o.z))>=c.w-1)x=2*o.x-x
    }else if(o.type!=='finish')x=o.x
  }
  k.dir=clip((x-s.x-.085*s.dx)*.65,-1,1)
  k.boost=c.kind==='race'&&s.boost>5
  if(c.kind==='park'){
    if(s.rail){k.trick=!s.railStyle;k.jump=s.railDist>6}
    if(s.air){k.hold=true;k.trick=!s.turn&&airtime(s)>.54}
  }
  return k
}
test('both cups persist between heats, post once and can be won through gameplay',()=>{
  for(const gear of ['snow','skate']){
    let data=readCircuit()
    for(let round=0;round<3;round++){
      const s=play({kind:'cup',gear,round},cupRide)
      const result=postHeat(data,s)
      assert(result)
      assert.equal(postHeat(data,s),null)
      assert(result.marks.total<=100)
      assert.equal(result.final,round===2)
      data=readCircuit(JSON.parse(JSON.stringify(data)))
      assert.equal(data[gear].marks.length,(round+1)%3)
    }
    assert.equal(trophy(data[gear].best),'Gold',gear+' '+data[gear].best)
    assert(requirement({circuit:data},suits.findIndex(a=>a[0]===cups[gear].kit)).open)
  }
})
test('both walking rigs, traffic, both riders and all streets fit the same Wasm buffers',()=>{
  const read=p=>Uint8Array.from(readFileSync(new URL('../boards/'+p,import.meta.url))).buffer
  const api=new WebAssembly.Instance(new WebAssembly.Module(read('raster.wasm'))).exports
  const m=new Mesh(api),s=create(districtID)
  m.streetCrew={people:['man','hoodie'].map((n,i)=>decodeSkin(read('crew/'+n+'-walk.bin'),14+i)),traffic:trafficData(read('crew/traffic.bin'))}
  for(const [i,n] of ['man','hoodie'].entries()){
    m.rider=decodeSkin(read('crew/'+n+'.bin'),14+i)
    for(const [x,z] of [[0,-110],[0,0],[66,0],[-66,70],[116,78]]){
      s.x=x;s.z=z
      m.reset()
      athlete(m,s,13,true)
      athlete(m,s,0,true,false)
      features(m,s,()=>true,1)
      district(m,s,()=>true,1,x,z-4)
      assert.equal(m.level,0)
      assert(m.n<=api.available()&&m.count<=api.capacity(),m.n+' / '+m.count)
      assert(m.i.subarray(0,m.count).every(k=>k<m.n))
      assert(m.v.subarray(0,m.n*10).every(Number.isFinite))
    }
  }
})
