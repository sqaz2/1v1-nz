import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {advance,airtime,altitude,create,tour,step,rand} from '../boards/tour.mjs'
import {Tape,replay,snapshot} from '../boards/duel.mjs'
import {Gestures} from '../boards/gestures.mjs'
import {between,remember,chaseYaw,boardYaw} from '../boards/presentation.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {features} from '../boards/terrain.mjs'
import {district} from '../boards/district.mjs'
const flat=(legacy=false)=>{
  const s=create(9,true,legacy)
  s.x=s.z=0;s.v=s.c.base;s.obs=[];s.blocks=[]
  return s
}
function run(s,n,k={}){
  for(let i=0;i<n;i++)advance(s,k)
}
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
test('a small carve responds earlier, releases sooner and allows a controlled brake slide',()=>{
  const s=flat(),old=flat(true)
  run(s,9,{dir:1});run(old,9,{dir:1})
  const a=s.heading,b=old.heading
  assert(a>b*1.4&&a<.17)
  run(s,30);run(old,30)
  assert(s.heading-a<(old.heading-b)*.75)
  const straight=flat(),slide=flat()
  run(straight,18,{brake:true})
  run(slide,18,{brake:true,dir:1})
  assert(slide.v<slide.c.base&&slide.v>straight.v&&slide.flow.skid>.8)
  assert(slide.heading>.48&&Math.abs(slide.flow.slip)>.25)
  run(slide,30)
  assert(Math.abs(slide.flow.skid)<.03&&Math.abs(slide.flow.slip)<.03)
  const gentle=flat()
  run(gentle,9,{dir:.2})
  assert(gentle.heading>0&&gentle.heading<.24*a)
  run(gentle,6,{dir:-1})
  assert(gentle.heading<0)
})
test('momentum outlasts boost and air velocity survives a brake press until touchdown',()=>{
  const s=flat(),old=flat(true)
  for(const q of [s,old]){run(q,90,{boost:true});run(q,45)}
  assert(s.v-old.v>3&&s.v<s.c.base+5)
  advance(s,{jump:true})
  const speed=s.v
  run(s,35,{brake:true})
  assert.equal(s.v,speed)
  assert(s.air>1&&s.air<1.32)
  run(s,25,{brake:true})
  assert(!s.air&&s.v===speed)
  run(s,10,{brake:true})
  assert(s.v<speed-2)
})
test('ride2 wall contacts keep the previous redirect and camera rules',()=>{
  for(const angleIn of [.36,Math.PI/2]){
    const s=create(9,true,'ride2.')
    s.v=s.c.base;s.z=0;s.blocks=[];s.obs=[]
    s.x=s.c.w-3.01;s.heading=angleIn
    let yaw=angleIn
    advance(s)
    assert(s.heading<0&&s.v>6&&s.air===0)
    assert(Math.abs(angle(boardYaw(s)-angleIn))<.06)
    if(angleIn<1)assert(Math.abs(s.heading)<.08)
    for(let i=0;i<75;i++){
      const prev=yaw
      advance(s);yaw=chaseYaw(yaw,s,step,false)
      assert(Math.abs(yaw-prev)<=10.41*step)
      assert(s.x<=s.c.w-3)
    }
    assert(Math.abs(angle(yaw-s.heading))<.02)
  }
})
test('board approaches an offset rail progressively, pops to either side and forgives a late exit',()=>{
  for(const direction of [-1,1]){
    const s=create(12,true)
    s.v=10;s.z=-51;s.x=direction*1.25
    for(let i=0;i<86;i++){
      const x=s.x,y=altitude(s)
      advance(s)
      assert(Math.abs(s.x-x)<.09)
      assert(Math.abs(altitude(s)-y)<.075)
    }
    assert(s.rail&&Math.abs(s.x)<.004)
    advance(s,{dir:direction,jump:true})
    assert(s.exitTrick&&s.air&&!s.rail&&s.heading*direction>.25)
    advance(s,{trick:true})
    run(s,80)
    assert.equal(s.skills.exits,1)
  }
  const s=create(12,true)
  run(s,601)
  assert(!s.rail&&s.flow.grace>0)
  advance(s,{jump:true})
  assert(s.air&&s.exitTrick)
})
test('early tap rolls into the next ollie, a landing revert scores once, late tricks can still bail',()=>{
  for(const touch of [true,false]){
    const s=flat(),g=new Gestures()
    advance(s,{jump:true});advance(s,{trick:true})
    while(airtime(s)>.097)advance(s)
    if(touch){
      g.begin(1,322,470,412,812,1,s)
      g.end(1,51,s)
    }
    advance(s,touch?g.read(52,s):{jump:true})
    run(s,12)
    assert(s.air&&s.vy>5&&s.landed===1&&!s.crashes)
    assert.equal(s.events.filter(e=>e.kind==='pop').length,2)
  }
  const s=flat()
  advance(s,{jump:true});advance(s,{trick:true});run(s,63)
  run(s,17,{reverse:true})
  assert.equal(s.events.filter(e=>e.label==='Revert').length,1)
  assert.equal(s.combo,2)
  const late=flat()
  advance(late,{jump:true});run(late,34);advance(late,{flip:true});run(late,37)
  assert.equal(late.crashes,1)
  assert.equal(late.score,0)
})
test('ramp pop and queued style can be entered just before takeoff on an original park',()=>{
  const s=create(9,true),old=create(9,true)
  run(s,141);run(old,141)
  advance(s,{jump:true});run(s,4);advance(s,{trick:true});run(s,15)
  run(old,21)
  assert(s.air>old.air&&s.turn?.type==='style')
  run(s,118)
  assert(s.unique.has('Kickflip')&&!s.crashes)
})
test('60, 90, 120 and 144 Hz presentation samples advance evenly without changing the ride',()=>{
  for(const hz of [60,90,120,144]){
    const s=flat()
    let lag=0,p,prev=0
    for(let frame=0;frame<hz;frame++){
      lag+=1/hz
      while(lag+1e-10>=step){p=remember(s,p);advance(s);lag-=step}
      const before=JSON.stringify(s),out=between(s,p,lag)
      if(frame>=2)assert(Math.abs(out.z-prev-s.v/hz)<1e-7)
      prev=out.z
      assert.equal(JSON.stringify(s),before)
    }
    assert(Math.abs(s.z-s.v)<1e-8)
  }
})
test('old and current challenges use separate physics, including the return run',()=>{
  for(const legacy of [true,'ride2.','ride3.','ride4.',false]){
    const s=create(9,false,legacy),t=new Tape(9,legacy)
    while(!s.done)advance(s,t.sample({boost:s.tick%375<96,jump:s.tick%330===26,trick:s.tick%330===35}))
    const text=t.encode()
    assert(text.startsWith(legacy===true?'ride1.':legacy||'ride5.'))
    assert.deepEqual(replay(text),snapshot(s))
  }
  assert(new Tape(0).encode().startsWith('ride1.'))
})
test('cached static parts match an uncached mesh byte for byte across changing sight lines',()=>{
  const a=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(new URL('../boards/raster.wasm',import.meta.url)))).exports
  const m=new Mesh(a)
  function geometry(s,uncached){
    m.reset();m.uncached=uncached
    const show=(x,z,r)=>Math.abs(x-s.x)<70+r&&Math.abs(z-s.z)<84+r
    m.box(0,0,0,1,1,1,0)
    features(m,s,show,s.t)
    district(m,s,show,s.t,s.x-3,s.z-4)
    return [Buffer.from(m.c.buffer,m.c.byteOffset,m.n*40),Buffer.from(m.i.buffer,m.i.byteOffset,m.count*4)]
  }
  for(const c of tour.filter(c=>c.town)){
    const s=create(c.id)
    const rng=rand(c.id)
    for(let i=0;i<9;i++){
      s.t=i*1.27;s.x=(rng()-.5)*c.w*1.6;s.z=(rng()-.5)*c.length*.93
      const before=geometry(s,true).map(v=>Buffer.from(v))
      for(let j=0;j<2;j++){
        const after=geometry(s,false)
        assert(before[0].equals(after[0])&&before[1].equals(after[1]),c.name+' / '+i)
      }
      assert(m.bytes<=5*1024*1024)
    }
  }
})
