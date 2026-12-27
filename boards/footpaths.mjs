// Short return trips between shop doors, platforms and overlook stops.
// The crowd is cosmetic. Solving a walk from the clock keeps retries stable
// and avoids storing animation state in the physics or a challenge tape.
const {abs,sin,cos,hypot,PI,min,max}=Math
const smooth=t=>t<=0?0:t>=1?1:t*t*(3-2*t)
const colours=[0x508883,0x945a28,0x767184,0x804449,0x244361,0x655d30,0x226d76]
const paths=[]
function path(x,z,u,v,port=false){
  const i=paths.length,d=hypot(u-x,v-z),pace=1.07+(i*17%9)*.073
  paths.push({x,z,u,v,i,d,pace,port,wait:1.9+(i*11%7)*.48,a:Math.atan2(u-x,v-z)})
}
for(const j of [-1,1]){
  for(const x of [11.14,54.13,77.4]){
    for(const z of [-94,0,94]){
      path(j*x,z-36,j*x,z+17)
      path(j*(x-.87),z+37,j*(x-.87),z-16)
    }
  }
  for(const z of [-130,-35,35,130])path(15*j,z,49*j,z+2)
  path(125*j,-124,125*j,-79,true)
  path(125*j,-12,125*j,34,true)
  path(125*j,52,125*j,128,true)
  path(9.18*j,-118,9.18*j,-72,true)
}
export function walkAt(p,s,t){
  const {x,z,u,v,d,i,pace,wait,a}=p,leg=d/pace
  const phase=(t+i*29.73)%(2*(leg+wait)),returning=phase>=leg+wait
  const elapsed=phase%(leg+wait),moving=min(1,elapsed/leg)
  const f=returning?1-moving:moving
  let px=x+(u-x)*f,pz=z+(v-z)*f
  const dx=px-s.x,dz=pz-s.z
  const across=dx*cos(s.heading)-dz*sin(s.heading)
  const along=dx*sin(s.heading)+dz*cos(s.heading)
  // Look ahead along the rider's path and yield toward the open pavement.
  const near=smooth((8.5-abs(along))/6)*smooth((2.45-abs(across))/1.5)
  const side=Math.sign(across||x||1)
  const dodge=side*near*1.22
  px+=cos(s.heading)*dodge;pz-=sin(s.heading)*dodge
  if(abs(x)<12)px=Math.sign(x)*min(11.44,max(9.02,abs(px)))
  const turn=smooth((elapsed-leg)/wait)
  const yaw=a+(returning?PI:0)+PI*turn
  return {x:px,z:pz,a:yaw,watch:near*Math.sign((s.x-px)*cos(yaw)-(s.z-pz)*sin(yaw))*.72,
    walk:max(near*.52,smooth(elapsed/.29)*smooth((leg-elapsed)/.38)),
    phase:elapsed*pace*4.85,tone:colours[i%colours.length],rig:i%2}
}
export function footTraffic(s,t,visible,limit){
  const list=[]
  for(const p of paths){
    if(p.port&&!s.port||abs(p.x-s.x)>94||abs(p.z-s.z)>132)continue
    const w=walkAt(p,s,t)
    if(!visible(w.x,w.z,2))continue
    w.distance=hypot(w.x-s.x,w.z-s.z)
    if(w.distance<53)list.push(w)
  }
  return list.sort((a,b)=>a.distance-b.distance).slice(0,limit)
}
