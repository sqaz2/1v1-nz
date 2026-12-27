// Streetline terrain. The imported pool is shared by the visual mesh, the
// height queries, the inset, and the rideable paths. See GodotSkate-LICENSE.txt.
import {heightsY} from './heights.mjs'
import {harbourY,bendPoints} from './breakwater.mjs'
import {pool,deck,loopA,loopB,loopC} from './bowl-data.mjs'

const {sin,cos,atan2,hypot,abs,max,min,floor}=Math
const wrap=(t,n)=>((t%n)+n)%n
function unpack([v,i]){
  return {v:v.map(p=>p.map(n=>n*.001)),i}
}
export const bowl=unpack(pool),platform=unpack(deck)
// Bin the contact triangles once. Never query the visual scene from a replay.
const bins=new Map(),bucket=(x,z)=>floor(x/3)*128+floor(z/3)
for(let i=0;i<bowl.i.length;i+=3){
  const [a,b,c]=bowl.i.slice(i,i+3).map(j=>bowl.v[j])
  const [x,y,z]=a,u=b[0]-x,v=b[2]-z,w=c[0]-x,h=c[2]-z,det=u*h-w*v
  if(abs(det)<.000001)continue
  const t=[x,y,z,h/det,-w/det,-v/det,u/det,b[1]-y,c[1]-y]
  for(let j=floor(min(x,b[0],c[0])/3);j<=floor(max(x,b[0],c[0])/3);j++){
    for(let k=floor(min(z,b[2],c[2])/3);k<=floor(max(z,b[2],c[2])/3);k++){
      let index=128*j+k
      if(!bins.has(index))bins.set(index,[])
      bins.get(index).push(t)
    }
  }
}
function poolY(x,z){
  const cell=bins.get(bucket(x,z))
  if(!cell)return 0
  for(let t of cell){
    let u=x-t[0],v=z-t[2],a=u*t[3]+v*t[4],b=u*t[5]+v*t[6]
    if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)return t[1]+a*t[7]+b*t[8]
  }
  return 0
}
// Distance along a directed polyline, with a signed velocity and wrapped
// distance on a closed path. Adapted from GodotSkate's player_grind.gd.
export function path(points,closed=true){
  let length=0,edges=[]
  for(let i=0;i<points.length-(closed?0:1);i++){
    const [x,z]=points[i],[u,v]=points[(i+1)%points.length]
    let d=hypot(u-x,v-z)
    if(!d)continue
    edges.push({x,z,sin:(u-x)/d,cos:(v-z)/d,at:length,d})
    length+=d
  }
  return {points,closed,edges,length,curve:true,type:'coping'}
}
export const freightRail={...path(bendPoints,false),spot:7,type:'rail'}
export const rims=[loopA,loopB,loopC].map(src=>path(src.map(([x,z])=>[x/1000,z/1000])))
export function onCurve(line,at){
  const t=line.closed?wrap(at,line.length):max(0,min(at,line.length))
  const a=line.edges
  let lo=0,hi=a.length-1
  while(lo<hi){const j=(lo+hi+1)>>1;if(a[j].at<=t)lo=j;else hi=j-1}
  const e=a[lo]
  return {x:e.x+e.sin*(t-e.at),z:e.z+e.cos*(t-e.at),direction:atan2(e.sin,e.cos)}
}
export function closestRim(x,z,heading,limit=1.15,paths=rims){
  const sx=sin(heading),sz=cos(heading)
  let result=null
  for(const line of paths)for(const e of line.edges){
    let u=x-e.x,v=z-e.z
    if(abs(u)>e.d+limit||abs(v)>e.d+limit)continue
    let d=max(0,min(e.d,u*e.sin+v*e.cos)),r=hypot(u-d*e.sin,v-d*e.cos)
    if(r>=limit)continue
    const alignment=e.sin*sx+e.cos*sz
    result={line,at:e.at+d,alignment,side:Math.sign(alignment)||1}
    limit=r
  }
  return result
}
export function stepCurve(s,dt){
  const line=s.rail
  const speed=max(s.v,5.4)
  s.railDist+=speed*dt
  const offset=s.pathOffset+speed*dt*s.railSign
  s.pathOffset=line.closed?wrap(offset,line.length):min(line.length,max(0,offset))
  const pos=onCurve(line,s.pathOffset)
  s.x=pos.x;s.z=pos.z
  let delta=pos.direction+(s.railSign<0?Math.PI:0)-s.heading
  const turn=atan2(sin(delta),cos(delta))*min(1,dt*21)
  // Keep the visible yaw continuous if a rider catches the coping while
  // still turning away from an obstacle. Velocity follows the rim as usual.
  if(s.dynamics&&s.flow.rebound>0)s.flow.grindYaw-=turn
  s.heading+=turn
  // Tight corners move the balance point further away from the centre.
  s.balance+=dt*(sin(delta)*1.3+sin(s.t*2.7)*.21+min(.58,s.railDist*.013)*s.railSign)
}
const rise=(d,r,h)=>d>=r?0:h*(1-Math.sqrt(max(0,1-Math.min(1,1-d/r)**2)))
export function groundY(c,x,z){
  switch(c.map){
    case 14:return heightsY(x,z)
    case 13:return harbourY(x,z)
    case 10:return poolY(x,z)
    case 11:{
      const a=rise(c.w-2.6-abs(x),8,3.7),b=rise(c.length/2-2.6-abs(z),9,3.6)
      return max(a,b)
    }
    case 12:{
      const d=abs(x),side=max(0,min(1,(d-12)/15))
      const bank=side*side*(3-2*side)*4.4
      return bank+rise(c.w-2.6-d,7,2.6)
    }
    default:return 0
  }
}
export function slope(c,x,z,yaw){
  const sx=sin(yaw)*.33,sz=cos(yaw)*.33
  const a=groundY(c,x+sx,z+sz)-groundY(c,x-sx,z-sz)
  const b=groundY(c,x+sz,z-sx)-groundY(c,x-sz,z+sx)
  return [atan2(-a,.66),atan2(b,.66)]
}
export const parkNames=['Trestle Bowls','Press Works','Storm Channel']
export const newParks=[
  {name:parkNames[0],sport:'Pool circuit',map:10,level:'Medium',limit:120,base:10.25,
   width:124,length:168,goal:[6200,16200,30500],edge:'#ef492b',
   tip:'Jump on the way up for high air. Hold lower left at the turquoise edge to grind. Jump again to drop back in.'},
  {name:parkNames[1],sport:'Indoor vert',map:11,level:'Hard',limit:120,base:11.1,
   width:88,length:152,goal:[8200,18500,34000],edge:'#edb925',
   tip:'Carry speed onto a quarter pipe. Brake near the lip to stall or jump off the transition for extra height.'},
  {name:parkNames[2],sport:'Bank transfers',map:12,level:'Expert',limit:120,base:12.1,
   width:106,length:246,goal:[9300,21400,37000],edge:'#ec6439',
   tip:'Use the high decks to reach the outer stars. Jump up the banks and connect the rails below the bridges.'}
]
export function streetObjects(map,{ramp,rail,pad,star}){
  const cross=Math.PI/2
  if(map===10){
    ramp(0,-59,0,true);rail(3,62,0,18)
    rail(-12,-55,.36,16);ramp(17,58)
    rail(38,2,-.16,28);rail(-39,-4,.25,22)
    star(4,-30);star(7,31);star(39,1);star(-39,-4);star(-17,60)
    for(let j of [-1,1]){
      ramp(41*j,45*j,cross,true);ramp(39*j,-32*j)
      rail(40*j,-57*j,cross,24);pad(50*j,26*j)
      pad(8*j,-65*j);rail(-12*j,70*j,cross,13)
    }
  }else if(map===11){
    ramp(0,-51);rail(3,-24,0,20);ramp(0,-3,0,true);rail(-3,24,0,19);ramp(0,51)
    for(let j of [-1,1]){
      rail(16*j,-39*j,-.23,23);rail(21*j,21*j,.19,27)
      ramp(19*j,-6*j,cross,true);ramp(24*j,48*j,0,true)
      rail(15*j,56*j,cross,15);pad(-11*j,55*j);pad(26*j,-35*j)
      star(24*j,46*j);star(16*j,-36*j)
    }
    star(0,-4)
  }else{
    ramp(0,-95,0,true);rail(3,-66,0,23);ramp(0,-38);rail(-3,-10,0,24)
    ramp(0,22,0,true);rail(-3,54,0,28);ramp(0,91,0,true)
    for(let j of [-1,1]){
      rail(7*j,27*j,0,20);pad(7*j,-88*j)
      for(let i of [-1,1]){
        ramp(36*j,i*86,0,true);rail(37*j,i*53,0,30)
        pad(35*j,i*106);rail(35*j,i*16,.13*j,23)
      }
      ramp(37*j,0,cross);star(36*j,-55*j);star(35*j,87*j)
    }
    star(0,22)
  }
}
