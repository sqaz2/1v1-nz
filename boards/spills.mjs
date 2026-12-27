// Independent rider and board integration. Same 90 Hz clock as a scored run.
// Distances in metres, velocities in m/s. No camera or audio state feeds back.
import {groundY,closestRim,freightRail,onCurve} from './lines.mjs'
import {panel} from './contact.mjs'
const {sin,cos,abs,max,min,sign,hypot,exp,PI,atan2}=Math
const clamp=(x,a=0,b=1)=>min(b,max(a,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const mix=(a,b,t)=>a+(b-a)*t
export const dynamics=()=>({wall:null,spill:null,tracks:[],blood:true})
export const canBrace=f=>!!f&&!f.braced&&f.age<.46
// If the rotation cannot finish, the rider abandons it and reaches out
// while still airborne. This is a pose prediction only. The board must
// still touch down before any loss of score or recovery can take place.
export function reachForGround(s){
  if(!s.dynamics||!s.air||!s.turn)return 0
  const g=s.flow.gravity,t=(s.vy+Math.sqrt(max(0,s.vy**2+2*g*s.air)))/g
  const end=s.turn.phase+t/s.turn.duration
  return smooth((.32-t)/.24)*smooth(s.turn.phase/.26)*smooth((.81-end)/.08)*smooth((end-.12)/.08)
}
export function startSpill(s,down,lift){
  const d=s.dynamics,hit=d.collision
  d.wall=d.collision=null
  const side=hit?.side||sign(s.balance||s.lean||s.turn?.sign||0)||(s.crashes%2?1:-1)
  const cause=hit?'obstacle':s.rail?'grind':s.manual?'manual':s.turn?'rotation':'traffic'
  const speed=s.v,angle=s.heading+s.flow.slip,sn=sin(angle),cs=cos(angle)
  const incoming=hypot(speed,down*.81,cause==='traffic'?8:0)
  const severity=clamp((incoming-5)/14)
  const kick=side*(hit?4.6:cause==='grind'?3.6:cause==='traffic'?4.2:1+severity)
  const body=speed*(cause==='traffic'?.35:.83)
  const board=speed*(cause==='traffic'?.47:.93)
  const ground=groundY(s.c,s.x,s.z)
  const f=d.spill={
    cause,side,speed,down,severity,age:0,braced:false,hit:false,slap:false,roll:0,spin:0,
    reach:s.turn?clamp((.81-s.turn.phase)/.08)*clamp((s.turn.phase-.12)/.12):0,
    entry:s.heading,turn:hit?atan2(sin(hit.heading-s.heading),cos(hit.heading-s.heading)):0,
    duration:1.14+.99*severity,lift,vy:-min(3,down*.22),
    vx:sn*body+cs*kick,vz:cs*body-sn*kick,angle,track:null,lastBang:-1,
    deck:{x:s.x,z:s.z,y:ground+lift,vy:1.7+2.35*severity,
      vx:sn*board-cs*kick*.72,vz:cs*board+sn*kick*.72,yaw:s.heading,
      spin:-side*(3+6*severity),pitch:0,tilt:0,bounces:0,wheel:s.wheel||0}
  }
  // Initial fall of the centre of mass until hands, then shoulder contact.
  f.contact=clamp((Math.sqrt(f.vy*f.vy+24*(.47+lift))+f.vy)/12,.18,.58)
  f.shoulder=f.contact+.125
  return f
}

// Separate along the shortest axis in each prop's local frame. Travelling
// along the face retains momentum. The hard deck rebounds more than clothes.
function slide(s,p,v,radius,above,dt,deck){
  const c=s.c
  let impact=0
  const bump=(nx,nz,d)=>{
    p.x+=nx*d;p.z+=nz*d
    const speed=-(nx*v.vx+nz*v.vz)
    if(speed<=0)return
    impact=max(speed,impact)
    const impulse=speed*(deck?1.49:1.09)
    v.vx+=nx*impulse;v.vz+=nz*impulse
  }
  const box=(x,z,w,l,a,b)=>{
    const u=(p.x-x)*b-(p.z-z)*a,h=(p.z-z)*b+(p.x-x)*a
    const dw=w-abs(u),dl=l-abs(h)
    if(dw<=0||dl<=0)return
    if(dw<dl)bump(b*(sign(u)||1),-a*(sign(u)||1),dw)
    else bump(a*(sign(h)||1),b*(sign(h)||1),dl)
  }
  const ox=p.x,oz=p.z
  p.x+=v.vx*dt;p.z+=v.vz*dt
  // Sweep up steep transitions rather than teleporting to the deck.
  const floor=groundY(c,ox,oz)
  if(groundY(c,p.x,p.z)-floor>above+.20){
    let lo=0,hi=dt
    for(let j=0;j<7;j++){
      const t=.5*(lo+hi)
      if(groundY(c,ox+v.vx*t,oz+v.vz*t)-floor>above+.20)hi=t
      else lo=t
    }
    p.x=ox+v.vx*lo;p.z=oz+v.vz*lo
  }
  v.support=0
  for(const o of s.blocks)box(o.x,o.z,o.hw+1.46,o.hl+1.46,0,1)
  for(const o of s.obs){
    if(o.type!=='rail'&&o.type!=='ramp')continue
    const x=p.x-o.x,z=p.z-o.z
    if(abs(x)+abs(z)>o.length+2*o.r+2)continue
    const w=o.type==='rail'?(o.ledge?.625:.085):o.r
    const top=o.type==='rail'?.71:panel(o,x*o.sin+z*o.cos)+
      (s.trucks?groundY(c,o.x,o.z)-groundY(c,p.x,p.z):0)
    if(abs(x*o.cos-z*o.sin)<=w&&abs(x*o.sin+z*o.cos)<=o.length*.5){
      v.support=max(v.support,top)
    }
    if(above+.04>=top)continue
    // A fall off the lip or trucks may already start above the collider.
    // Let it clear the supporting surface before its side becomes solid.
    if(abs((ox-o.x)*o.cos-(oz-o.z)*o.sin)<w+radius-1e-5&&
       abs((oz-o.z)*o.cos+(ox-o.x)*o.sin)<o.length*.5+radius-1e-5)continue
    box(o.x,o.z,w+radius,o.length*.5+radius,o.sin,o.cos)
  }
  if(s.lines&&above<.67){
    const rim=closestRim(p.x,p.z,0,radius+.085,[freightRail])
    if(rim){
      const q=onCurve(rim.line,rim.at),dx=ox-q.x,dz=oz-q.z,l=hypot(dx,dz)
      if(l>radius+.084)bump(dx/l,dz/l,radius+.085-((p.x-q.x)*dx+(p.z-q.z)*dz)/l)
    }
  }
  const x=abs(p.x)-c.w+3.04,z=abs(p.z)-c.length/2+3.04
  if(x>0)bump(-sign(p.x),0,x)
  if(z>0)bump(0,-sign(p.z),z)
  return impact
}

function boardStep(s,f,dt){
  const b=f.deck
  const h=max(0,b.y-groundY(s.c,b.x,b.z))
  const impact=slide(s,b,b,.18,h,dt,true)
  const floor=groundY(s.c,b.x,b.z)+b.support
  b.vy-=18*dt;b.y+=b.vy*dt
  let bang=impact
  if(b.y<=floor){
    b.y=floor
    if(b.vy< -1){
      bang=max(bang,-b.vy);b.bounces++
      b.vy*=-.42;b.spin*=-.63
    }else b.vy=0
    const friction=exp(-dt*2.6)
    b.vx*=friction;b.vz*=friction;b.spin*=friction
  }
  if(impact>1)b.spin*=-.64
  if(bang>1.25)s.events.push({kind:'clatter',force:clamp(bang/5)})
  b.yaw+=b.spin*dt
  const lift=clamp((b.y-floor)*2.1)
  b.tilt=f.side*lift*.72*sin(f.age*12)
  b.pitch=lift*.68*sin(f.age*7)
  b.wheel+=dt*hypot(b.vx,b.vz)/.037
  // Bring the loose board under the trailing foot as the skater stands.
  const left=f.duration-f.age
  if(left<.62){
    const u=1-smooth(max(0,left-.04)/.58)
    const k=1-(1-u)**(dt*14)
    b.x=mix(b.x,s.x,k);b.z=mix(b.z,s.z,k)
    b.vx*=1-k;b.vz*=1-k;b.y=mix(b.y,groundY(s.c,b.x,b.z)+f.lift,k)
    b.yaw+=atan2(sin(s.heading-b.yaw),cos(s.heading-b.yaw))*k
    b.tilt*=1-k;b.pitch*=1-k
  }
}

function scrape(s,f){
  if(!s.dynamics.blood||f.lift>.06||!f.hit||f.speed<12||f.severity<.58||
     f.braced&&f.speed<17||s.fall<.6||s.v<1.15)return
  if(!f.track){
    const list=s.dynamics.tracks
    list.push(f.track={time:s.t,side:f.side,points:[],strength:clamp((f.speed-10)/8)})
    if(list.length>4)list.shift()
  }
  const points=f.track.points,last=points.at(-1)
  if(last&&hypot(s.x-last.x,s.z-last.z)<.105)return
  const pressure=(f.braced?.28:1)*f.track.strength*clamp(s.v/6)
  points.push({x:s.x,z:s.z,size:pressure,angle:f.angle})
}

export function stepSpill(s,k,dt){
  const d=s.dynamics,f=d.spill
  if(canBrace(f)&&k.jump&&!k.spinSign){
    f.braced=true
    f.duration-=.23+.16*f.severity
    f.vx*=.83;f.vz*=.83
    s.events.push({kind:'brace',label:'Braced',detail:'Quicker recovery'})
  }
  f.age+=dt
  const left=s.fall=max(0,f.duration-f.age)
  const ground=groundY(s.c,s.x,s.z)
  const impact=slide(s,s,f,.23,f.lift,dt,false)
  const rise=groundY(s.c,s.x,s.z)-ground
  f.vy-=17*dt;f.lift=max(f.support,f.lift+f.vy*dt-rise)
  if(f.lift===f.support)f.vy=0
  if(f.turn)s.heading=f.entry+f.turn*smooth((f.age-.3)/(f.duration-.33))
  if(!f.slap&&f.age>=f.contact){
    f.slap=true;s.events.push({kind:'slap',force:f.severity})
  }
  if(!f.hit&&f.age>=f.shoulder&&f.lift-f.support<.09){
    f.hit=true
    f.spin=f.side*(f.braced?3:1.5+f.severity*5.9)
    f.lastBang=f.age
    s.events.push({kind:'thud',force:f.severity*(f.braced?.48:1)})
  }
  if(impact>2.4&&f.age-f.lastBang>.13){
    f.lastBang=f.age;f.spin-=sign(f.spin||f.side)*impact*.6
    s.events.push({kind:'thud',force:clamp(impact/10)})
  }
  // Damped shoulder roll with a travel stop. A timed tuck absorbs energy
  // sooner and starts the push to standing earlier.
  const target=f.hit&&left>.67?f.side*(f.braced?.41:.18+.85*f.severity):0
  f.spin+=dt*(76*(target-f.roll)-12*f.spin)
  f.roll=clamp(f.roll+dt*f.spin,-1.21,1.21)
  const speed=hypot(f.vx,f.vz)
  const drag=f.lift-f.support>.04?.25:f.hit?(f.braced?15.5:9.4):f.slap?6:2.4
  const v=clamp(speed-dt*drag-10*rise/max(speed,1),0,21)
  const friction=speed>0?v/speed:0
  f.vx*=friction;f.vz*=friction
  s.v=v
  scrape(s,f)
  boardStep(s,f,dt)
  if(!left){
    s.flow.approach=f.lift
    s.v=clamp(s.v+(f.braced?4.8:2.2),2,8)
    s.departed=s.t
    d.spill=null
  }
}

// Render parameters are shared by the two detailed skins and the 2D rider.
export function fallPose(f){
  const left=f.duration-f.age
  const reach=mix(f.reach*.48,1,smooth(f.age/(f.contact*.69)))
  const drop=smooth(f.age/f.contact)
  const load=smooth((f.age-f.contact)/.145)
  const rise=smooth((.62-left)/.58)
  const up=smooth((.45-left)/.43)
  const roll=f.roll*(1-rise)
  const kick=max(0,f.age-f.contact)
  const scissor=f.severity*exp(-kick*3.2)*sin(kick*12)*(f.braced?.54:1)
  const pose={side:f.side,reach:reach*(1-up),drop:drop*(1-rise),load:load*(1-rise),roll,scissor,
    tuck:smooth((.62-left)/.26)*(1-up),
    bounce:.064*f.severity*sin(PI*clamp((f.age-f.shoulder)/.22))}
  if(f.reel){
    pose.reel=f.reel
    for(const k of ['drop','load','reach'])pose[k]=mix(pose[k],1,f.reel.weight)
    for(const k of ['scissor','roll','tuck','bounce'])pose[k]*=1-f.reel.weight
  }
  return pose
}
