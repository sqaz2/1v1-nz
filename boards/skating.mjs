// Streetline 2. Distances are metres, angles are radians. These functions
// run on the 90 Hz simulation clock. The renderer never supplies motion.
import {groundY} from './lines.mjs'
import {capHeight,faceAt,rampTime,settle} from './ramps.mjs'
const {PI,abs,sin,cos,min,max,hypot,exp,sign}=Math
const clamp=(x,a=0,b=1)=>max(a,min(b,x))
const smooth=t=>{const u=clamp(t);return u*u*(3-2*u)}
const toward=(x,target,hz,dt)=>target+(x-target)*exp(-hz*dt)
const wrap=a=>Math.atan2(sin(a),cos(a))
export function newMotion(){
  return {vert:null,autoExit:false,blocked:null,plant:0,plantSide:0,gravity:22,skid:0,slip:0,bend:0,wind:0,preload:0,stance:0,offset:0,
    pitch:0,cross:0,load:0,tuck:0,nose:0,kick:0,release:0,grab:0,guide:0,approach:0,grindYaw:0,roll:0,pump:0,
    rebound:0,held:0,buffer:0,grace:0,railHeight:0,curveX:0,curveZ:0,landingTurn:0}
}
export function flightTime(s){
  const g=s.flow.gravity
  // Stable root even at the bottom of a fast descent.
  const flat=(s.vy+Math.sqrt(max(0,s.vy*s.vy+2*g*s.air)))/g
  return s.trucks&&s.air&&!s.flow.vert?rampTime(s,flat):flat
}
export function arc(s,kind,power,height){
  const f=s.flow
  f.guide=0;f.approach=0;f.grace=0;f.railHeight=0;f.release=0
  let gravity=22,vy=power
  if(kind==='ramp'){
    gravity=s.c.map===10?16:19
    vy=s.c.map===10?power-.68:power*.88
  }else if(kind==='ollie'){
    // A low snap on flat, more height when popping up a transition.
    vy=min(10.7,7.28+max(0,power-7.48)*.72)
  }else if(kind==='out'){
    vy=7.56
  }else if(kind==='bank'){
    gravity=19;vy=power
  }
  f.gravity=gravity
  s.air=max(.015,height);s.vy=vy;s.flight=flightTime(s)
  s.lip=0;s.onRamp=kind==='ramp'||kind==='bank'||kind==='out'
  s.lastFloor=groundY(s.c,s.x,s.z)
  f.preload=0;f.buffer=0
}
export function movement(s,k,dt,dir){
  const f=s.flow,c=s.c
  const rolling=!s.fall&&!s.air&&!s.rail
  const boost=rolling&&k.boost&&s.boost>0&&!k.brake
  if(boost)s.boost=max(0,s.boost-18*dt)
  else if(!k.boost&&!s.fall)s.boost=min(100,s.boost+3*dt)
  s.boosting=!!(boost||s.burst)
  if(s.fall)dir=0
  if(s.manual)dir*=.25
  if(k.reverse&&rolling&&!s.turnBack&&!f.plant){
    s.turnBack=.38;s.turnDir=dir<0?-1:1;s.angleSpeed=0
    f.rebound=0;f.slip=0
  }
  // The board carries its takeoff velocity. Braking in flight must never
  // stop the skater over a gap. Ground friction bleeds off excess speed
  // progressively, instead of snapping back to cruising speed.
  const hard=!!(rolling&&k.brake&&abs(dir)>.32&&s.v>3)
  f.skid=toward(f.skid,hard?dir:0,hard?16:12,dt)
  if(s.fall)s.v=max(2,s.v-9*dt)
  else if(s.rail)s.v=max(5.4,s.v-.48*dt)
  else if(!s.air){
    let grade=0
    if(s.trucks?.face){
      const g=s.trucks.grade
      grade=g/hypot(1,g)
    }else if(c.map>=10){
      const dx=sin(s.heading)*.36,dz=cos(s.heading)*.36
      const rise=groundY(c,s.x+dx,s.z+dz)-groundY(c,s.x-dx,s.z-dz)
      grade=rise/hypot(.72,rise)
    }
    const cruise=c.base*(s.manual?.9:1)+(boost?5:0)+(s.burst?3:0)
    if(k.brake)s.v=max(0,s.v-dt*(hard?12.8:23))
    else{
      const impulse=cruise-s.v
      const drive=impulse>=0?min(boost||s.burst?10.2:8,impulse/dt):-min(3.7,.72-impulse*.43)
      const drag=.29*s.angleSpeed*s.angleSpeed*(s.v/c.base)
      s.v=clamp(s.v+dt*(drive-11.8*grade-drag),2,23)
    }
  }
  // The trucks load progressively, respond quickly to a countersteer and
  // centre faster than they turn in. At speed a full carve needs more room.
  const fast=clamp((s.v-8)/12)
  // Small thumb movements trim a line. Give a fully committed air turn
  // more authority, with the velocity still trailing the nose of the deck.
  const turnRate=s.air?(s.trucks?1.06:.67):hard?3.74:2.52-.72*fast
  const steer=s.trucks&&!hard?dir*(.8+.2*abs(dir)):dir
  const target=s.rail||f.plant>.17?0:steer*turnRate
  const response=!dir?26:dir*s.angleSpeed<0?29:16.5
  s.angleSpeed=toward(s.angleSpeed,target,response,dt)
  s.lean=toward(s.lean,dir*(s.air?.53:1),13,dt)
  if(s.turnBack>0){
    const prev=s.turnBack
    s.turnBack=max(0,prev-dt)
    s.heading+=s.turnDir*PI*(smooth(prev/.38)-smooth(s.turnBack/.38))
    s.angleSpeed=0
  }else if(!s.rail)s.heading+=s.angleSpeed*dt
  const skidAngle=-.43*f.skid
  f.slip=toward(f.slip,s.turnBack?0:skidAngle-.025*s.angleSpeed*(s.air?3:1),hard?15:22,dt)
  f.bend=toward(f.bend,s.angleSpeed,14,dt)
  return dir
}
export function moveFree(s,dt){
  const a=s.dynamics?.wall?.exit??(s.heading+s.flow.slip)
  const d=s.v*dt,x=sin(a)*d,z=cos(a)*d
  let u=1
  if(!s.air&&s.trucks?.face){
    u=1/hypot(1,s.trucks.grade)
  }else if(!s.air&&s.c.map===10){
    // Speed runs along the concrete. The nearly vertical last triangles
    // of the bowl need a much shorter horizontal step than the flat.
    const y=groundY(s.c,s.x,s.z)
    const rise=t=>groundY(s.c,s.x+x*t,s.z+z*t)-y
    if(abs(rise(1))>.15*d){
      let lo=0,hi=1
      for(let i=0;i<7;i++){
        const t=(lo+hi)*.5
        if(hypot(d*t,rise(t))<=d)lo=t
        else hi=t
      }
      u=max(lo,.025)
    }
  }
  s.x+=x*u;s.z+=z*u
}
export function groundRamp(s,descending=false){
  if(s.air&&!descending||s.rail||s.fall)return 0
  if(s.trucks)return faceAt(s)?.h||0
  let top=0
  for(const o of s.obs){
    if(o.type!=='ramp')continue
    const x=s.x-o.x,z=s.z-o.z
    if(abs(x*o.cos-z*o.sin)>o.r)continue
    const dist=abs(x*o.sin+z*o.cos)
    if(dist<o.length*.5)top=max(top,1.27*(1-dist*2/o.length)**1.55)
  }
  return top
}
// Pull only towards rails the rider is on course to reach. A hard turn
// away still works. Rise over a short approach instead of stepping up .68 m.
export function lineUp(s,dir,dt){
  const f=s.flow
  let h=0
  if(!s.rail&&!s.air&&!s.fall&&!s.stall&&s.v>4&&s.t-s.departed>.36){
    const span=clamp(s.v*.21,1.35,3.6)
    for(const o of s.obs){
      if(o.type!=='rail'||f.blocked===o)continue
      const align=cos(s.heading-o.a)
      if(abs(align)<.74)continue
      const x=s.x-o.x,z=s.z-o.z
      const d=-(x*o.sin+z*o.cos)*sign(align)-o.length/2
      if(d<0||d>span)continue
      const offset=x*o.cos-z*o.sin
      if(abs(offset+sin(s.heading-o.a)*d/abs(align))>o.r)continue
      const u=1-d/span
      if(abs(dir)<.7){
        const pull=clamp(offset*u*dt*6,-.038,.038)
        s.x-=o.cos*pull;s.z+=o.sin*pull
      }
      h=max(h,.68*smooth(u))
    }
  }
  f.guide=clamp(h,max(0,f.guide-dt*5.2),f.guide+dt*5.5)
}
export function catchRail(s,o){
  const f=s.flow
  // Keep the contact point on the board's current side of the rail.
  // Close the remaining gap smoothly over the next few ticks.
  f.offset=(s.x-o.x)*o.cos-(s.z-o.z)*o.sin
  const match=wrap(s.heading-(o.a+(s.railSign<0?PI:0)))
  f.grindYaw=s.contact?wrap(f.grindYaw+match):match
  s.heading-=match
  s.angleSpeed=0;s.balance=0;s.turnBack=0;f.slip=0
  f.railHeight=o.crest?f.approach:max(f.guide,s.landingTime===s.t?.68:0)
  f.rebound=0
  f.guide=0;f.approach=0
  s.v=max(4.1,s.v*(1-.24*(1-abs(cos(f.grindYaw)))))
}
export function grind(s,o,d,dt){
  const f=s.flow
  const step=clamp(f.offset*(1-exp(-17*dt)),-.087,.087)
  f.offset-=step
  s.x=o.x+d*o.sin+o.cos*f.offset
  s.z=o.z+d*o.cos-o.sin*f.offset
}
export function followCurve(s,dt){
  const f=s.flow,d=hypot(f.curveX,f.curveZ)
  if(d===0)return
  const decay=max(exp(-18*dt),1-7.2*dt/d)
  f.curveX*=decay;f.curveZ*=decay
  s.x+=f.curveX;s.z+=f.curveZ
}
export function depart(s,dir,pop){
  const f=s.flow
  f.grace=.119
  f.release=f.railHeight
  f.railHeight=0;f.offset=0;f.curveX=f.curveZ=0
  if(pop){
    // A push off a grind selects an exit line immediately.
    const turn=dir*(s.lastRail?.curve ? .65 : .34)
    s.heading+=turn;f.grindYaw-=turn
    s.angleSpeed=dir*.78
  }else s.angleSpeed=0
}
// Keep the tangential component on a scrape. A direct hit turns the rider
// back down the line. Only a bank with real height can kick the rider up.
export function deflect(s,blockX,blockZ){
  if(s.dynamics?.wall){s.dynamics.wall=null;s.flow.plant=0}
  const f=s.flow
  const x=sin(s.heading),z=cos(s.heading)
  const normal=blockX&&blockZ?1:abs(blockX?x:z)
  const headOn=normal>.91
  const bounce=headOn?1:.14
  const angle=Math.atan2(blockX?-x*bounce:x,blockZ?-z*bounce:z)
  const delta=wrap(angle-s.heading)
  s.heading+=delta
  f.grindYaw=wrap(f.grindYaw-delta)
  f.impactYaw=f.grindYaw
  s.v*=headOn?.73:1-.24*normal*normal
  s.turnBack=0;s.rail=null;s.railStyle=0;s.angleSpeed=0
  f.slip=0;f.guide=0;f.rebound=.31
  return headOn
}
export function finishMotion(s,dt){
  const f=s.flow
  if(s.trucks){
    settle(s,dt)
    f.approach=s.trucks.face?.h||0
  }else{
    const previous=f.approach
    f.approach=s.air||s.rail?0:clamp(groundRamp(s),max(0,previous-11*dt),previous+10*dt)
    const grade=Math.atan2(f.approach-previous,max(.04,s.v*dt))
    f.pitch=toward(f.pitch,s.air||s.rail?0:clamp(-grade,-.42,.42),18,dt)
  }
  f.wind=toward(f.wind,clamp((s.v-s.c.base+1)/8),7,dt)
  f.tuck=toward(f.tuck,s.air?clamp(s.air*.95)*.52+.09:0,20,dt)
  f.nose=toward(f.nose,s.air&&!s.turn?clamp(s.vy*.038,-.11,.28):0,21,dt)
  f.kick=toward(f.kick,s.push?sin(s.push*PI)**2:0,24,dt)
  if(s.rail?.crest){
    f.railHeight=max(0,capHeight+groundY(s.c,s.rail.x,s.rail.z)-groundY(s.c,s.x,s.z))
  }else if(s.rail?.curve&&!s.lines){
    f.rimWorld=min(.082,f.rimWorld+13.5*dt)
    f.railHeight=max(0,f.rimWorld-groundY(s.c,s.x,s.z))
  }else f.railHeight=s.rail?min(.68,f.railHeight+dt*5.5):0
  f.grace=max(0,f.grace-dt)
  f.release=max(0,f.release-(.119-f.grace)*dt*24-(f.grace===0?2*dt:0))
  if(s.air||s.rail||s.fall)f.release=0
  f.rebound=max(0,f.rebound-dt)
  const aim=f.rebound>0?f.impactYaw*smooth(f.rebound/.31):toward(f.grindYaw,0,17,dt)
  f.grindYaw+=clamp(aim-f.grindYaw,-14*dt,14*dt)
  f.grab=toward(f.grab,s.grabbing?1:0,24,dt)
  f.stance=toward(f.stance,s.rail&&s.railStyle===1?1:0,23,dt)
  f.roll=toward(f.roll,s.rail?1:0,23,dt)
  f.pump=toward(f.pump,s.boosting?1:0,15,dt)
}
