import {footTraffic} from './footpaths.mjs'
// Breakwater. Road paint, surfacing and contact geometry share district metres.
import {heightsY,roofStops} from './heights.mjs'
import {quay} from './quay.mjs'
import {harbourY,spots,has,traffic,bendPoints} from './breakwater.mjs'
import {pedestrian} from './skinner.mjs'
import {FRONT,PAVERS,WALL,ASPHALT,PAVING,WEAR,BRICK,METAL,WINDOWS,SHUTTER,STATIC,CHROME,EMIT,GLASS,CONTACT,tint} from './mesh.mjs'
const {min,max,abs,hypot,sin,cos,PI}=Math
const sides=[-1,1],cream=0xece4cd,iron=0x263340,gold=0xffb837,rust=0xc4522c,teal=0x14766e
const colors=[0xc37a52,0x868991,0xedc380,0x8a5550,0xbe806d,0xc3b09a]
function stripe(m,x,y,z,w,d,col,mat=0){
  m.quad([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],col,mat|STATIC,w/4,d/4)
}
function plaque(m,x,y,z,w,h,row){
  m.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],0xadadad,FRONT,.994,.243,[0,0,-1],.003,.004+.25*row)
}
function road(m,s,visible){
  const floorY=s.port?heightsY:harbourY
  const stops=[0,5.8,11,13,29,51,58,74,90,104,106,108,110,112,113,123,125,127,129,132]
  const rows=[0,16,32,41,53,64,80,96,112,124,137,149,155,157,159,161,164]
  const xs=stops.slice(1).reverse().map(x=>-x).concat(stops)
  const zs=rows.slice(1).reverse().map(x=>-x).concat(rows)
  const west=s.port?[...new Set([...zs,...roofStops])].sort((a,b)=>a-b):zs
  for(let i=1;i<xs.length;i++){
    const zsLocal=xs[i]<=-104?west:zs
    for(let j=1;j<zsLocal.length;j++){
      let x=xs[i-1],u=xs[i],z=zsLocal[j-1],v=zsLocal[j],a=abs((x+u)/2),b=abs((z+v)/2)
      if(!visible((x+u)/2,(z+v)/2,13))continue
      const pavers=a>=11&&a<58&&!((b>41&&b<53)||(b>137&&b<149))
      const asphalt=a>5.8&&a<11||a>58&&a<74&&x<0
      const indoor=s.port&&b>64&&b<124&&a<13&&z<0
      const upper=s.port&&x< -104
      const mat=upper?PAVING:indoor?PAVERS:asphalt?ASPHALT:pavers?PAVERS:a>104?WEAR:PAVING
      const col=upper?0xb4a798:indoor?(a<5.8?0xb4ad95:0x498588):asphalt?0x65656a:pavers?0xb8aba0:a>104?x>0?0x648287:0xb6a596:0xa6a2a0
      const scale=pavers?2.8:asphalt?4:5.6,k=m.n
      for(const [p,q] of [[x,z],[u,z],[u,v],[x,v]]){
        const y=floorY(p,q),dx=(floorY(p-.16,q)-floorY(p+.16,q))/.32,dz=(floorY(p,q-.16)-floorY(p,q+.16))/.32,r=hypot(dx,1,dz)
        m.vertex(p,y,q,dx/r,1/r,dz/r,(p+y*.42)/scale,(q+y*.62)/scale,col,mat|STATIC)
      }
      m.join(k,k+1,k+2,k+3)
    }
  }
  for(const j of sides){
    for(const [x,w,col] of [[5.76,.11,gold],[6,.05,cream],[10.82,.12,cream],[57.93,.11,gold],[74,.11,cream]]){
      stripe(m,x*j,.017,0,w,310,col,WEAR)
    }
    for(let z=-152;z<155;z+=6){
      if(!visible(0,z,14))continue
      stripe(m,5.22*j,.022,z,.094,2.15,cream,WEAR)
      stripe(m,0,.01,z,11.6,.037,0x54525a)
      if(abs(abs(z)-46)<4||abs(abs(z)-143)<4)for(let i=-2;i<=2;i++)stripe(m,j*8.52,.025,z+i,4.65,.52,cream,WEAR)
    }
  }
  for(let z of [-121,-109])stripe(m,-66,.036,z,8,.55,gold,EMIT)
  for(let j of sides)stripe(m,-66+4*j,.026,-115,.16,12,gold,WEAR)
  for(const o of spots){
    if(!visible(o.x,o.z,35)||s.port&&[0,1,2,9].includes(o.id))continue
    const done=has(s.lines.mask,o.id),col=done?0x31ebac:gold
    const y=floorY(o.x,o.z)
    if(o.type==='ramp'){
      for(let j of sides){
        stripe(m,o.x,y+.024,o.z+8*j,9,.28,col,WEAR)
        for(let k=-4;k<=4;k++)stripe(m,o.x+k,y+.024,o.z+8.35*j,.45,.19,col)
      }
    }
    for(let j of sides){
      const x=o.x+4.9*j,z=o.z-(o.length?o.length/2:o.type==='bend'?18:6)
      m.push(x,y,z)
      m.box(0,.58,0,.058,1.2,.068,iron)
      m.push(0,1.24,0,0,0,PI/4)
      m.box(0,0,0,.64,.64,.062,col,EMIT)
      m.box(0,0,0,.44,.44,.086,iron)
      m.box(0,0,0,.26,.26,.097,col,EMIT)
      m.pop();m.pop()
    }
  }
  for(let i=1;i<bendPoints.length;i++){
    const [x,z]=bendPoints[i-1],[u,v]=bendPoints[i]
    if(!visible(x,z,3))continue
    m.rod([x,.62,z],[u,.62,v],.083,rust,0,7)
    m.rod([x,.681,z],[u,.681,v],.034,cream,CHROME,6)
    if(i%4===1)m.box(x,.316,z,.13,.632,.14,iron)
  }
}
function tower(m,b){
  m.push(b.x-13,b.h,b.z-18)
  m.box(0,4,0,9,11,9,0xc4825a,BRICK,4)
  for(let i of [0,1,2,3]){
    m.push(0,0,0,i*PI/2)
    m.push(0,5,-4.58,0,-PI/2)
    m.loft([[0,2.9],[.25,2.9],[.26,0]],iron,0,26)
    m.loft([[.27,2.61],[.28,0]],cream,EMIT,26)
    m.pop()
    for(let j=0;j<12;j++){
      m.push(0,5,-4.9,0,0,j*PI/6);m.box(0,2.25,0,.14,.42,.05,iron);m.pop()
    }
    for(let a of [-.97,1.08]){
      m.push(0,5,-4.96,0,0,a);m.box(0,.88,0,.17,a>0?1.95:2.55,.1,iron);m.pop()
    }
    m.pop()
  }
  m.box(0,9.6,0,10,.62,10,cream)
  m.push(0,10,0,PI*.25);m.loft([[0,7.1],[5,1.95],[6,0]],0x347974,METAL,4);m.pop()
  m.rod([0,15,0],[0,21,0],.105,iron)
  m.pop()
}
function face(m,b,w,side,dist,idx){
  const span=2*w,cols=Math.round(span/14),bay=span/cols
  const near=dist<57,shop=b.kind==='shop'||b.kind==='clock'
  for(let i=0;i<cols;i++){
    const x=-w+(i+.5)*bay,key=(idx*3+i+side)%6
    const art=shop?(i+side+idx)%4:2+key%2
    plaque(m,x,.04,-.095,bay-.24,3.98,art)
    if(dist<95){
      m.box(x-bay/2,2.2,-.12,.26,4.4,.31,iron)
      if(near&&art<2){
        m.push(x,3.14,-.53,0,-.23)
        m.box(0,0,0,bay-.32,.14,1.18,art?gold:teal);m.pop()
        m.box(x,2.94,-1.08,bay-.32,.22,.11,art?gold:teal)
      }
    }
    if(near){
      for(const j of sides){
        const p=x+j*(bay*.5-.54)
        m.box(p,b.h*.5,-.06,.3,b.h,.4,0xe2ceb0,WALL,3)
        if(j===1)m.rod([p-.25,0,-.22],[p-.25,b.h,-.22],.074,iron,CHROME,5)
      }
      if(key%3===1)m.box(x,b.h+.46,1.6,3.4,.93,2.26,0x899398,SHUTTER,1)
    }
    const floors=Math.max(1,Math.floor((b.h-3.9)/3)),h=(b.h-4.1)/floors
    for(let k=0;k<floors;k++){
      const y=4.6+k*h,t=y+h*.66
      m.quad([x-bay*.41,y,-.074],[x+bay*.41,y,-.074],[x+bay*.41,t,-.074],[x-bay*.41,t,-.074],key%2?0x938e85:0x83899c,WINDOWS,2,1,[0,0,-1])
      if(near){
        m.box(x,y,-.172,bay*.85,.17,.31,cream)
        for(let j=-1;j<=1;j++)m.box(x+j*bay*.21,y+h*.33,-.162,.16,h*.67,.21,iron)
        if(k===0&&key===2){
          m.box(x,y+.22,-.59,bay*.79,.1,1.06,iron)
          for(let r=0;r<3;r++)m.box(x,y+.42+r*.32,-1.07,bay*.79,.053,.058,iron)
        }
      }
    }
  }
  m.box(0,4.19,-.145,span,.29,.38,cream)
  if(near)m.box(0,.038,-.63,span,.079,1.2,0x817870,WALL,3)
}
function building(m,b,s,idx){
  const {x,z,hw,hl,h}=b
  const dx=s.x-x,dz=s.z-z
  const distance=hypot(max(0,abs(dx)-hw),max(0,abs(dz)-hl))
  const warehouse=b.kind==='warehouse'||b.kind==='depot'
  m.box(x,h/2-.04,z,hw*2,h+.12,hl*2,colors[idx%6],warehouse?METAL:BRICK,warehouse?7:4.5)
  m.box(x,h,z,hw*2+.56,.48,hl*2+.56,iron)
  m.box(x,h-.42,z,hw*2+.36,.42,hl*2+.36,cream)
  if(b.kind==='clock')tower(m,b)
  if(distance>115)return
  for(let k=0;k<4;k++){
    const a=k*PI/2,w=k%2?hl:hw,depth=k%2?hw:hl
    if(-dx*sin(a)-dz*cos(a)<depth-6||b.kind==='terminal'&&k===(x>0?1:3))continue
    m.push(x-depth*sin(a),0,z-depth*cos(a),a)
    const lod=distance<57?0:distance<95?1:2
    m.fixed('wall'+(idx*12+k*3+lod),()=>face(m,b,w,k,distance,idx))
    m.pop()
  }
}
function bridge(m,visible,port){
  for(let i=port?-2:-4;i<=4;i++){
    const x=i*32
    if(!visible(x,0,27))continue
    m.push(x,0,0)
    m.box(0,12.85,0,32.04,.65,9.5,0xb3a699,WALL,4)
    for(let j of sides){
      m.box(0,12.32,4.53*j,32.1,1.39,.37,rust,METAL,3)
      for(const y of [11.58,13.06,14.38,17.5])m.box(0,y,4.56*j,32.15,.16,.41,iron)
      for(let k=-15;k<16;k+=4){
        m.rod([k-1,13,4.56*j],[k+3,17.5,4.56*j],.116,rust,0,5)
        m.rod([k+3,13,4.56*j],[k-1,17.5,4.56*j],.104,rust,0,5)
      }
    }
    m.pop()
  }
}
function gantry(m,x,z){
  m.push(x,0,z)
  for(let j of sides){
    m.rod([j*8,0,0],[j*4,26,0],.9,rust,METAL,6)
    m.rod([j*4,0,-7],[j*4,26,0],.6,rust,METAL,6)
    m.rod([j*4,25,0],[0,34,0],.55,rust,METAL,6)
    m.rod([0,34,0],[j*20,26,0],.069,iron,0,5)
  }
  m.box(0,26,0,49,1.7,3,rust,METAL,6)
  m.box(-15,24,0,4,3,3,cream);m.box(-15,24,0,4.1,1.45,3.1,0x324354,GLASS)
  for(let j of sides)m.rod([17+j,26,0],[17,17,0],.055,iron,0,5)
  m.box(17,16.2,0,2.74,1.7,1.8,gold)
  m.pop()
}
export function trafficData(data){
  let offset=0
  return Array.from({length:3},()=>{
    const [n,c]=new Uint16Array(data,offset,2)
    offset+=4
    const verts=new DataView(data,offset,n*12)
    offset+=n*12
    const indices=new Uint16Array(data,offset,c)
    offset+=c*2
    return {n,verts,indices}
  })
}
function vehicle(m,model,x,y,z,a){
  const {verts:v,n,indices}=model,base=m.n
  m.push(x,y,z,a)
  stripe(m,0,.023,0,2.56,5.14,0,CONTACT)
  const start=base+4
  for(let i=0;i<12*n;i+=12){
    const color=(v.getUint8(i+9)<<16)|(v.getUint8(i+10)<<8)|v.getUint8(i+11)
    m.vertex(v.getInt16(i,true)*.00147,v.getInt16(i+2,true)*.00118,v.getInt16(i+4,true)*.00165,
      v.getInt8(i+6)/127,v.getInt8(i+7)/127,v.getInt8(i+8)/127,0,0,color,0)
  }
  for(let i=0;i<indices.length;i++)m.i[m.count++]=start+indices[i]
  m.pop()
}
function streetLife(m,s,visible,t){
  const models=m.streetCrew?.traffic
  if(models){
    if(!s.port)traffic(s.t,(x,z,j,i)=>{
      if(visible(x,z,4)&&abs(z-s.z)<113)vehicle(m,models[i],x,.022,z,j===1?0:PI)
    })
    for(let i=0;i<6;i++){
      const x=(t*15+47*i)%282-141
      if((!s.port||x> -78)&&visible(x,0,5)&&hypot(s.x-x,s.z)<100)vehicle(m,models[i%3],x,13.16,0,PI/2)
    }
  }
  const walkers=m.streetCrew?.people
  if(!walkers)return
  for(const w of footTraffic(s,t,visible,m.fast?4:8)){
    const rig=walkers[w.rig]
    if(!rig)continue
    m.push(w.x,s.port?heightsY(w.x,w.z):0,w.z,w.a)
    m.quad([-.39,.023,-.5],[.39,.023,-.5],[.39,.023,.5],[-.39,.023,.5],0,CONTACT|STATIC)
    pedestrian(m,rig,w.phase,w.tone,w.watch,w.walk)
    m.pop()
  }
}
export function waterfront(m,s,visible,t,x,z,{obscures,tree,lamp}){
  road(m,s,visible)
  for(const [idx,b] of s.blocks.entries()){
    if(b.kind==='parapet'||!visible(b.x,b.z,hypot(b.hw,b.hl)+6)||obscures(b,s.x,s.z,x,z))continue
    building(m,b,s,idx)
  }
  bridge(m,visible,s.port)
  if(s.port)quay(m,s,visible,t,x,z,obscures)
  for(const j of sides){
    for(let i=-6;i<=6;i++){
      const u=i*24,h=16+15*(sin(i*43+j*9)+1)
      if(visible(u,197*j,22)){
        m.box(u,h/2,197*j,23,h,26,0x7996a3,WINDOWS,4)
        if(j===1&&i%3===0)gantry(m,u,176)
      }
      if((!s.port||j>0)&&visible(j*151,u,23))m.box(j*151,h*.42,u,24,h,22,0x94a3aa,WINDOWS,4)
    }
    for(const u of [12.12,52.31]){
      for(let k=-141;k<155;k+=23){
        const px=u*j
        if(s.port&&u<13&&k>=-129&&k< -59||!visible(px,k,6)||hypot(s.x-px,s.z-k)>87)continue
        if((k+141)%46)lamp(m,px,k,j*PI/2,false)
        else tree(m,px,0,k,7.7+sin(k)*1.3,false)
      }
    }
    if(!s.port||j>0)m.box(132*j,2.7,0,.26,13,328,0xaa9a87,WALL,4)
    m.box(0,2.2,164*j,264,5.5,.27,0xbca892,WALL,4)
    // The outer murals run along the sunken dry dock.
    if(s.port&&j<0)continue
    for(let k=-130;k<150;k+=20){
      if(!visible(131*j,k,12))continue
      m.push(131.75*j,j>0?.32:8.15,k,j*PI/2)
      plaque(m,0,0,0,20,5,(k+130)%40?2:3)
      m.pop()
    }
  }
  streetLife(m,s,visible,t)
}
