// Streetline contacts. All tests use metres in the local frame of the
// rendered obstacle. The much wider grind assist radius is not a collider.
import {closestRim,freightRail,groundY,onCurve} from './lines.mjs'
const {abs,atan2,cos,hypot,max,min,PI,sign,sin,sqrt}=Math
const clip=(x,a,b)=>max(a,min(b,x))
const wrap=x=>atan2(sin(x),cos(x))
export function contacts(){
  return {marks:[],painted:new Set(),lastPaint:-10,lastHit:-10,lastVert:-10}
}
export function redirect(s,heading,seconds=.28){
  const f=s.flow
  if(s.dynamics?.wall){s.dynamics.wall=null;f.plant=0}
  // Retain the visual heading on contact. The trucks and camera catch up
  // progressively even if velocity changes abruptly against a solid face.
  f.impactYaw=f.grindYaw=wrap(s.heading+f.grindYaw-heading)
  f.rebound=seconds
  s.heading=heading;s.angleSpeed=s.turnBack=f.slip=0
}
function glance(s,nx,nz,dir,o){
  const vx=sin(s.heading),vz=cos(s.heading)
  const dot=vx*nx+vz*nz
  if(dot>=0)return
  const tangent=vx*nz-vz*nx
  const side=abs(tangent)>.075?sign(tangent):dir>0?-1:1
  const bias=.07+abs(dot)*.105
  const heading=atan2(nz*side+nx*bias,-nx*side+nz*bias)
  // Reserve a hard stop for a square, high-speed hit on a solid side.
  // Keep the incoming momentum for the rider and deck solvers.
  if(s.dynamics&&-dot*s.v>=60/3.6&&dot<-.86&&!s.air){
    s.dynamics.collision={heading,side,kind:o.type==='ramp'?'Ramp':'Rail'}
    return
  }
  redirect(s,heading)
  s.v*=1-.51*dot*dot
  // The approach lift settles at the same rate as a missed rail.
  s.flow.blocked=o
  if(s.t-s.contact.lastHit>.52&&dot<-.48){
    s.contact.lastHit=s.t
    s.events.push({kind:'scrape',label:o.type==='ramp'?'Ramp side':'Rail side',detail:'Ollie before contact or line up with the end'})
  }
}
// The side panel uses the same six segments as terrain.mjs.
export function panel(o,along){
  const t=clip(abs(along)*12/o.length,0,6),i=Math.floor(t)
  const rise=n=>1.27*max(0,1-n/6)**1.55
  return .018+rise(i)+(rise(i+1)-rise(i))*(t-i)
}
export function solids(s,ox,oz,dir){
  const f=s.flow
  if(s.rail||s.fall)return
  const y=s.air||max(f.release,f.approach)
  if(y>(s.trucks?1.92:1.48))return
  for(const o of s.obs){
    if(o.type!=='rail'&&o.type!=='ramp')continue
    const x=s.x-o.x,z=s.z-o.z,L=o.length*.5
    const rail=o.type==='rail'
    const w=(rail?(o.ledge?.625:.085):o.r)+.235
    const u=x*o.cos-z*o.sin,v=x*o.sin+z*o.cos
    if(f.blocked===o&&(abs(u)>o.r+.12||abs(v)>L+.4))f.blocked=null
    if(abs(u)>w||abs(v)>L+(rail?.18:0))continue
    const du=(s.x-ox)*o.cos-(s.z-oz)*o.sin
    const dv=(s.x-ox)*o.sin+(s.z-oz)*o.cos
    const prev=u-du,before=v-dv
    const align=abs(cos(s.heading-o.a))
    // Longitudinal entry is rideable. Side entry requires actual clearance.
    if(rail&&abs(before)>=L+.18-1e-6&&abs(dv)>.00001&&align<=.69&&y<.71){
      const side=sign(before)
      const shift=side*(L+.181)-v
      s.x+=o.sin*shift;s.z+=o.cos*shift
      glance(s,o.sin*side,o.cos*side,dir,o)
      continue
    }
    // A skater may turn back towards the wall while already inside the
    // wheel clearance margin, or descend through it beside the ramp.
    // Sweep the panel itself too, without pushing a rider off the top.
    const inner=s.trucks&&!rail&&abs(prev)<w-1e-6&&abs(prev)>=o.r-1e-6&&abs(u)<o.r
    const stop=inner?o.r:w
    if(abs(prev)<stop-1e-6||abs(du)<.00001||abs(v)>L)continue
    const side=sign(prev)
    const crossing=clip((stop*side-prev)/du,0,1)
    const at=before+dv*crossing
    if(abs(at)>L)continue
    const top=rail?(o.ledge?.694:.715):panel(o,at)
    if(s.trucks&&!rail){
      // Test the actual instant the wheels cross the side plane. A board
      // rising past the wall and one falling into it need different answers.
      const dt=crossing/90,base=groundY(s.c,o.x,o.z)-groundY(s.c,ox,oz)
      const clearance=y+(s.air?s.vy*dt-.5*f.gravity*dt*dt:0)
      if(top+base<.055||clearance+.015>=top+base)continue
    }else if(top<.055||y+.015>=top)continue
    const shift=side*(stop+.001)-u
    s.x+=o.cos*shift;s.z-=o.sin*shift
    glance(s,side*o.cos,-side*o.sin,dir,o)
  }
  if(!s.lines||y>.715)return
  // The harbour's snake rail is a polyline rather than a rectangular prop.
  const hit=closestRim(s.x,s.z,s.heading,.33,[freightRail])
  if(!hit)return
  const p=onCurve(hit.line,hit.at)
  const dx=ox-p.x,dz=oz-p.z,r=hypot(dx,dz)
  if(r<.329)return
  const nx=dx/r,nz=dz/r
  const correction=.331-(s.x-p.x)*nx-(s.z-p.z)*nz
  s.x+=nx*correction;s.z+=nz*correction
  glance(s,nx,nz,dir,freightRail)
}
export function canLock(s,o,along,prev,align){
  if(!s.contact)return true
  if(s.landingTime===s.t)return s.flow.onBar===o
  if(s.flow.blocked===o)return false
  // Do not magnetise the skater through the side half way down a bar.
  return abs(prev)>=o.length*.5-.002||along*sign(align)<-o.length*.5+.36
}

// The wall index and face identify a paintable plane. Saved paint is
// cosmetic only. Its presence never changes a run or its score.
export function surface(s,id,face,offset){
  if(!Number.isInteger(id)||id< -1||id>=s.blocks.length||
     !Number.isInteger(face)||face<0||face>3||!Number.isFinite(offset))return
  const b=s.blocks[id],side=face%2,dir=face<2?1:-1
  const span=b?(side?b.hl:b.hw):(side?s.c.length/2:s.c.w)
  const size=min(3.45,span*1.72)
  const q=clip(offset,-span+size/2,span-size/2)
  const depth=b?(side?b.hw:b.hl):(side?s.c.w:s.c.length/2)
  const distance=b?-depth-.41:depth-(s.c.map>=10?.78:1.16)
  const x=(b?.x||0)+(side?dir*distance:q)
  const z=(b?.z||0)+(side?q:dir*distance)
  const y=groundY(s.c,x-(side?dir:0),z-(side?0:dir))
  const h=max(.66,min(size*.56,(b?.h||4)-.45))
  const bottom=clip((b?.h||4)-h-.1,.17,1.21)
  return {id,face,offset:q,x,z,y:y+bottom,a:face*PI/2,w:size,h,time:-10}
}
export function addPaint(s,m){
  const a=s.contact.marks
  const i=a.findIndex(n=>n.id===m.id&&n.face===m.face&&abs(n.offset-m.offset)<m.w)
  if(i>=0)a.splice(i,1)
  a.push(m)
  if(a.length>24)a.shift()
}
const paintKey=s=>'1v1.streetline.paint.1.'+s.id
export function restorePaint(s,db){
  if(!s.contact||s.duel)return
  try{
    const items=JSON.parse(db?.getItem(paintKey(s))||'[]')
    if(!Array.isArray(items))return
    for(const v of items.slice(-24)){
      if(!Array.isArray(v)||v.length!==3)continue
      const m=surface(s,...v)
      if(m)addPaint(s,m)
    }
  }catch{}
}
export function savePaint(s,db){
  if(!s.contact||s.duel)return
  try{db?.setItem(paintKey(s),JSON.stringify(s.contact.marks.map(m=>[m.id,m.face,m.offset])))}catch{}
}
export function paintWall(s,id,axis,dir,k){
  const c=s.contact,f=s.flow,b=s.blocks[id]
  const side=axis==='x',into=side?sin(s.heading):cos(s.heading)
  const signIn=b?sign(b[axis]-s[axis]):sign(s[axis])
  if(s.fall||s.rail||s.dynamics?.wall||abs(s.air)>2.7||s.v<3||into*signIn<.48||s.t-c.lastPaint<.75)return
  const face=(side?1:0)+(signIn<0?2:0)
  const m=surface(s,id,face,side?s.z-(b?.z||0):s.x-(b?.x||0))
  const along=sin(s.heading-m.a)
  const turn=abs(dir)>.16?sign(dir):sign(along)||1
  const key=id+'/'+face+'/'+Math.round(m.offset/5)
  const fresh=!c.painted.has(key)
  c.painted.add(key);c.lastPaint=s.t
  m.time=s.t;addPaint(s,m)
  const speed=max(3.3,s.v*(.92-.15*abs(into)))
  if(s.dynamics){
    // Stop the component into the wall. Keep some drift on an oblique
    // entry, but let the rider look at the print before swinging through.
    const entry=s.heading+f.grindYaw+.39*f.skid
    const drift=min(1.25,abs(along)*s.v*.21)
    s.dynamics.wall={age:0,entry,face:m.a,exit:m.a+turn*(PI*.5+.157),speed,drift}
    s.heading=entry;s.v=drift
    s.turnBack=s.angleSpeed=f.rebound=f.skid=f.slip=f.bend=f.grindYaw=0
    f.vert=null;s.burst=0;s.boosting=false
  }else{
    redirect(s,m.a+turn*(PI*.5+.157))
    s.v=speed
  }
  f.plant=.32;f.plantSide=turn
  f.guide=0
  s.manual=s.balance=0
  return {fresh,hop:!!(s.air||k.jump||k.hold||s.c.map===11||s.c.map===12)}
}

export function rollOut(s,k,dir,dt){
  const f=s.flow,w=s.dynamics.wall
  if(w.age<.36&&abs(dir)>.2)f.plantSide=sign(dir)
  w.exit=w.face+f.plantSide*(PI*.5+.157)
  if(k.jump&&!s.air)w.pop=true
  // Release earlier on a deliberate kick. Brake gives a longer look.
  w.age+=dt*(w.pop?1.44:k.brake&&w.age<.4?.68:1)
  const u=clip((w.age-.35)/.68,0,1),ease=u*u*(3-2*u)
  s.heading=w.entry+wrap(w.exit-w.entry)*ease
  s.lean+=(f.plantSide*sin(PI*u)*.35-s.lean)*dt*12
  s.v=w.drift+((k.brake&&!s.air?0:w.speed)-w.drift)*ease
  f.plant=.32*max(0,1-w.age/.91)
  if(u>=1)s.dynamics.wall=null
}

// Build a flight from the actual rim normal. All three pool paths wind
// with the water side on the right, including the two interior islands.
export function transition(s,ox,oz,k){
  const c=s.contact
  if(s.c.map!==10||s.air||s.rail||s.stall||s.fall||(!k.jump&&(k.brake||k.manual))||
     s.v<2||s.t-c.lastVert<.68)return
  const y=groundY(s.c,s.x,s.z)
  if(y>=-.002||y<=-2.51)return
  const hit=closestRim(s.x,s.z,s.heading,k.jump?3.45:.8)
  if(!hit)return
  const p=onCurve(hit.line,hit.at)
  const nx=cos(p.direction),nz=-sin(p.direction)
  const dist=(s.x-p.x)*nx+(s.z-p.z)*nz
  const attack=-(nx*sin(s.heading)+nz*cos(s.heading))
  if(attack<.16||dist<0)return
  const rising=y-groundY(s.c,ox,oz)
  if(!k.jump&&(k.boost||rising<.014||y< -1.24||attack<.26||s.v<4.1))return
  const power=min(14.25,sqrt(2*19*(-y)+(k.jump?9.95:7.25)**2)+s.v*.135)
  const side=clip(hit.alignment*.72+(k.dir||0)*.2,-.73,.73)
  const time=power/19
  const turn=p.direction+PI/2-Math.asin(side)
  const lateral=clip(side*s.v*.53,-2.5,2.5)
  const delta=wrap(turn-s.heading)
  c.lastVert=s.t
  s.flow.vert={nx,nz,time,base:s.heading,delta,lateral,age:0,reach:max(0,dist-.035)}
  return power
}
export function bowlAir(s,dt,dir,catchRim){
  const f=s.flow,a=f.vert
  const u=a.age/a.time
  a.age+=dt
  const v=a.age/a.time
  // Keep take-off close to the lip. Rotate at the apex, then move back
  // over the bowl before gravity brings the wheels onto the transition.
  const offset=t=>t<1?-a.reach*(2*t-t*t):-a.reach+(t-1)**2*max(2.5,a.reach+1.45)
  const target=catchRim&&s.vy<0&&closestRim(s.x,s.z,s.heading,3.4)
  const d=target?0:offset(v)-offset(u)
  const across=(a.lateral+dir*1.32)*dt
  s.x+=a.nx*d-a.nz*across
  s.z+=a.nz*d+a.nx*across
  if(target){
    const lip=onCurve(target.line,target.at)
    const dx=lip.x-s.x,dz=lip.z-s.z
    const approach=min(.17,6*dt/max(.001,hypot(dx,dz)))
    s.x+=dx*approach;s.z+=dz*approach
  }
  const phase=clip((v-.31)/1.2,0,1)
  s.heading=a.base+a.delta*phase*phase*(3-2*phase)
  s.angleSpeed=0;f.slip=0
}
