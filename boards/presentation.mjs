// Interpolate just the last pair of completed steps. The simulation, HUD,
// saved traces and input log always read the authoritative state instead.
import {altitude,clip,mix,step} from './tour.mjs'
const {sin,cos,atan2}=Math
const delta=x=>atan2(sin(x),cos(x))
const position=['x','z','v','lean','weight','sway','balance','manual','fall','vy']
const rotations=['heading','spin','flip','style','wheel']
const loose=['x','y','z','wheel','yaw','pitch','tilt']
const pose=['plant','guide','release','railHeight','roll','grab','pump','stance','slip','skid','bend','pitch','cross','load','grindYaw','tuck','wind','nose','kick']
export function remember(s,p={}){
  for(const k of position)p[k]=s[k]
  for(const k of rotations)p[k]=s[k]||0
  for(const k of pose)p[k]=s.flow[k]
  const spill=s.dynamics?.spill
  p.deck=spill?{...spill.deck}:null
  if(spill){p.age=spill.age;p.tilt=spill.roll}
  p.alt=altitude(s);p.time=s.t;p.tick=s.tick
  return p
}
export function between(s,p,remainder){
  if(!s.flow||!p||p.tick+1!==s.tick||s.done)return s
  const u=clip(remainder/step)
  const out={...s,t:p.time+step*u,flow:{...s.flow},displayHeight:mix(p.alt,altitude(s),u)}
  for(const k of position)out[k]=mix(p[k],s[k],u)
  for(const k of rotations)out[k]=p[k]+delta((s[k]||0)-p[k])*u
  for(const k of pose)out.flow[k]=mix(p[k],s.flow[k],u)
  // Heading and the board's transient yaw can change in opposite directions
  // at a wall. Interpolate their sum to avoid taking the long way around.
  const a=p.heading+p.grindYaw
  out.flow.grindYaw=a+delta(s.heading+s.flow.grindYaw-a)*u-out.heading
  const crash=s.dynamics?.spill
  if(p.deck&&crash){
    const deck={...crash.deck}
    for(const k of loose)deck[k]=mix(p.deck[k],deck[k],u)
    out.dynamics={...s.dynamics,spill:{...crash,deck,roll:mix(p.tilt,crash.roll,u),age:mix(p.age,crash.age,u)}}
  }
  return out
}
export function boardYaw(s){
  return s.heading+s.flow.grindYaw+s.flow.skid*.39
}
export function chaseYaw(yaw,s,dt,less){
  const f=s.flow
  const hold=less?0:clip((f.plant-.075)*7)
  const yawBias=f.grindYaw*.84+hold*((f.impactYaw||0)-f.grindYaw*.84)
  const crash=s.dynamics?.spill
  const arc=crash&&!less?crash.side*(.52+.84*(s.cutaway?.zoom||0))*clip(crash.age*2.2)*clip(s.fall*2.3):0
  const aim=s.heading+yawBias+(less?0:.05*f.bend)+arc-f.skid*.12
  if(dt<=0)return yaw
  // Move the camera into a carve. Absorb changes in board direction at
  // contacts and keep a 180 from spinning the view in a single frame.
  const hz=s.dynamics?.wall?8:f.rebound>0?8.7:s.turnBack?12:s.rail?11.4:15.8
  const change=delta(aim-yaw)*(1-Math.exp(-dt*hz))
  const limit=(less?6.8:10.4)*dt
  return yaw+clip(change,-limit,limit)
}
