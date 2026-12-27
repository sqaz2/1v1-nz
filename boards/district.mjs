import {waterfront} from './harbour.mjs'
import {venue,mural} from './venues.mjs'
import {rand,clip} from './tour.mjs'
import {PAVING,GRIT,OAK,BRICK,WINDOWS,LEAF,POSTER,STATIC,EMIT,CHROME,GLASS,CUT,hex,tint} from './mesh.mjs'
import {label} from './terrain.mjs'
const {PI,abs,sin,cos,floor,ceil,hypot}=Math
const sides=[-1,1],ink=0x242837,steel=0x718398,bone=0xefe1bd,concrete=0xada9a0
function tree(m,x,y,z,h,fall){
  m.push(x,y,z,sin(x))
  m.rod([0,0,0],[0,h*.74,0],h*.032,0x5b4333,OAK,6,h*.014)
  for(let j of sides){
    m.rod([0,h*.27,0],[j*h*.231,h*.703,0],h*.018,0x5e4331,OAK,5,h*.008)
  }
  for(let j of [0,1,2]){
    const w=h*.417,u=h*(.22+.039*j),v=h*(.97+.069*j)
    m.push(0,0,0,PI*j/3)
    m.quad([-w,u,0],[w,u,0],[w,v,0],[-w,v,0],fall?0xe86128:0x97a286,LEAF|CUT,1,1,[-.53,.73,0])
    m.pop()
  }
  m.pop()
}
function glass(m,x,y,z,w,h,night){
  m.quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],night?0xe29854:0x939391,WINDOWS|(night?EMIT:0),Math.max(1,Math.round(w/6)),1,[0,0,-1])
}
function shop(m,b,side,w,h,night,near){
  let n=Math.max(2,Math.round(w/8)),d=w/n,rows=floor((h-4)/3)
  const factory=b.kind==='depot',pier=b.kind==='pier',roof=b.kind==='garden'
  if(roof){
    m.box(0,.38,0,w,.75,.22,0xd9d6c5,PAVING,2.6)
    m.box(0,.88,-.18,w,.27,.68,bone)
    for(let j=0;j<n;j++)tree(m,-w/2+d*(j+.5),h,-.7,4.8+j*.65,false)
    return
  }
  if(b.kind==='cargo'){
    for(let j=-w/2;j<w/2;j+=.84)m.box(j,h/2,0,.132,h,.13,0x653321)
    return
  }
  const shopId=(side+Number(b.z>0)+2*Number(b.x<0))%4
  m.box(0,.34,0,w,.67,.37,0x3b4148,GRIT,2.5)
  m.box(0,h-.24,0,w+.28,.46,.5,bone)
  m.box(0,h-.69,0,w,.125,.28,ink)
  for(let i=0;i<n;i++){
    const x=(i+.5)*d-w*.5,kind=(shopId+i)%4,paint=[ink,0x922e20,0x246160,0xc89737][kind]
    if(factory&&i%2===0||!factory&&!pier&&kind===3){
      const l=x-d*.41,r=x+d*.41
      mural(m,x,.26,-.06,r-l,3.95,(side+i)%2)
    }else{
      glass(m,x,.61,-.075,d-.72,2.92,night)
      m.box(x,3.86,-.22,d-.18,.96,.41,paint)
      label(m,x,3.48,-.437,d-.47,.765,factory?5:pier?([6,2,0,6][kind]):kind%3)
      if(near&&!factory){
        if(kind===2){
          // Sidewalk planter integral to the storefront.
          m.box(x+d*.32,.33,-.53,1.45,.65,.94,0x675642,OAK)
          m.box(x+d*.32,.68,-.53,1.53,.081,1,0x534536)
          tree(m,x+d*.32,.7,-.53,4.56,false)
        }
        if(kind===1){
          for(let k of sides)m.box(x+k*.71,.36,-.47,.11,.64,.36,ink)
          for(let k=0;k<4;k++)m.box(x,.665,-.12-k*.191,2.42,.077,.16,0xbe7441,OAK)
        }
        m.push(x,3.23,-.63,0,-.36)
        m.box(0,0,0,d-.35,.11,1.28,paint)
        m.box(0,-.106,-.58,d-.35,.19,.17,paint)
        m.pop()
        m.box(x-d*.29,1.5,-.13,.094,3,.16,steel)
        m.box(x-d*.29+1.41,1.5,-.13,.094,3,.16,steel)
      }
    }
    m.box(x-d/2+.115,h*.47,-.18,.39,h*.94,.41,factory?ink:0x987262,GRIT,2)
    for(let l=0;l<rows;l++){
      const a=l*3.02+4.97
      glass(m,x,a,-.05,d-.98,2.07,night&&(i+l+side)%3===0)
      m.box(x,a-.035,-.141,d-.82,.168,.36,0xc0b3a1)
      if(near)for(let j of sides)m.box(x+j*d*.16,a+1,-.13,.23,2.17,.21,ink)
    }
  }
  if(factory||pier){
    m.box(0,h+.9,0,10,1.64,.25,ink);label(m,0,h+.16,-.154,9.87,1.47,factory?5:6)
  }
}
function block(m,b,s,night,near){
  const {x,z,h,hw,hl,kind}=b
  const roof=kind==='garden',factory=kind==='depot',cargo=kind==='cargo',pier=kind==='pier'
  m.push(x,0,z)
  m.box(0,h/2,0,hw*2,h,hl*2,roof?0xa296af:cargo?0xab4424:pier?0x375066:factory?0x8c674f:x>0?(z>0?0x965133:0xb56c49):(z>0?0xad5434:0x9c553c),roof?PAVING:pier?OAK:BRICK,pier?3.5:2.86)
  if(factory){
    m.box(0,h+.3,0,hw*2+.5,.71,hl*2+.5,steel,GRIT)
    for(let j of sides){
      m.rod([3*j,h,3*j],[3*j,h+9,3*j],.82,0xa15039,BRICK,10,.62)
      m.rod([3*j,h+8.2,3*j],[3*j,h+9,3*j],.66,bone,0,10)
    }
  }else if(!cargo&&!roof){
    m.box(0,h+.86,0,hw,1.7,hl*.78,0x867d78,GRIT,2.2)
    for(let j of sides){
      m.box(hw*.31*j,h+1.19,hl*.63*j,3,2.43,2.4,0x605757,GRIT)
      m.box(hw*.31*j,h+2.51,hl*.63*j,3.18,.24,2.7,ink)
    }
    m.box(0,h+1.78,0,hw+.5,.17,hl*.78+.5,ink)
    m.rod([1,h,0],[1,h+4.9,0],.075,ink)
  }
  for(let j of sides){
    if((s.z-z)*j>hl-7||roof){
      m.push(0,0,j*hl,j<0?0:PI)
      shop(m,b,1+j,2*hw,h,night,near);m.pop()
    }
    if((s.x-x)*j>hw-7){
      m.push(j*hw,0,0,-j*PI/2)
      shop(m,b,2+j,2*hl,h,night,near);m.pop()
    }
  }
  m.pop()
}
function lamp(m,x,z,angle,night){
  m.push(x,0,z,angle)
  m.box(0,.33,0,.33,.73,.33,ink)
  m.rod([0,0,0],[0,6,0],.082,ink,0,6,.063)
  m.rod([0,5.7,0],[0,6.24,-1.64],.068,ink)
  m.box(0,6.18,-1.68,.42,.21,.89,ink)
  m.box(0,6.05,-1.68,.361,.064,.78,night?0xffdb7c:bone,EMIT)
  m.pop()
}
function promenade(m,s,visible,night,water,roof,t){
  const {w,length}=s.c,half=length/2
  for(let j of sides)for(let k of sides){
    const d=k===1?w:half
    const x=k===1?0:w*j,z=k===1?half*j:0
    m.push(x,0,z,k===1?(j>0?0:PI):j*PI*.5)
    m.box(0,.196,0,d*2,.42,.4,roof?0xc7cad7:0x666473,GRIT,3)
    m.box(0,1,0,d*2,.082,.09,night?0x16c6cc:ink,night?EMIT:CHROME)
    for(let a=-d;a<=d;a+=5){
      let u=x+(k===1?j*a:0),v=z-(k===1?0:j*a)
      if(!visible(u,v,9))continue
      m.box(a,.64,0,.12,1,.11,ink)
      if((a+d)%20===0)lamp(m,a,0,0,night)
      else if(!water&&!roof)tree(m,a,-.43,3,6.2+3*abs(sin(a*4)),s.c.map===3)
    }
    m.pop()
  }
  if(water){
    m.quad([-380,-.56,-380],[380,-.56,-380],[380,-.56,380],[-380,-.56,380],night?0x253e70:0x4487ae,GRIT|STATIC,22,147,[0,1,0],t*.049,t*.063)
    for(let j of sides){
      for(let i=-3;i<=3;i++){
        const x=j*(w+16+abs(i*8)),z=i*27
        if(!visible(x,z,20))continue
        m.push(x,.02+sin(t+i)*.17,z,i*3)
        m.box(0,0,0,3,.94,9,bone)
        m.rod([0,.3,0],[0,11,0],.085,ink)
        m.quad([0,1,0],[0,1,4.4],[0,10,.1],[0,10,0],i%2?bone:0xd4714a)
        m.pop()
      }
    }
  }
  // Skyline is outside the collision boundary. Leave a long view across water.
  const rng=rand(s.c.seed)
  for(let i=0;i<68;i++){
    let a=i*PI/34,x=(w+41+rng()*61)*sin(a),z=(half+28+rng()*67)*cos(a),h=9+rng()**2*43
    if(!visible(x,z,24)||water&&i%3)continue
    m.push(x,roof?-13:0,z,a)
    m.box(0,h*.5,0,13,h+1,14,night?0x443558:0x697382,GRIT,3)
    m.quad([-5.8,1,-7.04],[5.8,1,-7.04],[5.8,h,-7.04],[-5.8,h,-7.04],night?0xa56d4c:0x818890,WINDOWS,2,ceil(h/4),[0,0,-1])
    m.pop()
  }
}
function paving(m,s,visible,night){
  const {c}=s,w=c.w,l=c.length/2,wood=c.map===2||night
  const base=night?0x77667f:c.map===8?0x988678:c.map===9?0xbab6c6:wood?0xb0926f:0xb8b4ad
  const ground=wood?OAK:PAVING,unit=wood?3.7:3.1
  // Divide the slab into short spans for stable mip levels even when turning at a wall.
  const step=12
  for(let x=-w;x<w;x+=step)for(let z=-l;z<l;z+=step){
    if(!visible(x+6,z+6,10))continue
    const u=Math.min(x+step,w),v=Math.min(z+step,l)
    m.quad([x,0,z],[u,0,z],[u,0,v],[x,0,v],base,ground|STATIC,(u-x)/unit,(v-z)/unit,[0,1,0],x/unit,-v/unit)
  }
  let x0=floor(s.x/3)*3-34.5,z0=floor(s.z/3)*3-34.5
  function strip(x,z,w,h,y,col){
    if(x>c.w||x+w< -c.w||z>l||z+h< -l)return
    x=clip(x,-c.w,c.w);z=clip(z,-l,l)
    m.quad([x,y,z],[Math.min(c.w,x+w),y,z],[Math.min(c.w,x+w),y,Math.min(l,z+h)],[x,y,Math.min(l,z+h)],col,STATIC|GRIT,w/1.8,h/1.8)
  }
  for(let i=0;i<24;i++){
    let v=i*3,shade=tint(base,wood?.51:.64)
    strip(x0+v,z0,.018,70,.003,shade)
    strip(x0,z0+v,70,.019,.003,shade)
    if(!wood){
      strip(x0+v+.024,z0,.012,70,.003,tint(base,1.25))
      strip(x0,z0+v+.024,70,.017,.003,tint(base,1.25))
    }
  }
  for(let j of sides){
    let x=j*9.25
    strip(x+j*.44,-l,1.05,c.length,.005,tint(base,.74))
    strip(x,-l,.17,c.length,.009,night?0x3bccd9:0xf2c04b)
    strip(x+j*.3,-l,.046,c.length,.009,bone)
    for(let z=-l+3;z<l;z+=6){
      strip(x-j*1.34,z,.13,2.3,.009,bone)
      for(let n=0;n<6;n++)strip(x+j*.97+n*.051,z,.031,.61,.01,ink)
    }
    for(let b of s.blocks){
      let u=b.x+j*(b.hw+.56)
      strip(u,b.z-b.hl,.16,b.hl*2,.009,night?0x3bccd9:bone)
      strip(b.x-b.hw,b.z+j*(b.hl+.56),b.hw*2,.16,.009,night?0x3bccd9:bone)
    }
  }
}
// A bank or U-turn can put the chase camera inside a solid shop. Test the
// segment, including the projecting awnings. Never change physical contacts.
export function obscures(b,x,z,eyeX,eyeZ){
  let start=0,end=1
  for(let [a,d,c,w] of [[x,eyeX-x,b.x,b.hw],[z,eyeZ-z,b.z,b.hl]]){
    const radius=w+.86
    if(Math.abs(d)<1e-6){
      if(Math.abs(a-c)>radius)return false
      continue
    }
    let t=(c-a)/d,r=radius/Math.abs(d)
    start=Math.max(start,t-r);end=Math.min(end,t+r)
    if(start>end)return false
  }
  return true
}
export function district(m,s,visible,t,eyeX,eyeZ){
  m.venue(s.id)
  let map=s.c.map,night=map===7,water=night||map===2,roof=map===9
  if(map===13||map===14)return waterfront(m,s,visible,t,eyeX,eyeZ,{obscures,tree,lamp})
  if(map>=10)return venue(m,s,visible,t,eyeX,eyeZ)
  paving(m,s,visible,night)
  for(let b of s.blocks){
    if(!visible(b.x,b.z,hypot(b.hw,b.hl)+5))continue
    if(obscures(b,s.x,s.z,eyeX,eyeZ))continue
    const near=hypot(s.x-b.x,s.z-b.z)<73
    const dx=s.x-b.x,dz=s.z-b.z
    const sides=(dx>b.hw-7?1:0)|(-dx>b.hw-7?2:0)|(dz>b.hl-7?4:0)|(-dz>b.hl-7?8:0)
    m.fixed('block'+b.x+','+b.z+','+(sides+(near?16:0)),()=>block(m,b,s,night,near))
  }
  promenade(m,s,visible,night,water,roof,t)
  for(let b of s.blocks){
    if(obscures(b,s.x,s.z,eyeX,eyeZ))continue
    const x=b.x-Math.sign(b.x)*(b.hw+.039)
    for(let j of sides){
      let z=b.z+j*(b.hl-2)
      if(!visible(x,z,8))continue
      m.fixed('lamp'+x+','+z,()=>lamp(m,x,z,Math.sign(x)*PI/2,night))
    }
  }
  if(night){
    for(let j of [-1,1])for(let i=-4;i<=4;i++){
      let x=24*j,z=i*17
      if(!visible(x,z,30))continue
      for(let k=0;k<10;k++){
        let a=k/10,b=(k+1)/10,y=8-2*sin(a*PI),u=8-2*sin(b*PI)
        m.rod([x*a,y,z],[x*b,u,z],.021,ink,0,4)
        m.oval(x*b,u-.14,z,.131,.217,.131,k%2?0xff592d:0xffdb86,EMIT,6,4)
      }
    }
  }
}
