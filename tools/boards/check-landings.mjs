// Deliberately poor trick timing. Replay the same input schedules twice.
// The paths diverge after a fall, so this measures complete runs, not the
// success rate of independent, identical jumps. No rendering or wall clock.
import assert from 'node:assert/strict'
import {advance,create,tour} from '../../boards/tour.mjs'
import {LandingAssist} from '../../boards/forgiving.mjs'
import {RunLog,encode,decode,pose,fingers} from '../../boards/runlog.mjs'

const results=[]
let clips=0
for(const assisted of [false,true]){
  let runs=0,ticks=0,rotations=0,skipped=0,landed=0
  for(const {id} of tour.filter(c=>c.town))for(let n=0;n<4;n++){
    const s=create(id,true),p=create(id,true),assist=new LandingAssist()
    const log=new RunLog(s,assisted?7:3)
    log.touch(0,1,'down',.31,.4,'Drag')
    log.touch(0,2,'down',.9,.8,'Auto')
    for(let i=1;i<=5400;i++){
      const dir=Math.sin(i*.058+n)*.8
      log.touch(i-1,1,'move',.31+dir*.1,.5+Math.cos(i*.02)*.1)
      log.touch(i-1,2,'move',.84+Math.sin(i*.03)*.08,.8)
      let k={dir,boost:i%405<240,manual:i%434<37,jump:i%(99+n*5)===1,flip:i%(55+n)===32,trick:i%(101-n*9)===21}
      if(assisted)k=assist.read(s,k,()=>skipped++)
      advance(s,k);log.frame(s,k)
      for(const e of s.events)if(e.kind==='crash'&&e.detail==='Start the rotation earlier')rotations++
      s.events.length=0
      ticks++
      // Sample before the window fills, after it wraps, and between poses.
      if(i%1079===0){
        const copy=await decode(await encode(log.clip(s)))
        assert.equal(copy.length,Math.min(i,1800))
        assert.equal(fingers(copy,1).length,2)
        for(let t=0;t<copy.length;t+=5.2){
          pose(p,copy,t)
          assert(Number.isFinite(p.displayHeight+p.x+p.z+p.heading+p.v+p.flow.pitch))
        }
        pose(p,copy,copy.length)
        assert(Math.hypot(p.x-s.x,p.z-s.z)<.008)
        clips++
      }
    }
    landed+=s.landed
    runs++
  }
  const row={assisted,runs,ticks,rotations,landed,skipped}
  results.push(row)
  console.log(row)
}
assert.equal(results[1].rotations,0)
assert(results[1].landed>=results[0].landed)
console.log('Round-tripped',clips,'touch replays')
