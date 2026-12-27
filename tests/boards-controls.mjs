import assert from 'node:assert/strict'
import {Gestures} from '../boards/gestures.mjs'
import {advance,step,create,tour} from '../boards/tour.mjs'

function rig(course,width=412,height=845){
  let now=0,s=create(course),g=new Gestures(),x=width*.24,y=height*.8
  return {s,g,x,y,
    start:(id,px,py)=>g.begin(id,px,py,width,height,now,s),
    move:(id,px,py)=>g.move(id,px,py,now,s),
    up:(id,abort=false)=>g.end(id,now,s,abort),
    step:(n=1)=>{
      for(let i=0;i<n;i++){
        now+=step*1000
        advance(s,g.read(now,s))
      }
    }
  }
}
for(let c of tour)for(let [w,h] of [[320,690],[412,845],[865,410],[1366,810]]){
  let r=rig(c.id,w,h),{s,x,y}=r
  r.start(1,x,y);r.step(33)
  assert(s.weight>.9&&s.manual>0)
  let b=s.balance
  r.move(1,x-13,y);r.step(12)
  assert(s.balance<b&&s.manual>0,'small motions should correct the lean')
  r.up(1);r.step()
  assert(s.score>0&&!s.manual)
  r.start(1,x,y);r.move(1,x+65,y);r.step(4)
  assert(!s.manual&&s.lean>0)
  assert(!r.start(3,x+1,y+1))
  r.start(2,w*.78,y);r.up(2);r.step(4)
  assert(s.air>0&&s.lean>0&&r.g.left,'jump while turning')
  r.start(2,w*.78,y);r.up(2);r.step()
  assert.equal(s.turn.type,'style')
  r.up(1);r.step(12)
  assert(!r.g.left&&!r.g.right)
}
for(let c of [0,9,12,14]){
  let r=rig(c)
  r.start(11,70,680);r.up(11);r.step(8)
  assert(r.s.weight>.65,'short tap should be visible')
  r.step(26);assert(!r.s.manual)
  r=rig(c);r.start(1,30,400);r.step(24)
  assert(!r.s.manual,'upper half is steering only')
  r.move(1,322,524);r.start(2,333,635);r.step(23)
  assert(r.s.boosting&&r.s.lean>.7)
  r.move(2,319,698);r.step(4);assert(!r.s.boosting)
  r.move(2,320,563);r.step(5);assert(r.s.boosting)
  r.up(1);r.step();assert(r.s.boosting)
  r.up(2);r.step();assert(!r.s.boosting)
  r=rig(c);r.start(1,382,519);r.up(1,true);r.step()
  assert.equal(r.s.air,0)
  r.start(2,340,688);r.start(1,73,623);r.g.reset();r.step(35)
  assert(!r.s.boosting&&!r.s.manual&&!r.s.air,'pause should clear pending input')
}
for(let [dx,dy,type] of [[-100,0,'spin'],[125,3,'spin'],[0,-60,'flip'],[0,60,'grab']]){
  let r=rig(9)
  r.start(1,318,521);r.up(1);r.step(2)
  r.start(2,307,593);r.move(2,307+dx,593+dy);r.step()
  if(type==='grab')assert(r.s.grabbing)
  else{
    assert.equal(r.s.turn.type,type)
    if(type==='spin')assert.equal(r.s.turn.sign,Math.sign(dx))
  }
}
for(let dx of [-80,80]){
  let r=rig(9),o=r.s.obs.find(o=>o.type==='rail'&&o.a===0)
  r.s.x=o.x;r.s.z=o.z-o.length/2-.03;r.step()
  assert(r.s.rail)
  r.start(1,311,701);r.move(1,311+dx,701);r.up(1);r.step()
  assert.equal(r.s.railStyle,dx>0?2:1)
  r.start(1,309,683);r.up(1);r.step()
  assert(!r.s.rail&&r.s.air)
}
let r=rig(9)
r.start(2,290,560);r.move(2,193,564);r.up(2);r.step(44)
assert(Math.abs(r.s.heading-Math.PI)<.0001)
console.log('Gesture checks passed on 19 courses at 4 sizes, including overlapping pointers, rail changes, swipes, release and cancellation.')
