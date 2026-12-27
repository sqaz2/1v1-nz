// Ground contact strokes sampled along the actual slide, then broken into
// three tapering lines. Both renderers consume the same world coordinates.
import {groundY} from './lines.mjs'
import {STATIC} from './mesh.mjs'
const {min,max,sin,cos,abs}=Math
function marks(s,draw){
  const d=s.dynamics
  if(!d?.blood)return
  for(const {points,side,time} of d.tracks){
    const fade=min(1,(time+15-s.t)/3)
    if(fade<=0||!points.length)continue
    const edge=(p,x,z=0)=>{
      const a=p.angle
      return [p.x+cos(a)*x+sin(a)*z,p.z-sin(a)*x+cos(a)*z]
    }
    for(let i=0;i<points.length;i++){
      const p=points[i],q=points[i-1]
      if(abs(s.x-p.x)+abs(s.z-p.z)>40)continue
      const r=p.size*fade
      if(q&&Math.hypot(q.x-p.x,q.z-p.z)<.45){
        for(let j=0;j<3;j++){
          if(j>0&&sin(i*.9+j*4)<-.68)continue
          const lane=k=>side*(.19-j*.093+.029*sin(k*.61+j)+.012*sin(k*1.25))
          const width=k=>(j?.016:.051)*points[k].size*fade*(1+.29*sin(k*1.48+j))
          const w=width(i),v=width(i-1)
          const a=lane(i),b=lane(i-1)
          draw([edge(q,b-v),edge(q,b+v),edge(p,a+w),edge(p,a-w)],
            j===0?0x81101b:j===1?0xbb1b23:0x63121a)
        }
      }
      // A few asymmetric droplets on the first impact, then a light scatter.
      for(let j=0;j<(i===0?17:i%3===0?2:0);j++){
        const a=i*11+j*37,x=side*(.26+.37*sin(a)),z=.46*cos(a*1.4)
        const u=(.01+.019*abs(sin(a*.42)))*r
        draw([edge(p,x-u,z),edge(p,x-.21*u,z-u*1.16),edge(p,x+u,z),edge(p,x+.36*u,z+u*(1.5+sin(a)))],j%2?0x80121f:0xac1722)
      }
    }
  }
}
export function skidMesh(m,s){
  marks(s,(corners,color)=>{
    const [a,b,c,d]=corners.map(([x,z])=>[x,groundY(s.c,x,z)+.027,z])
    m.quad(a,b,c,d,color,STATIC)
  })
}
export function skidCanvas(g,s,P){
  marks(s,(corners,color)=>{
    const points=corners.map(p=>P(...p))
    if(points.some(p=>p[3]<.25))return
    g.beginPath()
    for(const [x,y] of points)g.lineTo(x,y)
    g.closePath()
    g.fillStyle='#'+color.toString(16);g.fill()
  })
}
