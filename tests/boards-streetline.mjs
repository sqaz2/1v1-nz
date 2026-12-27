import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {create,advance,tour} from '../boards/tour.mjs'
import {Tape,replay,snapshot} from '../boards/duel.mjs'
import {readProfile} from '../boards/profile.mjs'
import {rims,onCurve} from '../boards/lines.mjs'
import {clearance,TrickAssist} from '../boards/assist.mjs'
import {RareFall,reelFrame,rollPose,headline,demoInput,duration} from '../boards/blooper.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {decodeSkin} from '../boards/skinner.mjs'
import {athlete} from '../boards/athlete.mjs'
import {Reactions} from '../boards/banter.mjs'
const asset=name=>new URL('../boards/'+name,import.meta.url)
function approach(id,n){
  const s=create(id,true)
  for(let i=0;i<n;i++)advance(s)
  return s
}
function combo(s,dir=0,ticks=285){
  const a=new TrickAssist()
  for(let i=0;i<ticks;i++){
    const k=a.read(s,{dir},i===0,false)
    advance(s,k)
    assert(!s.fall)
    if(i>1&&!a.active&&!s.air)break
  }
  return s.lastName
}
test('one tap steers flatground grabs and extends a ramp, rail exit or bowl air',()=>{
  assert.equal(combo(approach(9,0)),'Kickflip + Grab')
  assert.equal(combo(approach(9,0),-1),'Heelflip + Grab')
  assert.equal(combo(approach(9,0),1),'Pop shove-it + Grab')
  assert.match(combo(approach(9,125)),/Kickflip \+ Varial kickflip \+ Grab/)
  const rail=approach(12,390)
  assert(rail.rail)
  assert.match(combo(rail),/^Rail out \+ Kickflip \+ Grab/)
  for(const n of [439,454,460]){
    assert.match(combo(approach(15,n)),/360° \+ Kickflip \+ Varial kickflip \+ Grab/)
  }
})
test('Auto upgrades a rail hop and buffers a last-frame touch across touchdown',()=>{
  const s=approach(12,390)
  while(s.rail)advance(s)
  assert(s.flow.autoExit)
  assert.match(combo(s),/Rail out \+ Kickflip/)
  for(const id of [18,19]){
    const t=approach(id,260)
    // The approach speed depends on the grade. Find the last airborne
    // tick instead of assuming a fixed arrival time at the first kicker.
    while(t.air&&clearance(t,{})>=1/90)advance(t)
    assert(t.air>0&&clearance(t,{})<.02)
    assert.equal(combo(t),'Kickflip + Grab')
  }
})
test('a hold does not pogo on flat ground, manual commands take priority until release',()=>{
  const a=new TrickAssist(),s=create(9,true)
  let jumps=0
  for(let n=0;n<300;n++){
    advance(s,a.read(s,{},n===0,true))
    jumps+=s.events.filter(e=>e.kind==='pop').length
    s.events=[]
  }
  assert.equal(jumps,2)
  assert(s.skills.doubles>0&&!s.crashes)
  const b=approach(9,164)
  assert(b.air)
  assert.deepEqual(a.read(b,{flip:true},false,true),{flip:true})
  assert.deepEqual(a.read(b,{},false,true),{})
  assert(a.read(b,{},true,false).trick)
  for(const disabled of [create(3,true),create(9,true,'ride3.')]){
    assert.deepEqual(a.read(disabled,{},true,true),{})
  }
})
test('all rims finish assisted tricks, both on a catch and when returning to the bowl',()=>{
  for(const line of rims)for(let j=0;j<18;j++){
    const p=onCurve(line,line.length*(j+.3)/18)
    for(const grab of [true,false]){
      const s=create(15,true),a=new TrickAssist()
      s.x=p.x+Math.cos(p.direction)*3.1;s.z=p.z-Math.sin(p.direction)*3.1
      s.heading=p.direction-Math.PI/2;s.v=10.25
      let launched=false
      for(let n=0;n<220;n++){
        const before=s.flow.vert&&{...s.flow.vert}
        const cmd=a.read(s,{manual:grab&&s.air>0&&s.vy<0},n===10,false)
        if(before)assert.deepEqual(s.flow.vert,before)
        advance(s,cmd)
        if(s.air)launched=true
        if(launched&&!s.air)break
      }
      assert(launched&&!s.air&&!s.crashes&&s.skills.airMoves>=3)
      assert.equal(!!s.rail,grab)
    }
  }
})
test('every park survives assisted opening approaches including a late touch',()=>{
  for(const c of tour.filter(c=>c.town))for(let tick=0;tick<300;tick+=7){
    const s=approach(c.id,tick)
    if(s.fall)continue
    combo(s)
    assert(!s.air&&!s.crashes,c.name+' at '+tick)
  }
})
test('Auto clears every straight ramp and rail from both ends at two speeds and two timings',()=>{
  for(const c of tour.filter(c=>c.town))for(const o of create(c.id,true).obs){
    if(o.type!=='ramp'&&o.type!=='rail')continue
    for(const from of [-1,1])for(const speed of [8,15])for(const at of [0,20]){
      const s=create(c.id,true),a=new TrickAssist(),d=(o.length*.5+.2)*from
      s.x=o.x+d*o.sin;s.z=o.z+d*o.cos;s.heading=o.a+(from>0?Math.PI:0);s.v=speed
      let launched=false
      for(let i=0;i<270;i++){
        advance(s,a.read(s,{},i===at,i>=at))
        if(i>=at&&s.air)launched=true
        if(launched&&!s.air)break
      }
      assert(launched&&!s.air&&!s.crashes&&s.hold>.25&&s.tricks.length,c.name+' '+o.type+' '+speed+' at '+at)
    }
  }
})
test('Auto samples existing inputs and the resulting challenge reproduces the score and ghost',()=>{
  const a=new TrickAssist(),s=create(9),tape=new Tape(9)
  while(!s.done){
    const k=a.read(s,{},s.tick%240===0,s.tick<275)
    advance(s,tape.sample(k))
    s.events=[]
  }
  assert(s.skills.airMoves>5&&s.skills.doubles)
  assert.deepEqual(replay(tape.encode()),snapshot(s))
})
test('existing profiles get independent controls, gesture and rare fall toggles',()=>{
  const p=readProfile('{"suit":2,"lastCourse":{"skate":15},"music":false,"voices":false,"blood":false}')
  assert(p.buttons&&p.swipes&&p.bloopers&&!p.voices&&!p.blood)
  for(const name of ['buttons','swipes','bloopers']){
    p[name]=false
    assert.deepEqual(readProfile(JSON.stringify(p)),p)
  }
})
const fall=()=>({speed:14,age:.47,hit:true,braced:false})
test('one draw per eligible crash after the brace window and at most one reel per session',()=>{
  const gate=new RareFall()
  let calls=0
  const draw=()=>{calls++;return .04}
  assert(!gate.try(fall(),false,draw))
  for(const f of [{speed:13.999},{age:.459},{hit:false},{braced:true}])assert(!gate.try({...fall(),...f},true,draw))
  assert.equal(calls,0)
  const first=fall()
  for(let n=0;n<160;n++)assert(!gate.try(first,true,draw))
  assert.equal(calls,1)
  assert(gate.try(fall(),true,()=>.03999))
  assert(!gate.try(fall(),true,()=>0))
})
function demo(){
  const s=create(9,true)
  while(s.tick<300){
    advance(s,demoInput(s.tick))
    if(new RareFall().try(s.dynamics.spill,true,()=>0))return s
  }
  assert.fail('Missed the scripted fall')
}
test('a full minute of rolls leaves the crash, deck, course and timer untouched',()=>{
  const s=demo(),before=JSON.stringify(s)
  assert.equal(duration,60)
  assert.equal(s.dynamics.spill.cause,'rotation')
  for(const less of [true,false]){
    let last=0,low=0,high=0
    for(let tick=0;tick<=duration*60;tick++){
      const t=tick/60,v=reelFrame(s,t,less),p=v.dynamics.spill.reel
      assert.equal(p.theta,-rollPose(t,-1,less).theta)
      assert(Math.abs(p.theta-last)<.21)
      if(t>4&&t<53){low+=Number(p.theta<3);high+=Number(p.theta>3.25);assert.equal(p.guard,1)}
      if(less)assert.equal(v.cutaway.zoom,0)
      last=p.theta
    }
    assert(high>100&&low>100)
    assert.equal(last,0)
  }
  assert.equal(JSON.stringify(s),before)
  assert.match(headline(0),/Nutcracker/)
  assert.match(headline(58),/crawl/)
})
test('both skinned riders keep support on the pavement through the flop, roll and failed sit-up',()=>{
  const api=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(asset('raster.wasm')))).exports
  const m=new Mesh(api),s=demo()
  for(const [i,name] of ['man','hoodie'].entries()){
    const data=readFileSync(asset('crew/'+name+'.bin'))
    m.rider=decodeSkin(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),14+i)
    for(const t of [.32,.6,1,1.23,1.43,1.6,1.76,2.17,2.8,3.4,4.3,8.6,23,37,54.9,56,58.4,59.3]){
      m.reset();athlete(m,reelFrame(s,t,false),0,true)
      assert(m.n>0&&m.n<api.available()&&m.level===0)
      let floor=Infinity
      for(let v=0;v<m.n*10;v+=10){
        floor=Math.min(floor,m.v[v+1])
        for(let k=0;k<6;k++)assert(Number.isFinite(m.v[v+k]))
      }
      assert(Math.abs(floor)<.05,name+' at '+t+' floor '+floor)
    }
  }
})
test('five timed captions survive mute and pause without stacking audio, skip silences the voice',()=>{
  const voices=new Reactions(),cut={age:0}
  let starts=0,stops=0
  const ctx={currentTime:0,createBufferSource(){return {connect:x=>x,start(){starts++},stop(){stops++}}},createGain(){return {gain:{},connect(){}}}}
  for(let id=12;id<30;id++){
    voices.cache.set(id,{})
    assert(statSync(asset('voice/'+(id+1)+'.mp3')).size>4000)
  }
  for(const [i,t] of [.24,9,23,38,54].entries()){
    cut.age=t
    const caption=voices.reel(ctx,{},cut,false)
    assert(caption)
    if(!i)assert.match(caption,/Ah+! My nuts!/)
    assert.equal(starts,i)
    assert.equal(voices.reel(ctx,{},cut,true),caption)
    voices.stop()
    assert.equal(voices.reel(ctx,{},cut,true),caption)
    assert.equal(starts,i+1)
  }
  voices.finish(ctx,fall())
  assert.equal(stops,5)
})
test('wall, grind, air and combo lines match the event, skip immediate repeats and share a cooldown',()=>{
  const voices=new Reactions(),s=create(9,true)
  const ctx={currentTime:1,createBufferSource(){return {connect:x=>x,start(){},stop(){}}},createGain(){return {gain:{},connect(){}}}}
  voices.ready={id:0,buffer:{}}
  voices.play(ctx,{},s)
  for(let id=17;id<26;id++)voices.cache.set(id,{})
  const trigger=kind=>voices.event(ctx,s,kind,()=>0)
  trigger('trick');trigger('kicker')
  assert(!voices.pending)
  s.vy=12;s.tricks=['spin','flip'];s.landingTime=s.t
  for(const [kind,match] of [['stamp',/signed/],['stamp',/load-bearing/],['rail',/dinner/],['kicker',/landing/],['trick',/meant to/]]){
    trigger(kind)
    assert.match(voices.play(ctx,{},s),match)
    ctx.currentTime+=31
    trigger('rail');assert(!voices.pending)
    ctx.currentTime++
  }
  trigger('stamp')
  ctx.currentTime+=2;voices.stop()
  assert.equal(voices.play(ctx,{},s),'')
})
