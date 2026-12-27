import test from 'node:test'
import assert from 'node:assert/strict'
import {advance, create, endRide, tour, suits, rand, ghostAt} from '../boards/tour.mjs'
import {Tape, compare, replay, snapshot, maxLink, split} from '../boards/duel.mjs'
import {tasks, completed, bankGoals, progress, goalCount, requirement} from '../boards/career.mjs'
import {Zones} from '../boards/gestures.mjs'
import {readProfile, writeProfile} from '../boards/profile.mjs'

test('no-input runs cannot earn goals or medals on any course', () => {
  assert.equal(tour.length,20)
  for(const c of tour){
    const s=create(c.id)
    while(!s.done&&s.tick<27000)advance(s)
    assert.ok(s.done,c.name)
    assert.equal(s.medal,0,c.name)
    assert.deepEqual(bankGoals({},s),[],c.name)
    assert.equal(tasks(c).length,3)
  }
})
test('all rides can be reconstructed from the exact quantized input sequence', () => {
  for(const c of tour){
    const s=create(c.id), tape=new Tape(c.id), rng=rand(c.seed)
    let dir=0
    while(!s.done&&s.tick<27000){
      if(s.tick%12===0)dir=2*rng()-1
      const k={dir,boost:s.tick%180>80,hold:s.air>0,jump:s.tick%210===0,
        trick:s.tick%210===6,brake:s.tick%340<6,flip:s.tick%457===31,
        manual:s.tick%321<63,reverse:s.tick%601===170,spinSign:-1,railSide:1}
      advance(s,tape.sample(k))
    }
    const link=tape.encode()
    assert.ok(link&&link.length<maxLink,c.name)
    const ghost=replay(link)
    assert.deepEqual(ghost,snapshot(s),c.name)
    assert.equal(compare(ghost,snapshot(s)),0)
    assert.equal(ghostAt(ghost.trace,1).progress,s.trace[9][15])
    assert.throws(()=>replay(link.slice(0,-1)))
    assert.throws(()=>replay(link+'A'))
  }
})
test('challenge parser bounds duration, length, version and invalid controls',()=>{
  for(const input of ['','ride1.','ride1.A','ride1.A?','ride1._','ride1.A_____','ride1.A'+'A'.repeat(maxLink),'ride2.AAAA'])assert.throws(()=>replay(input))
  const tape=new Tape(1)
  for(let t=0;t<27001;t++)tape.sample({})
  assert.equal(tape.encode(),null)
  assert.throws(()=>snapshot(create(0)))
  const s=create(9,true);endRide(s);assert.throws(()=>snapshot(s))
})
test('duels use visible centiseconds, gate tiebreaks and pure points',()=>{
  const run=(id,mark,time)=>({id,mark,time})
  assert.equal(compare(run(0,1,35.553),run(0,3,35.554)),0)
  assert.equal(compare(run(0,1,35.55),run(0,3,35.56)),1)
  assert.equal(compare(run(1,12,43),run(1,11,42)),1)
  assert.equal(compare(run(1,12,43),run(1,12,42)),-1)
  assert.equal(compare(run(2,3500,46),run(2,3500,43)),0)
  assert.equal(compare(run(9,4500,90),run(9,500,90)),1)
  assert.throws(()=>compare(run(0,1,41),run(1,1,41)))
  const s=create(0)
  assert.equal(split(s,{id:0,trace:[[0,5,0,0,0,0]],time:50}),'5 m behind')
})
test('two thumbs, sliding action zones, cancellation and reset',()=>{
  for (const [w,h] of [[320,568],[412,892],[874,412]]){
    const g=new Zones(),s=create(0), y=h-15
    assert(!g.begin(9,30,5,w,h,0,s))
    g.begin(1,w*.23,y,w,h,0,s)
    g.move(1,w*.66,y-24,1,s)
    g.begin(2,w*.81,y,w,h,1,s)
    const k=g.read()
    assert(k.jump&&k.boost&&k.dir===1)
    assert(!g.read().jump)
    advance(s,k)
    g.move(2,w*.81,h-Math.min(340,h*.54)*.8,2,s)
    assert(g.read().hold)
    g.move(2,w*.6,h-Math.min(340,h*.54)*.8,3,s)
    assert(g.read().flip)
    g.end(2,3,s,true)
    assert(g.read().boost)
    g.reset()
    assert.deepEqual(g.read(),{})
  }
})
test('career tasks persist independently of PB, once, and only for finished solo runs',()=>{
  const save=readProfile(null)
  let s=create(9)
  s.stars=5;s.skills.kickflips=1
  assert.deepEqual(bankGoals(save,s),[])
  endRide(s);s.free=true;assert.deepEqual(bankGoals(save,s),[])
  s.free=false;s.duel=true;assert.deepEqual(bankGoals(save,s),[])
  s.duel=false
  assert.equal(bankGoals(save,s).length,2)
  assert.equal(bankGoals(save,s).length,0)
  const copy=readProfile(JSON.stringify(save))
  assert.equal(goalCount(copy,'skate'),2)
  assert.equal(completed(copy,tour[9])[2].done,true)
  assert.equal(requirement(copy,7).open,false)
  for(const c of tour)copy.goals[c.id]=7
  assert.equal(goalCount(copy),60)
  assert.equal(requirement(copy,suits.findIndex(([name])=>name==="Headliner")).open,true)
})
test('records survive bad selections, bad ghosts and a storage quota',()=>{
  const save=readProfile('{"course":55,"suit":-8,"records":{"2":{"time":45,"mark":5000,"medal":1,"trace":[null]}}}')
  assert.equal(save.records[2].mark,5000)
  assert.equal(save.records[2].trace,undefined)
  assert.equal(save.course,0)
  assert.equal(save.suit,0)
  let stored
  save.records[2].trace=[[1,2,0,0,0,0]]
  assert.equal(writeProfile({setItem(k,v){if(v.includes('trace'))throw Error();stored=v}},save),'no ghosts')
  assert.equal(readProfile(stored).records[2].mark,5000)
  assert.equal(writeProfile(undefined,save),'session')
  assert.deepEqual(readProfile('nonsense').records,{})
})
test('a rail exit only pays for a clean landed trick after 2 metres',()=>{
  for(const id of [2,9,12,13]){
    for(const style of ['clean','late','none','short']){
      const s=create(id),o=s.obs.find(o=>o.type==='rail'&&!o.a)
      s.x=o.x;s.z=o.z-(s.c.town?o.length/2:0)-.01
      advance(s);assert(s.rail)
      if(style!=='short')while(s.railDist<3&&s.rail)advance(s)
      advance(s,{jump:true})
      assert(s.air)
      if(style==='late')while(s.vy>0)advance(s)
      advance(s,{trick:style!=='none'&&style!=='late',flip:style==='late'})
      while(s.air)advance(s)
      assert.equal(s.skills.exits,style==='clean'?1:0,id+' '+style)
    }
  }
})
test('all skate collectibles and park features are reachable outside solid buildings',()=>{
  for(const c of tour.filter(c=>c.town)){
    const s=create(c.id)
    assert.equal(s.obs.filter(o=>o.type==='star').length,5)
    for(const o of s.obs){
      assert(Math.abs(o.x)<c.w-3&&Math.abs(o.z)<c.length/2-3)
      assert(!s.blocks.some(b=>Math.abs(b.x-o.x)<b.hw+1.45&&Math.abs(b.z-o.z)<b.hl+1.45),c.name+' '+o.type+' #'+o.id)
    }
  }
})

import {utcDay, dailyCourse, dailyRival, dailyWin} from '../boards/daily.mjs'
test('daily rivals rotate at midnight UTC and award one win per sport per day',()=>{
  const day=utcDay(Date.UTC(2026,11,26,23,59,59,999))
  assert.equal(utcDay(Date.UTC(2026,11,27)),day+1)
  assert.deepEqual(dailyRival('snow',day),dailyRival('snow',day))
  let save=readProfile(null)
  const kit=suits.findIndex(([name])=>name==='Nightshift')
  assert(!requirement(save,kit).open)
  for(let d=day;d<day+3;d++){
    for(const gear of ['snow','skate']){
      const rival=dailyRival(gear,d), c=dailyCourse(gear,d).course
      assert.equal(rival.id,c.id)
      assert.notEqual(dailyCourse(gear,d+1).course.id,rival.id)
      assert(!dailyWin(save,rival,rival))
      const winning={id:c.id,mark:rival.mark+1,time:rival.time-1}
      assert(dailyWin(save,winning,rival))
      save=readProfile(JSON.stringify(save))
      assert(!dailyWin(save,winning,rival))
      assert.equal(requirement(save,kit).open,save.daily.wins>=5)
    }
  }
  assert.equal(save.daily.wins,6)
  assert.equal(goalCount(save),0)
  assert.deepEqual(save.records,{})
})
