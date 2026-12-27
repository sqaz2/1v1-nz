// Streetline ride5. Distances in metres. A kicker has two rolling faces,
// solid ends and a narrow strip of metal across the top. Keep that strip
// out of the ordinary rail magnet on the street below it.
import {groundY} from './lines.mjs'
import {panel} from './contact.mjs'
const {sin,cos,abs,max,min,hypot,atan2,sign,PI,sqrt,exp}=Math
const clamp=(x,lo=0,hi=1)=>min(hi,max(lo,x))
export const capHeight=1.316
const caps=new WeakMap()
export function coping(o){
  if(!caps.has(o))caps.set(o,{type:'rail',crest:true,x:o.x,z:o.z,
    sin:o.cos,cos:-o.sin,a:o.a+PI/2,length:2*o.r,r:.085})
  return caps.get(o)
}
export function trucks(){
  return {face:null,landed:null,grade:0,grace:0,drop:false,manual:false,load:0,rate:0}
}
function catches(s,o,along,across,forward,when){
  const assist=s.trucks.manual
  return abs(along)<(assist?.49:.32)&&abs(forward)<(assist?.59:.34)&&
    s.v>3&&when-s.departed>.28&&o.r-across*sign(sin(s.heading-o.a))>.31
}
export function resetSupport(s){
  const t=s.trucks
  t.face=t.landed=null;t.grade=t.grace=0;t.drop=false
}
// Match the mesh transform, including ramps raised on a harbour deck.
// Sample along the wheelbase so the deck can bank across a sideways slope.
export function faceAt(s,x=s.x,z=s.z,heading=s.heading){
  let best=null
  for(const o of s.obs){
    if(o.type!=='ramp')continue
    const dx=x-o.x,dz=z-o.z
    const across=dx*o.cos-dz*o.sin
    if(abs(across)>o.r)continue
    const along=dx*o.sin+dz*o.cos
    if(abs(along)>o.length*.5)continue
    const base=groundY(s.c,o.x,o.z)-groundY(s.c,x,z)
    const h=base+(abs(along)<.0675?capHeight:panel(o,along))
    if(h<=0||best&&h<=best.h)continue
    const a=heading-o.a,forward=cos(a),side=-sin(a)
    const slope=(panel(o,along+.28)-panel(o,along-.28))/.56
    best={o,h,along,across,base,forward,grade:slope*forward,bank:slope*side}
  }
  return best
}
// A side approach needs a little more air than an ordinary flat ollie.
// Look at the actual line of travel. Do not pull the rider towards a ramp.
export function sidePop(s){
  const heading=s.heading+s.flow.slip
  if(s.v<2)return 0
  for(const o of s.obs){
    if(o.type!=='ramp')continue
    const x=s.x-o.x,z=s.z-o.z,u=x*o.cos-z*o.sin
    if(abs(u)<o.r||abs(u)>o.r+s.v*.68)continue
    const a=heading-o.a,du=sin(a)
    if(du*u>=0||abs(du)<.25)continue
    const d=(abs(u)-o.r)/abs(du)
    if(d>s.v*.68)continue
    const v=x*o.sin+z*o.cos+d*cos(a)
    if(abs(v)>o.length*.5)continue
    const rise=groundY(s.c,o.x,o.z)-groundY(s.c,s.x,s.z)
    const height=rise+panel(o,v)
    // Clear the near truck at the side plane and keep enough headroom
    // for the rear wheels. Very late jumps still meet a solid wall.
    const crossing=max(.12,(abs(u)-o.r-.235)/(abs(du)*s.v))
    const impulse=(height+.038)/crossing+11*crossing
    // The raised quay can sit several metres above the takeoff. Retain
    // the upward component of a bank jump without raising the flat limit.
    const run=s.v*.08,up=groundY(s.c,s.x+sin(heading)*run,s.z+cos(heading)*run)-groundY(s.c,s.x,s.z)
    const bank=rise>.15?clamp(up/.08,0,6.6):0
    return clamp(max(impulse,sqrt(44*max(0,height+.33))),7.28,9.12+bank)
  }
  return 0
}
// Predict contact in the ramp's frame. Skip the space above the highest
// point and check only the short descent inside the width of the deck.
// Jump buffering, touch labels and the trick planner share this clock.
export function rampTime(s,flat){
  const g=s.flow.gravity,heading=s.heading+s.flow.slip
  const y=s.air+groundY(s.c,s.x,s.z)
  let best=flat
  if(s.c.map>=11){
    // A falling bank can extend the flight past the flat-ground root.
    const dx=s.v*sin(heading),dz=s.v*cos(heading)
    while(best<flat+.85&&y+s.vy*best-.5*g*best*best>groundY(s.c,s.x+dx*best,s.z+dz*best)+.001)best+=1/90
  }
  for(const o of s.obs){
    if(o.type!=='ramp')continue
    const x=s.x-o.x,z=s.z-o.z
    if(abs(x)>o.r+o.length/2+s.v*best||abs(z)>o.r+o.length/2+s.v*best)continue
    const a=heading-o.a,du=s.v*sin(a),dv=s.v*cos(a)
    const u=x*o.cos-z*o.sin,v=x*o.sin+z*o.cos
    if(abs(u)>o.r+abs(du)*best||abs(v)>o.length/2+abs(dv)*best)continue
    const h=y-groundY(s.c,o.x,o.z)
    const first=max(0,(s.vy+sqrt(max(0,s.vy*s.vy+2*g*(h-capHeight))))/g)
    const forward=cos(s.heading-o.a)
    for(let t=first;t<best;t+=1/90){
      const across=u+du*t,along=v+dv*t
      if(abs(across)>o.r||abs(along)>o.length/2)continue
      const cap=abs(along)<.0675||catches(s,o,along,across,forward,s.t+t)
      const top=cap?capHeight:panel(o,along)
      if(h+s.vy*t-.5*g*t*t<=top+1e-6){best=t;break}
    }
  }
  return best
}
// Rolling off an edge carries the board along the tangent instead of
// interpolating its height to zero or triggering a free kicker launch.
export function support(s,ox,oz){
  const t=s.trucks,prev=t.face
  const face=faceAt(s)
  const old=prev?prev.h+groundY(s.c,ox,oz)-groundY(s.c,s.x,s.z):0
  if(prev&&old>(face?.h||0)+.12){
    const vy=s.v*t.grade/hypot(1,t.grade)
    s.v/=hypot(1,t.grade)
    resetSupport(s)
    t.drop=true;t.grace=.122
    return {height:old,vy}
  }
  if(prev?.o!==face?.o)t.landed=null
  t.face=face;t.grade=face?.grade||0
  return null
}
// A descending board may touch either face, the metal top or the floor.
// A parallel landing can grind the cap in either direction. A jump across
// the crest has its own trajectory and is never fired a second time.
export function touchdown(s){
  const t=s.trucks,face=faceAt(s)
  if(!face)return null
  const {o,base,along,across,forward,grade}=face
  const edge=s.vy<0&&catches(s,o,along,across,forward,s.t)
  const height=edge?base+capHeight:face.h
  if(s.air>height||s.vy>=s.v*grade&&s.vy>=0)return null
  const down=max(0,s.v*grade-s.vy)/hypot(1,grade)
  // Project the incoming velocity onto a downhill surface. The rider
  // absorbs the normal component with their knees rather than rebounding.
  if(!edge&&grade<0){
    const tangent=(s.v+s.vy*grade)/hypot(1,grade)
    s.v=clamp(s.v+clamp((tangent-s.v)*.55,0,2.5),0,23)
  }
  t.landed=o;t.face=face;t.grade=grade;t.grace=0;t.drop=false
  s.flow.approach=height
  s.air=0
  return {down,edge:edge?coping(o):null}
}
export function lipAllowed(s,o,along,alignment){
  const t=s.trucks
  if(!t)return true
  return !s.dynamics.wall&&t.face?.o===o&&t.landed!==o&&abs(alignment)>.46&&
    s.landingTime!==s.t&&abs(along)<.34
}
// Board attitude leads the wheels into contact. One damped suspension
// impulse is shared by the knees and follow camera, even at low frame rates.
export function settle(s,dt){
  const t=s.trucks,f=s.flow
  if(s.rail||s.fall||s.stall){
    resetSupport(s)
  }else if(s.air)t.face=null
  else{t.drop=false;t.grace=0}
  t.grace=max(0,t.grace-dt)
  let target=t.face,amount=target?1:0
  if(s.air&&s.vy<0&&!f.vert&&s.air<3.2){
    const d=s.v*.065,a=s.heading+f.slip
    target=faceAt(s,s.x+sin(a)*d,s.z+cos(a)*d)
    if(target)amount=clamp(1-(s.air-target.h)/max(.22,-s.vy*.134))
  }
  const pitch=target?-atan2(target.grade,1)*amount:0
  const bank=target?atan2(target.bank,1)*amount:0
  const ease=1-exp(-dt*(s.air?20:32))
  f.pitch+=clamp((pitch-f.pitch)*ease,-.057,.057)
  f.cross+=clamp((bank-f.cross)*ease,-.057,.057)
  if(s.landingTime===s.t&&!s.fall)t.rate+=s.impact*23
  t.rate+=(-360*t.load-31*t.rate)*dt
  t.load=clamp(t.load+t.rate*dt)
  f.load=t.load
}
