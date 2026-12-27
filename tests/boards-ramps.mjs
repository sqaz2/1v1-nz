import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,airtime,altitude,create,step,tour} from '../boards/tour.mjs'
import {groundY} from '../boards/lines.mjs'
import {panel} from '../boards/contact.mjs'
import {capHeight,faceAt,sidePop} from '../boards/ramps.mjs'
import {TrickAssist} from '../boards/assist.mjs'
import {Gestures} from '../boards/gestures.mjs'
import {between,remember,boardYaw} from '../boards/presentation.mjs'

const {abs,PI}=Math
const run=(s,n,k={})=>{for(let i=0;i<n;i++)advance(s,k)}
const near=(x,y,eps=.00001)=>assert(abs(x-y)<eps,x+' vs '+y)
const line=(z=-75,angle=0,x=-8.1)=>Object.assign(create(9,true),{x,z,heading:PI/2+angle,v:9.5})
function tap(s){
  const g=new Gestures()
  g.begin(1,305,400,412,867,100,s)
  g.end(1,155,s)
  return g.read(155,s)
}

test('both directions and both surfaces on every kicker, using Jump and Auto',()=>{
  let cases=0
  for(const c of tour.filter(c=>c.town)){
    for(const o of create(c.id,true).obs.filter(o=>o.type==='ramp')){
      for(const side of [-1,1])for(const v of [0,o.length*.17])for(const auto of [false,true]){
        const s=create(c.id,true),a=new TrickAssist(),u=side*(o.r+4.1)
        // Unit fixture keeps each ramp's real location, orientation and terrain,
        // removing other props, traffic and the outer wall from the run-up.
        s.c={...c,w:512,width:1024,length:1024}
        s.obs=[o];s.blocks=[];s.lines=s.port=null
        s.x=o.x+u*o.cos+v*o.sin;s.z=o.z-u*o.sin+v*o.cos
        s.v=9.5;s.heading=o.a-side*PI/2
        const where=[c.name,o.id,side,v,auto?'Auto':'Jump'].join(' ')
        advance(s,auto?a.read(s,{},true,false):{jump:true})
        const eta=airtime(s)
        while(s.air&&s.tick<115)advance(s,auto?a.read(s,{},false,false):{})
        assert(!s.air&&!s.fall&&!s.crashes,where)
        assert(v?s.trucks.face?.o===o:!!s.rail?.crest,where)
        near(groundY(s.c,s.x,s.z)+altitude(s),groundY(s.c,o.x,o.z)+(v?panel(o,v):capHeight))
        near(eta,(s.tick-1)*step,.015)
        assert(!s.events.some(e=>e.kind==='scrape'||e.kind==='kicker'),where)
        cases++
      }
    }
  }
  assert.equal(cases,1096)
})

test('a line down the orange cap can switch, score and pop out in either direction',()=>{
  for(const dir of [-1,1]){
    const s=line(-75,dir===1?0:-PI,-8.1*dir)
    advance(s,tap(s));run(s,58)
    assert(s.rail?.crest&&s.railSign===dir&&!s.air)
    near(altitude(s),capHeight)
    advance(s,{trick:true,railSide:dir})
    run(s,26)
    const yaw=boardYaw(s)
    advance(s,{jump:true,dir})
    assert(s.air&&s.vy>7&&s.exitTrick&&!s.rail)
    near(yaw,boardYaw(s),.12)
    assert(s.skills.grinds===1&&s.skills.switches===1)
    advance(s,{trick:true});run(s,91)
    assert(!s.fall&&!s.rail&&!s.air&&s.skills.exits===1&&s.score>275)
  }
})

test('a cross-slope landing banks the board, absorbs the impact and stays on concrete',()=>{
  const s=line(-73.3)
  advance(s,{jump:true})
  const v=s.v
  let peak=0
  while(s.tick<104){
    const p=remember(s)
    advance(s)
    const mid=between(s,p,.5*step)
    near(altitude(mid),(p.alt+altitude(s))*.5)
    assert(abs(s.flow.cross-p.cross)<.058)
    peak=Math.max(peak,s.flow.load)
    if(s.tick>57){
      assert(!s.air&&!s.rail&&s.trucks.face)
      near(altitude(s),panel(s.trucks.face.o,1.7))
      near(s.v,v)
    }
  }
  assert(peak>.1&&s.flow.load<.01&&s.flow.cross>.25)
  assert.equal(s.events.filter(e=>e.kind==='pop').length,1)
  assert.equal(s.events.filter(e=>e.kind==='kicker').length,0)
  run(s,14)
  assert(s.air>.5&&s.trucks.drop&&s.vy<0&&s.trucks.grace>0)
  near(s.v,v)
  const h=altitude(s),k=tap(s)
  assert(k.jump&&!k.trick)
  advance(s,k)
  assert(s.vy>7&&s.air>=h&&!s.trucks.grace)
})
test('diagonal crossing loads the uphill wheels, rolls over and accelerates downhill',()=>{
  const s=line(-77.36,-.4)
  advance(s,{jump:true})
  run(s,49)
  assert(s.trucks.grade>.1&&s.flow.pitch<0&&!s.rail)
  const v=s.v
  run(s,50)
  assert(s.trucks.grade<-.1&&s.flow.pitch>0&&s.v>v+.15)
  assert.equal(s.events.filter(e=>e.kind==='kicker').length,0)
  assert(s.trucks.face&&!s.air)
  const h=altitude(s)
  advance(s,{jump:true})
  // The launch happens one wheel step farther downhill.
  near(s.air,faceAt(s).h)
  assert(s.air<h&&s.vy>7&&!s.trucks.face)
  advance(s)
  assert(s.air>h)
})
test('jumping at the landing cue buffers a pop instead of starting a late spin',()=>{
  for(const z of [-75,-73.3]){
    const s=line(z)
    advance(s,{jump:true})
    run(s,43)
    assert(airtime(s)<.1&&s.air>.6)
    const k=tap(s)
    assert(k.jump&&!k.trick)
    advance(s,k)
    assert(s.flow.buffer>0&&!s.turn)
    run(s,12)
    assert(!s.fall&&!s.turn&&s.vy>5&&s.air>1)
    assert.equal(s.events.filter(e=>e.kind==='pop').length,2)
  }
})
test('Manual widens the catch without attracting wheels from the other face or street',()=>{
  for(const [offset,manual,lock] of [[.4,false,false],[.4,true,true],[.66,true,false]]){
    const s=line(-75+offset)
    advance(s,{jump:true,manual})
    const eta=airtime(s)
    run(s,60,{manual})
    near(eta,s.landingTime-step,.015)
    assert.equal(!!s.rail?.crest,lock)
    if(!lock){assert(s.trucks.face);near(s.z,-75+offset)}
  }
  for(const [x,jump] of [[-8.1,false],[-5.1,true],[-9.5,true]]){
    const s=line(-75,0,x)
    advance(s,{jump})
    for(let n=0;n<74;n++){
      advance(s)
      assert(!s.rail&&!s.trucks.face&&s.x<=-4)
    }
    assert(s.events.some(e=>e.label==='Ramp side'))
  }
  const flat=line(-59)
  assert.equal(sidePop(flat),0);advance(flat,{jump:true})
  near(flat.vy,7.28)
  assert(!faceAt(flat))
})
test('a normal low-end approach still launches once and charging the lip adds height',()=>{
  const speeds=[]
  for(const charge of [false,true]){
    const s=create(9,true)
    let held=false
    while(s.tick<190&&!s.air){
      const jump=charge&&!held&&s.flow.approach>.65
      advance(s,{jump})
      held||=jump
    }
    assert(s.air>1.21&&s.vy>8)
    speeds.push(s.vy)
    run(s,150)
    assert.equal(s.events.filter(e=>e.kind==='kicker').length,1)
  }
  assert(speeds[1]>speeds[0]+.5)
})

test('Ross Plaza takes side jumps at eight speeds across a range of thumb timings',()=>{
  for(const dir of [1,-1])for(const speed of [6,8,9.5,11,13.5,14.5,16,18]){
    for(const lead of [.29,.37,.46])for(const z of [-75,-73.3])for(const auto of [false,true]){
      const a=new TrickAssist()
      const s=line(z,dir===1?0:-PI,-(4+lead*speed)*dir)
      s.v=speed
      for(let i=0;i<90;i++){
        advance(s,auto?a.read(s,{},i===0,false):{jump:i===0})
        if(s.rail||s.trucks.face)break
      }
      assert(!s.crashes&&(z===-75?s.rail?.crest:s.trucks.face),[dir,speed,lead,z,auto].join(' '))
    }
  }
})

test('the three practice lines keep their paths between 30 and 144 Hz',()=>{
  for(const [z,angle] of [[-75,0],[-73.3,0],[-77.36,-.4]]){
    let reference
    for(const hz of [30,60,90,120,144]){
      const s=line(z,angle)
      const samples=[]
      let lag=0,p,last
      for(let n=1;n<=hz*2;n++){
        lag+=1/hz
        while(lag+1e-10>=step){
          p=remember(s,p)
          advance(s,{jump:s.tick===0||s.tick===88&&!!s.rail})
          lag-=step
        }
        const q=between(s,p,lag)
        if(last&&n>2){
          assert(Math.hypot(q.x-last.x,q.z-last.z)*hz<11)
          assert(abs(altitude(q)-altitude(last))*hz<12)
          assert(abs(q.flow.cross-last.flow.cross)*hz<5.2)
        }
        if(n%(hz/6)===0)samples.push(q.x,q.z,altitude(q),q.flow.cross,q.flow.pitch)
        last=q
      }
      if(!reference)reference=samples
      else samples.forEach((v,i)=>near(v,reference[i]))
      assert(!s.crashes&&s.tick===180)
    }
  }
})
