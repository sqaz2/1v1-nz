// One thumb can send a sequence of ordinary inputs. The tape stores those
// same commands and replays them without running the assistant.
import {doubles,styleMove,moves} from './sports.mjs'
import {groundY} from './lines.mjs'
import {flightTime,groundRamp,movement,moveFree} from './skating.mjs'
import {bowlAir,transition,rollOut} from './contact.mjs'
import {sidePop} from './ramps.mjs'
const {min,abs,sin,cos}=Math
const step=1/90
// Catch a slightly early thumb press on approach. Probe a private copy
// because transition records the chosen flight and rim cooldown.
function runUp(s,k){
  if(s.v<3||s.rail||s.stall||s.dynamics.wall||s.flow.grace>0)return false
  if(s.trucks&&sidePop(s))return false
  const p={...s,contact:{...s.contact},flow:{...s.flow}}
  const dx=sin(s.heading)*s.v,dz=cos(s.heading)*s.v
  for(const t of [step,.1,.2,.29]){
    p.x=s.x+dx*t;p.z=s.z+dz*t;p.t=s.t+t
    if(s.c.map===10&&transition(p,s.x,s.z,{dir:k.dir,jump:true}))return t>step
    if(groundRamp(p)>.01&&s.flow.pitch<=0&&s.flow.approach<.54)return true
  }
  return false
}
// Look ahead to the actual landing surface, including early rail catches
// and rising concrete. Only predict as far as the next move requires.
export function clearance(s,k,exactFloor=false){
  if(!s.air)return 0
  const f=s.flow,flat=flightTime(s)
  const limit=min(flat,.68)
  const p={...s,flow:{...f,vert:f.vert&&{...f.vert}}}
  // At a bank or wall, looking straight ahead at the current speed can
  // overestimate airtime. Follow the current carve and wall release on a
  // private copy. Never advance the real wall stamp during a prediction.
  const predict=exactFloor&&s.trucks
  if(predict&&s.dynamics.wall)p.dynamics={...s.dynamics,wall:{...s.dynamics.wall}}
  const h=s.air+(s.lastFloor??groundY(s.c,s.x,s.z))
  const dx=sin(s.heading+f.slip)*s.v,dz=cos(s.heading+f.slip)*s.v
  const reach=predict&&s.dynamics.wall?Math.max(s.v,s.dynamics.wall.speed):s.v
  const candidates=s.obs.filter(o=>(o.type==='rail'||o.type==='ramp')&&
    Math.hypot(s.x-o.x,s.z-o.z)<reach*limit+o.length/2+o.r+2)
  p.obs=candidates
  for(let t=step;t<limit;t+=step){
    if(p.flow.vert)bowlAir(p,step,k.dir||0,k.manual)
    else if(predict){
      if(p.dynamics.wall)rollOut(p,k,k.dir||0,step)
      else movement(p,k,step,k.dir||0)
      moveFree(p,step)
    }
    else{p.x+=dx*step;p.z+=dz*step}
    p.vy=s.vy-f.gravity*t
    const y=h+s.vy*t-f.gravity*t*t*.5
    const air=y-groundY(s.c,p.x,p.z)
    if(air<=0)return t
    if(p.vy>0)continue
    if(s.c.map===10&&k.manual&&y<.21)return t
    if(air>1.47)continue
    const ramp=groundRamp(p,true)
    if((ramp||!exactFloor)&&air<ramp+.07)return t
    if(air>.82)continue
    for(const o of candidates){
      if(o.type!=='rail')continue
      const x=p.x-o.x,z=p.z-o.z
      if(abs(x*o.cos-z*o.sin)<o.r+.4&&abs(x*o.sin+z*o.cos)<o.length/2+.4)return t
    }
  }
  return flat
}
export class TrickAssist{
  constructor(){this.reset()}
  reset(){
    this.active=this.catching=this.finish=this.nextPop=this.suspended=false
    this.wait=this.approach=0
  }
  read(s,k,press,held){
    if(!s.dynamics||s.fall||k.flip||k.trick||k.reverse||k.jump&&!press){
      this.reset();this.suspended=!!held;return k
    }
    if(!held||press)this.suspended=false
    if(this.suspended)return k
    if(press){
      this.reset();this.active=true;this.wait=s.t+1.4
      if(!s.air){
        if(runUp(s,k))this.approach=s.t+.34
        else k.jump=true
        return k
      }
      if(s.flow.autoExit&&s.flow.grace>0||s.trucks?.grace){k.jump=true;return k}
      // Use the same landing buffer as Jump. Carry the one-shot assist
      // across the ground tick, only for an explicit tap near touchdown.
      if(flightTime(s)<.128){
        this.nextPop=true;k.jump=true
        return k
      }
    }
    if(this.nextPop){
      if(s.air&&s.t<=this.wait)return k
      this.nextPop=false
      if(s.t>this.wait)this.reset()
    }
    if(!s.air){
      if(this.catching||s.t>this.wait)this.reset()
      if(this.approach&&!groundRamp(s)){
        if(this.approach>s.t&&runUp(s,k))return k
        this.approach=0;k.jump=true
      }
      if((held||this.active)&&!s.rail&&s.flow.pitch<0&&s.flow.approach>.54&&!s.flow.preload&&s.v>3){
        this.approach=0;k.jump=true
      }
      return k
    }
    if(!this.active&&held)this.active=true
    if(!this.active)return k
    this.catching=true
    if(s.turn||s.queue){k.hold=true;return k}
    if(this.finish){k.hold=flightTime(s)>.1;return k}
    const room=clearance(s,k)
    k.hold=room>.085
    const basic=s.tricks.some(name=>moves.skate.some(([m])=>m===name))
    const advanced=s.tricks.some(name=>doubles.some(([m])=>m===name))
    const dir=k.dir||0
    // Leave at least four physics steps to put both feet back on the
    // deck. A grab can finish a short flight without forcing a rotation.
    const fits=duration=>room>=Math.ceil(duration/step)*step+.055
    const style=basic?doubles[dir<-.28?1:dir>.28?2:0]:styleMove('skate',dir)
    if(!advanced&&fits(style[1]*.84))k.trick=true
    else if(!s.tricks.includes('spin')&&fits(.46)){
      k.jump=true;k.spinSign=dir<0?-1:1
    }else if(!s.tricks.includes('flip')&&fits(.57))k.flip=true
    else this.finish=true
    return k
  }
}
