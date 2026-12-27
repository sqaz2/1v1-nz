import {rand} from './tour.mjs'
import {path} from './scenery.mjs'
const {floor,max}=Math
// Material detail is seeded by world tile. It follows the surface through
// turns and changes of camera height without per-frame random flicker.
export function surface(g,s,P,W,H,far=23){
  const snow=s.c.gear==='snow',dirt=s.c.dirt||s.c.map===4
  const shadow=snow?'#28639f33':dirt?'#48200b73':'#0c162f63'
  const glow=snow?'#ffffffbb':dirt?'#ffc78190':'#fff7e44d'
  const size=4,rad=s.c.town?5:4,tx=floor(s.x/size),tz=floor(s.z/size)
  for(let i=tx-rad;i<=tx+rad;i++){
    for(let j=s.c.town?tz-rad:tz-1;j<=tz+5;j++){
      let x=i*size,z=j*size
      let [u,v,k,d]=P(x+2,z+2)
      d=d??(z+2-s.z+6)
      if(d<0||d>far||u< -k*3.3||u>W+k*3.3||v>H+k*2)continue
      let rng=rand((i*73856093)^(j*19349663)^s.c.seed)
      const n=d<10?16:d<16?9:4
      for(let h=0;h<n;h++){
        let a=x+size*rng(),b=z+size*rng(),f=.012+rng()**3*(h<3?.19:.07)
        let pt=P(a,b)
        if(pt[0]<-40||pt[0]>W+40||pt[1]>H+30||pt[3]<.2)continue
        let L=f*(snow?5.8:1.76)
        let A=P(a+f,b+L),B=P(a-f*.53,b+L*.59)
        path(g,h%2?shadow:glow,[pt,A,B])
        if(dirt&&h<4)path(g,'#f8c08273',[A,B,P(a+f*.27,b+L*1.14)])
      }
    }
  }
}
export function halo(g,x,y,r,color){
  if(r<=0)return
  let bloom=g.createRadialGradient(x,y,0,x,y,r)
  bloom.addColorStop(0,color+'aa')
  bloom.addColorStop(.24,color+'45')
  bloom.addColorStop(1,color+'00')
  g.fillStyle=bloom;g.fillRect(x-r,y-r,r*2,r*2)
}
export function lightPass(g,W,H,s,x,day){
  let warm=s.c.map===1||s.c.map===3||[1,5,6,16].includes(s.id)
  let sun=warm?'#ffd38a':day?'#fff5d3':'#bf78ff'
  if(x>-W*.3&&x<W*1.3){
    g.globalAlpha=warm?.58:.33
    halo(g,x,H*.17,H*.44,sun)
    if(day){
      let ray=g.createLinearGradient(0,H*.14,0,H*.85)
      ray.addColorStop(0,sun+'4e');ray.addColorStop(1,sun+'00')
      for(let j of [0,.24,.61]){
        let a=x-H*j*.42
        path(g,ray,[[a,H*.035],[a+H*.05,H*.035],[a-H*(1+j),H*.9],[a-H*(1.52+j),H*.9]])
      }
    }
    g.globalAlpha=1
  }
}
// Sparks start at the contact point and recede along the tangent of the rail.
export function sparks(g,x,y,k,t){
  const rng=rand(95)
  g.lineCap='round'
  for(let i=0;i<16;i++){
    const f=(t*3.4+rng())%1,dx=(rng()-.5)*.97,dy=.08+rng()*.34
    const curve=q=>y+k*q*(q*.62-dy)
    let a=max(0,f-.145)
    g.strokeStyle=i%3?'#fff9ad':'#ff7920'
    g.lineWidth=max(1,k*.023*(1-f))
    g.beginPath();g.moveTo(x+dx*k*a,curve(a));g.lineTo(x+dx*k*f,curve(f));g.stroke()
  }
  g.lineCap='butt'
}
export function softShadow(g,x,y,k,air,angle=0){
  g.save()
  g.translate(x,y);g.rotate(angle);g.scale(k,k*.22)
  const shade=g.createRadialGradient(0,0,0,0,0,1.3)
  shade.addColorStop(0,'#05142fb0');shade.addColorStop(.4,'#09183188');shade.addColorStop(1,'#02122500')
  g.globalAlpha*=.86/(1+air*.58)
  g.fillStyle=shade;g.fillRect(-1.3,-1.3,2.6,2.6)
  g.restore()
}
