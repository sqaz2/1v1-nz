import test from 'node:test'
import assert from 'node:assert/strict'
import {advance,altitude,create,tour} from '../boards/tour.mjs'
import {Gestures} from '../boards/gestures.mjs'
import {readProfile} from '../boards/profile.mjs'
import {LandingAssist,guardLanding} from '../boards/forgiving.mjs'
import {TrickAssist} from '../boards/assist.mjs'
import {RunLog,encode,decode,check,pose,fingers,report,fileText} from '../boards/runlog.mjs'

test('easy steering separates resting, dragging and a second thumb from a manual',()=>{
  const g=new Gestures(),s=create(9,true)
  for(const guided of [false,true]){
    g.begin(47,100,590,412,867,0,s,guided)
    assert.equal(g.read(300,s).manual,!guided)
    g.reset()
  }
  g.begin(57,100,565,412,867,0,s,true)
  g.move(57,91,565,190,s)
  const trim=g.read(191,s)
  assert(!trim.manual&&trim.dir<0&&trim.dir>-.3)
  g.move(57,24,554,200,s)
  g.begin(16,314,551,412,867,210,s,true)
  g.end(16,290,s)
  const two=g.read(300,s)
  assert.equal(two.dir,-1);assert(two.jump)
  g.move(57,301,579,333,s)
  assert.equal(g.read(344,s).dir,1)
  g.end(57,351,s)
  const released=g.read(360,s)
  assert(!released.manual&&!released.dir&&!released.jump)
})

test('previous saves keep their progress and control choices, including opt-outs',()=>{
  const old={lastCourse:{skate:12},buttons:false,swipes:false,zones:true,goals:{9:3},records:{12:{mark:12420,time:23,medal:2}}}
  const s=readProfile(JSON.stringify(old))
  assert(s.guided&&s.landings&&s.replays)
  for(const k of Object.keys(old))assert.deepEqual(s[k],old[k])
  Object.assign(s,{guided:false,landings:false,replays:false})
  assert.deepEqual(readProfile(JSON.stringify(s)),s)
})

test('all 180 flat ollie timings keep successful tricks and prevent short rotations',()=>{
  let falls=0,landed=0,skips=0
  for(const k of [{jump:true,spinSign:-1},{trick:true},{flip:true}])for(let t=1;t<=60;t++){
    const a=create(9,true),b=create(9,true),assist=new LandingAssist()
    for(let i=0;i<=68;i++){
      const input=i===0?{jump:true}:i===t?k:{}
      advance(a,input)
      advance(b,assist.read(b,input,()=>skips++))
    }
    assert.equal(b.crashes,0)
    assert.equal(b.landed,a.landed)
    assert.equal(b.score,a.score)
    falls+=a.crashes;landed+=b.landed
  }
  assert.deepEqual({falls,landed,skips},{falls:82,landed:83,skips:97})
})

test('landing help permits a buffered jump, safe early flips and a brace',()=>{
  const a=new LandingAssist(),s=create(9,true)
  const tick=k=>advance(s,a.read(s,k,assert.fail))
  tick({flip:true});tick({jump:true})
  for(let i=1;i<=65;i++)tick({jump:i===54})
  assert.equal(s.lastName,'Flip')
  assert(s.air&&s.vy>0&&!s.crashes)
  const b=create(9,true)
  advance(b,{jump:true})
  for(let i=0;i<40;i++)advance(b)
  advance(b,{flip:true})
  while(b.air)advance(b)
  assert(b.fall)
  const brace={jump:true}
  assert.equal(a.read(b,brace,assert.fail),brace)
})

test('preloaded tricks check the takeoff height and expire when unused',()=>{
  const a=new LandingAssist(),s=create(9,true)
  const early=a.read(s,{trick:true,dir:.5},assert.fail)
  assert(!early.trick&&early.dir===.5)
  advance(s,early)
  s.air=.05;s.vy=-4
  let blocked=0
  assert(!a.read(s,{boost:true},()=>blocked++).trick)
  assert.equal(blocked,1)
  const other=create(9,true)
  advance(other,a.read(other,{flip:true},assert.fail))
  for(let i=0;i<20;i++)advance(other,a.read(other,{},assert.fail))
  advance(other,{jump:true})
  assert(!a.read(other,{},assert.fail).flip)
})

test('skip a queued rotation without cancelling a grab, steering, or the first trick',()=>{
  const s=create(9,true)
  advance(s,{jump:true});advance(s,{trick:true})
  const first=s.turn
  let skipped=0
  const out=guardLanding(s,{trick:true,dir:-.62,hold:true},()=>skipped++)
  assert.equal(skipped,1)
  assert(!out.trick&&out.hold&&out.dir===-.62)
  advance(s,out)
  assert.equal(s.turn,first)
  assert(!s.queue)
  for(let i=0;i<60;i++)advance(s,{hold:true})
  assert(!s.crashes&&s.landed===1)
})

test('Auto stays in sync with landing assist on an ordinary jump in every park',()=>{
  for(const c of tour.filter(c=>c.town)){
    const s=create(c.id,true),a=new LandingAssist(),auto=new TrickAssist()
    for(let i=0;i<72;i++){
      const cmd=auto.read(s,{},i===0,false)
      advance(s,a.read(s,cmd,assert.fail))
    }
    assert(!s.crashes&&s.landed>0,c.name)
  }
})

test('legacy challenges and snow controls pass through untouched',()=>{
  for(const s of [create(0),...[true,'ride2.','ride3.','ride4.'].map(v=>create(9,false,v))]){
    s.air=.1;s.vy=-3
    const k={trick:true,boost:true}
    assert.equal(new LandingAssist().read(s,k,assert.fail),k)
  }
})

test('20 second window retains earlier holds and the very last pose without changing the run',async()=>{
  const s=create(9,true),r=new RunLog(s,15),p=create(9,true)
  r.touch(0,44566,'down',.2,.7,'Drag')
  r.note(1,'Old event')
  for(let i=1;i<=3845;i++){
    const k={dir:-.63,boost:true}
    if(i===3800)r.touch(i,78881,'down',.7,.7,'Auto')
    advance(s,k);r.frame(s,k)
    s.events.length=0
  }
  r.release(s.tick);r.note(s.tick,'Last event')
  const log=r.clip(s)
  assert.equal(log.start,2045)
  assert.equal(log.length,1800)
  assert(log.frames.length<=302)
  assert.equal(fingers(log,50).length,1)
  assert.equal(fingers(log,1799).length,2)
  assert.equal(pose(p,log,0).steer,-63)
  const text=fileText(log)
  assert(!text.includes('Old event')&&!text.includes('44566')&&!text.includes('78881'))
  assert.match(report(log),/70%/)
  const saved=JSON.stringify(s)
  const loaded=await decode(await encode(log))
  assert.deepEqual(loaded,JSON.parse(JSON.stringify(log)))
  for(const t of [1799,55,.2,1800])pose(p,loaded,t)
  for(const [x,y] of [[s.x,p.x],[s.z,p.z],[altitude(s),p.displayHeight]])assert(Math.abs(x-y)<.006)
  assert.equal(JSON.stringify(s),saved)
})

test('a first rail grind without a style and a separated board both round trip',async()=>{
  const s=create(12,true),r=new RunLog(s,7),p=create(12,true)
  for(let i=0;i<530&&!s.rail;i++){advance(s);r.frame(s,{});s.events.length=0}
  assert(s.rail)
  const grind=await decode(await encode(r.clip(s)))
  assert.equal(pose(p,grind,grind.length).surface,'Grind')
  const b=create(9,true),br=new RunLog(b,3)
  for(let i=0;i<89;i++){
    const k={jump:i===0,flip:i===39}
    advance(b,k);br.frame(b,k);b.events.length=0
  }
  const crash=await decode(await encode(br.clip(b)))
  assert.equal(pose(p,crash,crash.length).surface,'Wipeout')
  assert(Number.isFinite(p.dynamics.spill.deck.y))
  assert.match(report(crash),/Wipeout/)
  pose(p,crash,0);assert(!p.dynamics.spill)
})

test('reject broken links, wrong sports, oversized fields and out-of-order data',async()=>{
  const s=create(9,true),r=new RunLog(s,7)
  advance(s);r.frame(s,{})
  const log=r.clip(s)
  check(log)
  for(const fields of [{version:2},{park:0},{length:1801},{frames:[]},{events:[[0,'x'.repeat(97)]]},
    {inputs:[[1,99,0],[0,99,1]]},{touches:[[0,1,1,1201,9,0]]},{events:[[0,'a\nb']]}]){
    assert.throws(()=>check({...log,...fields}))
  }
  await assert.rejects(decode('watch1.%%%'))
  await assert.rejects(decode('watch1.'+'x'.repeat(60100)))
  await assert.rejects(decode((await encode(log)).slice(0,29)))
})
