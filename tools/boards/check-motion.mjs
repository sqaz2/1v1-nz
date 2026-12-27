// Repeatable Streetline discontinuity check. Run from the project root with
// node tools/boards/check-motion.mjs. No rendering or wall clock involved.
import assert from 'node:assert/strict'
import {advance,altitude,create,rand,tour} from '../../boards/tour.mjs'
import {groundY} from '../../boards/lines.mjs'
import {boardYaw} from '../../boards/presentation.mjs'

// Pass --extended to include the four additional contact regression seeds.
const seeds=process.argv.includes('--extended')?[18658,115,3945,6774,8421]:[18658]
const height=s=>groundY(s.c,s.x,s.z)+altitude(s)
let ticks=0,runs=0
for(const seed of seeds){
 const random=rand(seed)
 for(const c of tour.filter(c=>c.town)){
  let travel=0,rise=0,turn=0
  for(let run=1;run<=5;run++){
    const s=create(c.id)
    let dir=0,brake=false,boost=false
    while(!s.done){
      if(s.tick%27===0){
        dir=(random()-.5)*1.9
        brake=random()<.11
        boost=random()<.41
      }
      const {x,z,fall}=s,y=height(s),yaw=boardYaw(s)
      advance(s,{dir,brake,boost,reverse:random()<.003,manual:random()<.04,
        jump:random()<.012,trick:random()<.02,hold:random()<.21})
      ticks++
      s.events.length=0
      const angle=boardYaw(s)-yaw
      const dxz=Math.hypot(s.x-x,s.z-z),dy=Math.abs(height(s)-y)
      const da=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)))
      const where=()=>c.name+' seed '+seed+' run '+run+' tick '+s.tick
      if(!Number.isFinite(dxz+dy+da+s.v)||s.v<0||s.v>23.001)
        assert.fail(where()+' invalid position, angle or speed')
      // Fall recovery may deliberately move the rider back onto the course.
      if(fall||s.fall)continue
      if(dxz>.35||dy>.40||da>.37)
        assert.fail(where()+' moved '+dxz+' m horizontally, '+dy+' m vertically, '+da+' rad')
      travel=Math.max(travel,dxz)
      rise=Math.max(rise,dy)
      turn=Math.max(turn,da)
    }
    runs++
  }
  console.log(c.name,'max step',travel.toFixed(3),'m, vertical',rise.toFixed(3),'m, yaw',turn.toFixed(3),'rad')
 }
}
console.log('Passed',runs,'runs over',ticks,'ticks')
