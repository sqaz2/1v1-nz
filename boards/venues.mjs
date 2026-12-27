// Original structures and set dressing for the three long skate sessions.
// All rideable transitions use the same profile as the simulation.
import {bowl,platform,rims,groundY} from './lines.mjs'
import {ASPHALT,WEAR,GRIT,METAL,WALL,ART,SHUTTER,STATIC,CHROME,EMIT,PAVING,BRICK,WINDOWS,tint} from './mesh.mjs'
const {sin,cos,abs,PI,ceil,floor,hypot,max,min}=Math
const iron=0x303640,concrete=0xbeb5a6,paint=0xe09930,white=0xf0eee0,beam=0x973e25
const both=[-1,1]
export function mural(m,x,y,z,w,h,id=0){
  m.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0x969696,ART|EMIT|STATIC,.995,.491,[0,0,-1],.002,.005+id*.5)
}
function strip(m,x,z,w,d,color,mat=0,y=.012){
  m.quad([x-w*.5,y,z-d*.5],[x+w*.5,y,z-d*.5],[x+w*.5,y,z+d*.5],[x-w*.5,y,z+d*.5],color,STATIC|mat,w/3.5,d/3.5)
}
function poolMesh(m,model,inside){
  const {v,i}=model,base=m.n
  for(let [x,y,z] of v){
    const wall=inside&&y> -2.4
    const color=!inside?0xb6b0a4:y>-.45?0x48a19e:wall?0x99bdc3:0xaaa79d
    m.vertex(x,y,z,0,1,0,x/5,(z+y*.68)/5,color,PAVING|STATIC)
  }
  for(let k=0;k<i.length;k+=3)m.tri(base+i[k],base+i[k+1],base+i[k+2])
}
function ring(m,line,visible){
  for(const e of line.edges){
    if(!visible(e.x,e.z,e.d+2))continue
    const x=e.x,z=e.z,u=x+e.sin*e.d,v=z+e.cos*e.d
    m.rod([x,.036,z],[u,.036,v],.076,0xbcd8dc,CHROME,6)
    m.quad([x,.008,z],[u,.008,v],[u+e.cos*.24,.012,v-e.sin*.24],[x+e.cos*.24,.012,z-e.sin*.24],0x0acbd2,STATIC|EMIT)
  }
}
function pools(m,s,visible){
  poolMesh(m,platform,false);poolMesh(m,bowl,true)
  for(let line of rims)ring(m,line,visible)
  for(let j of both){
    strip(m,52*j,0,12,168,0x555659,ASPHALT)
    for(let x of [33,45,56])strip(m,j*x,0,.14,168,x===33?white:paint,WEAR,.024)
    for(let z=-80;z<82;z+=7){
      strip(m,j*55,z,3.9,.111,white,WEAR,.021)
      strip(m,j*52,z,.12,3,white,WEAR,.021)
    }
    for(let x of [-23,23]){
      strip(m,x,j*64,11,35,0x83807a,WEAR)
      strip(m,x-5.5,j*64,.14,35,paint)
      strip(m,x+5.5,j*64,.14,35,white)
    }
  }
  for(let x=-60;x<62;x+=6)for(let z of [-73,-66,59,73])strip(m,x,z,5.97,.026,0x766f63)
}
function profile(m,s,visible){
  const {c}=s,works=c.map===11
  const marks=works?[0,7,14,21,28,33,35,36,37,38,39,40,40.5,41,41.25,41.5,44]:[0,6,11.97,12.1,13,14,16,18,20,22,24,26,27,28,34,41,44,46,48,49,50,50.5,51,53]
  const zs=works?[0,10,20,30,40,50,60,64,66,68,70,71,72,73,73.4,74,76]:[0,12,24,36,48,60,72,84,96,108,120,123]
  const xs=[...marks.slice(1).reverse().map(v=>-v),...marks],rows=[...zs.slice(1).reverse().map(v=>-v),...zs]
  for(let i=1;i<xs.length;i++){
    const x=xs[i-1],u=xs[i],a=abs(x+u)/2
    for(let k=1;k<rows.length;k++){
      const z=rows[k-1],v=rows[k]
      if(!visible((x+u)/2,(z+v)/2,10))continue
      const high=groundY(c,(x+u)/2,(z+v)/2),lane=works?a>21&&a<28:a>28
      const material=lane?(works?WEAR:ASPHALT):PAVING
      const col=works?high>1.8?0xd47428:lane?0x695643:high>.05?0xbfa985:0xaaa298:a>12&&a<12.2?0xeda825:lane?0x74716f:high>.2?0xbab09b:0xb2aaa2
      const j=m.n
      for(let [p,q] of [[x,z],[u,z],[u,v],[x,v]]){
        const y=groundY(c,p,q)
        const nx=(groundY(c,p-.2,q)-groundY(c,p+.2,q))/.4
        const nz=(groundY(c,p,q-.2)-groundY(c,p,q+.2))/.4
        const l=hypot(nx,1,nz)
        m.vertex(p,y,q,nx/l,1/l,nz/l,(p+y*.24)/4.8,(q+y*.32)/4.8,col,material|STATIC)
      }
      m.join(j,j+1,j+2,j+3)
    }
  }
  for(let j of both){
    const stop=works?63:122
    for(let x of works?[8,14,20]:[8,11])strip(m,j*x,0,.13,stop*2,paint,WEAR)
    for(let z=-stop;z<stop;z+=5){
      strip(m,6.7*j,z,.105,2.7,white,WEAR)
      strip(m,works?0:3*j,z,works?62:6,.031,iron)
      if(!works)strip(m,33*j,z,.16,3.1,paint,0,4.431)
    }
    if(!works){
      strip(m,j*10.3,0,.78,244,0x394c54,ASPHALT)
      strip(m,j*9.85,0,.09,244,white)
      for(let k=-118;k<120;k+=8)strip(m,44*j,k,.1,7.9,white,WEAR,4.44)
    }
  }
}
function girder(m,x,y,z,w,h,depth,col){
  m.box(x,y,z,w,h,depth,col,METAL,7)
  for(let j of both)m.box(x,y+j*h*.52,z,w+.07,.11,depth+.27,iron)
}
function brace(m,x,y,z,w,h,d,col){
  const angle=Math.atan2(h,w)
  m.push(x,y,z,0,0,angle)
  m.box(0,0,0,hypot(w,h),d,d,col)
  m.pop()
}
function span(m,w,z,h,industrial){
  const n=industrial?8:12,dx=2*w/n
  for(let j of both){
    const t=j*(industrial?1.6:3.35)
    girder(m,0,h,z+t,w*2,.84,.34,beam)
    girder(m,0,h+(industrial?2.38:3.84),z+t,w*2,.27,.31,iron)
    for(let k=0;k<n;k++){
      let x=-w+k*dx,high=industrial?2.38:3.84
      brace(m,x+dx/2,h+high/2,z+t,dx,k%2?high:-high,.28,industrial?0x87412c:iron)
      if(!industrial)m.box(x,h+high/2,z+t,.22,high,.23,0x512f27)
    }
  }
}
function train(m,z,y,t){
  const shift=((t*7.8+36)%270)-135
  for(let j=0;j<8;j++){
    const x=shift+j*15.2-52
    if(abs(x)>94)continue
    m.box(x,y+1.74,z,14.5,3.15,4,j%2?0x9a3221:0x635b51,METAL,4)
    m.box(x,y,z,15.18,.55,4.34,iron)
    m.box(x,y+3.38,z,14.55,.142,4.08,0x70695f)
    for(let a of both){
      m.box(x+5.8*a,y-.19,z,2.19,1.11,3.95,iron)
      m.box(x+4.61*a,y+1.71,z-2.02,.79,1.9,.12,0xb87a38)
    }
  }
}
function overpass(m,s,z,h,t,railway){
  const w=s.c.w+12
  m.box(0,h+.53,z,w*2,.65,railway?7.6:15.8,0x958f85,WALL,5)
  if(railway){span(m,w,z,h,false);train(m,z,h+1.4,t)}
  else for(let i of [-7,-4,0,4,7])girder(m,0,h-.56,z+i,w*2,1.45,.55,0x99806e)
  for(let j of both){
    const x=(s.c.w+1.04)*j
    m.box(x,h/2,z,3,h,12,0x928474,WALL,3)
    m.box(x,h-1.8,z,5,1.47,14,0xa19b89,WALL,3)
    for(let v of both)m.box(x-1.48*j,2.12,z+v*5.4,.21,4.12,.4,paint)
    m.box(0,h+1.61,z+j*(railway?3.79:7.77),w*2,1.57,.29,0x8f8e83,WALL,3)
    for(let x of [-33,-11,11,33]){
      m.box(x,h-.79,z+j*2.1,4.5,.35,.81,iron)
      m.box(x,h-1,z+j*2.1,4.3,.12,.78,0xffe7bd,EMIT)
    }
  }
}
function lamps(m,x,y,z,angle){
  m.push(x,y,z,angle)
  m.rod([0,0,0],[0,11,0],.143,iron,0,7,.093)
  m.box(0,10.66,0,2.18,1.33,.31,iron)
  for(let j of both)for(let k of [-.71,0,.71])m.box(k,10.65+j*.31,-.2,.55,.47,.14,0xffead3,EMIT)
  m.pop()
}
function wall(m,half,y,h,variant,industrial){
  const count=ceil(half*2/16),w=half*2/count
  for(let i=0;i<count;i++){
    const x=-half+(i+.5)*w
    const color=industrial?0x9c6048:0xa69f95
    m.quad([x-w*.5,y,0],[x+w*.5,y,0],[x+w*.5,y+h,0],[x-w*.5,y+h,0],color,industrial?BRICK:WALL,w/4,h/4,[0,0,-1])
    m.box(x-w*.5,y+h/2,-.32,.55,h,.66,industrial?iron:0x80766b,industrial?METAL:WALL,3.8)
    if(industrial){
      m.quad([x-w*.43,10.1,-.21],[x+w*.43,10.1,-.21],[x+w*.43,15.6,-.21],[x-w*.43,15.6,-.21],0xe7edfa,WINDOWS|EMIT,2,1)
      m.box(x,10,-.41,w,.2,.56,iron)
      m.box(x,6.37,-.21,w,.121,.39,paint)
    }
    if((i+variant)%3===0){
      m.quad([x-w*.32,y,-.18],[x+w*.32,y,-.18],[x+w*.32,y+4.75,-.18],[x-w*.32,y+4.75,-.18],0x7e8c9a,SHUTTER,1,1,[0,0,-1])
      m.box(x,y+4.87,-.3,w*.68,.24,.6,iron)
      for(let j of both)m.box(x+j*w*.35,y+1.06,-.3,.31,2.3,.5,paint)
    }else if((i+variant)%4!==2)mural(m,x,y+.32,-.24,w-.96,min(h-.68,7.45),i%2)
  }
  m.box(0,y+h,-.16,half*2,.21,.69,iron)
  m.box(0,y+.12,-.2,half*2,.26,.43,0x423d3b)
}
function hall(m,s,visible,eyeX,eyeZ){
  const w=s.c.w,l=s.c.length*.5
  for(let j of both){
    if(j*eyeX<w-.85){
      m.push(j*w,0,0,j*PI/2)
      wall(m,l,1.51,18,1+j,true)
      m.pop()
    }
    if(j*eyeZ<l-.85){
      m.push(0,0,j*l,j>0?0:PI)
      wall(m,w,1.51,18,2+j,true)
      m.pop()
    }
  }
  for(let z=-72;z<=72;z+=18){
    if(!visible(0,z,w+4))continue
    span(m,w,z,13.3,true)
    for(let j of both){
      if(j*eyeX>41)continue
      m.box(j*42,9,z,.77,18,.97,iron)
      m.box(j*41.56,5.3,z,.21,6.4,1.4,paint)
    }
    for(let x of [-30,-10,10,30]){
      m.box(x,12.88,z,5.61,.39,1.97,iron)
      m.box(x,12.6,z,5.17,.21,1.69,0xfff1cc,EMIT)
    }
  }
  for(let x=-44;x<44;x+=8){
    m.quad([x,17.8,-l],[x+8,17.8,-l],[x+8,17.8,l],[x,17.8,l],abs(x)<6?0xffecd3:0x6e6460,abs(x)<6?EMIT|STATIC:METAL|STATIC,1,l/3,[0,-1,0])
    m.box(x,17.22,0,.23,.84,2*l,iron)
  }
  for(let j of both)for(let r=0;r<3;r++)m.rod([j*(32+r),11.9,-l],[j*(32+r),11.9,l],.18+r*.064,r===1?0x8e301c:0x697784,CHROME,8)
}
function yard(m,s,visible,t,eyeX,eyeZ){
  const w=s.c.w,l=s.c.length/2,canal=s.c.map===12
  const top=canal?4.4:0
  for(let j of both){
    if(j*eyeX<w-.85){
      m.push(w*j,0,0,j*PI/2)
      wall(m,l,top,canal?8.2:5.77,j+2,false)
      m.pop()
    }
    if(j*eyeZ<l-.85){
      m.push(0,0,l*j,j>0?0:PI)
      wall(m,w,0,canal?8.53:4.9,j+1,false)
      m.pop()
    }
    for(let z=-l+8;z<l;z+=23){
      if(!visible(j*w,z,24))continue
      lamps(m,j*(w+1),top,z,j*PI/2)
      const h=top+9+abs(sin(z*53))*14
      m.box(j*(w+17),h/2,z,22,h,18,canal?0x8c7363:0x826059,z%2?BRICK:WALL,4)
      m.box(j*(w+17),h,z,22.4,.55,19,iron)
      m.box(j*(w+17),h+1,z,6,3,8,0x576066,SHUTTER)
    }
  }
  if(!canal)overpass(m,s,-8,10.2,t,true)
  else for(let z of [-58,17,80])overpass(m,s,z,15.4,t,false)
}
export function venue(m,s,visible,t,eyeX=0,eyeZ=0){
  if(s.c.map===10)pools(m,s,visible)
  else profile(m,s,visible)
  if(s.c.map===11)hall(m,s,visible,eyeX,eyeZ)
  else yard(m,s,visible,t,eyeX,eyeZ)
}
