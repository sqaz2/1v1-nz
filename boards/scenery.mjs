import {rand,clip,centre,bend,tour} from './tour.mjs'
export const bitmap=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
export function path(g,c,a){
  g.beginPath();g.moveTo(a[0][0],a[0][1])
  for(let i=1;i<a.length;i++)g.lineTo(a[i][0],a[i][1])
  g.closePath();g.fillStyle=c;g.fill()
}
function pine(seed,green=false){
  const c=bitmap(312,660),g=c.getContext('2d'),rng=rand(77+seed*91)
  g.translate(156,659)
  g.fillStyle='#302c3e';g.fillRect(-9,-295,18,295)
  g.fillStyle='#605569';g.fillRect(0,-224,7,224)
  let snow=green?.68:[.94,.58,.86,.2,.44][seed]
  let width=(.79+rng()*.21)
  for(let j=0;j<16;j++){
    let y=-620+j*35, w=width*(12+j*8.2), h=33+j*1.45
    let col=green?'#154638':j<5?'#134373':'#0b2b50'
    for(let side of [-1,1]){
      g.save();g.translate(0,y);g.scale(side,1)
      let d=w*(.67+rng()*.34),tip=h*(.98+rng()*.76)
      path(g,col,[[-6,-36],[d*.7,tip*.49],[d,tip],[d*.72,tip*.91],[d*.75,tip*1.25],[d*.27,tip*.81],[0,tip*.95]])
      for(let l=0;l<4;l++){
        let a=(l+.2)*d/4,b=a/d*tip
        path(g,green?'#286346':l%2?'#10375c':'#19466b',[[a*.72,b-20],[a+d*.22,b-3],[a+d*.38,b+20],[a,b+5]])
      }
      if(rng()<snow||j<3){
        let lit=side===1?'#f7ffff':'#96bce2', shade=side===1?'#9cc5e9':'#4e80b6'
        if(green){lit=side===1?'#97be46':'#468549';shade=side===1?'#5d9c42':'#25593a'}
        path(g,shade,[[-3,-28],[d*.42,tip*.16],[d*1.09,tip*.95],[d*.88,tip*1.04],[d*.41,tip*.61],[d*.29,tip*.84],[-5,tip*.44]])
        path(g,lit,[[0,-37],[d*.39,tip*.04],[d*.5,tip*.05],[d*.78,tip*.58],[d*1.09,tip*.84],[d*.81,tip*.85],[d*.57,tip*.48],[d*.5,tip*.55],[d*.19,tip*.19],[0,tip*.21]])
      }
      g.restore()
    }
  }
  return c
}
function rock(seed,dirt=false){
  const c=bitmap(360,230),g=c.getContext('2d')
  let rng=rand(77+seed)
  let a=[[4,201],[42,109],[94,46],[162,16],[242,36],[311,91],[356,191],[267,214],[99,222]]
  let colors=['#35476c','#526288','#6e80a0','#b5ccdf','#667698','#506087','#394965','#243755','#1e3556']
  for(let i=0;i<a.length;i++)path(g,colors[i],[a[i],a[(i+1)%a.length],[180,145]])
  path(g,'#43547a',[[42,109],[94,46],[210,88],[135,175],[51,199]])
  path(g,dirt?'#917867':'#b0c8ea',[[23,134],[85,30],[165,5],[250,25],[324,102],[287,135],[230,89],[169,116],[121,100],[96,141],[59,125]])
  path(g,dirt?'#be9e83':'#f5fbff',[[62,79],[85,30],[165,5],[250,25],[324,102],[271,98],[242,65],[181,88],[114,58]])
  for(let i=0;i<7;i++){
    let x=rng()*284+25,y=182+rng()*30
    path(g,dirt?'#775f48':'#86a7c9',[[x-21,y+24],[x+12,y],[x+36,y+19]])
  }
  return c
}
function cabin(){
  let canvas=bitmap(620,440),g=canvas.getContext('2d')
  g.fillStyle='#3a2d3f';g.fillRect(54,200,501,225)
  path(g,'#9b4e38',[[52,195],[241,34],[458,192],[452,425],[56,425]])
  for(let j=216;j<421;j+=15){g.fillStyle='#381f37aa';g.fillRect(54,j,501,4)}
  for(let j=0;j<4;j++){
    let x=88+93*j
    g.fillStyle='#402f40';g.fillRect(x,237,70,133);g.fillStyle='#ffcc64';g.fillRect(x+4,242,60,117)
    g.fillStyle='#ffe6a3';g.fillRect(x+7,245,55,42)
    g.fillStyle='#4f3940';g.fillRect(x+31,239,6,123);g.fillRect(x,283,67,6)
  }
  g.fillStyle='#583d3c';g.fillRect(450,20,48,161)
  g.fillStyle='#e7f9ff';g.fillRect(445,9,59,17)
  path(g,'#213253',[[3,229],[234,29],[415,40],[611,226],[449,235],[236,85],[42,233]])
  path(g,'#a2cbf3',[[9,208],[233,6],[420,24],[601,200],[450,210],[236,50],[17,222]])
  path(g,'#fff',[[9,208],[233,6],[420,24],[601,200],[465,190],[234,20]])
  return canvas
}
export const trees=Array.from({length:5},(_,i)=>pine(i)),stones=[rock(1),rock(2)],hut=cabin()
export const greenTrees=Array.from({length:5},(_,i)=>pine(i,true)),crags=[rock(1,true),rock(2,true)]
export const mountain=new Image()
mountain.src='range.webp'
// The course picker only needs small previews. Keep one full-size sky in memory.
const thumbs=[]
let activeSky
export function panorama(id,thumbnail=false){
  if(!mountain.naturalWidth)return
  if(id===6)id=1
  if(id===7)id=2
  if(!id&&!thumbnail)return mountain
  if(thumbnail&&thumbs[id])return thumbs[id]
  if(!thumbnail&&activeSky?.id===id)return activeSky.screen
  const scale=thumbnail?.5:1
  const w=Math.round(mountain.naturalWidth*scale),h=Math.round(mountain.naturalHeight*scale)
  let screen=bitmap(w,h),g=screen.getContext('2d')
  if([1,3,5].includes(id)){g.translate(w,0);g.scale(-1,1)}
  g.drawImage(mountain,0,0,w,h)
  // Per-altitude sky, highlights and shadow colour grading.
  if(id){
    let im=g.getImageData(0,0,w,h),a=im.data
    for(let i=0;i<a.length;i+=4){
      let v=i/(4*w*h),r=a[i],b=a[i+2],s=a[i+1]
      if(id===1){a[i]=r*.43+s*.29+76+Math.min(44,v*170);a[i+1]=s*.63+r*.22+26;a[i+2]=b*.54+r*.22+37}
      if(id===2){a[i]=r*.9+18;a[i+1]=s*.96+28;a[i+2]=b*.81+24}
      if(id===3){a[i]=r*.85+s*.23+14;a[i+1]=s*.85+24;a[i+2]=b*.76+42}
      if(id===4){a[i]=r*.32+s*.27+73;a[i+1]=s*.54+94;a[i+2]=b*.45+114}
      if(id===8){
        let glow=clip(1-Math.abs(v-(.22+.065*Math.sin(i%(4*w)/w*3)+.025*Math.sin(i%(4*w)/w*11)))*6)**2
        a[i]=r*.42+5;a[i+1]=s*.41+glow*112;a[i+2]=b*.4+glow*40+14
      }
      if(id===5){
        let sunset=clip(1-Math.abs(v-.47)*2.4)**2
        a[i]=r*.66+s*.1+22+sunset*56;a[i+1]=s*.49+sunset*12;a[i+2]=b*.54+29+sunset*24
      }
    }
    g.putImageData(im,0,0)
    if(id===5||id===8){
      let rng=rand(233)
      for(let j=0;j<290;j++){
        g.fillStyle='rgba(246,255,255,'+rng()+')';g.fillRect(rng()*w,rng()*h*.3,2,2)
      }
    }
  }
  if(thumbnail)thumbs[id]=screen
  else activeSky={id,screen}
  return screen
}
export function populate(id){
  let c=tour[id],rng=rand(c.seed+11),arr=[],w=c.w
  for(let j of [-1,1]){
    for(let z=-10;z<c.len+215;z+=1.35+rng()*2.05){
      let x=centre(c,z)+j*(w+3+rng()*21)
      arr.push({type:'tree',x,z,h:4+rng()*12,index:Math.floor(rng()*5)})
      if(rng()<.54)arr.push({type:'boulder',x:x+j*8,z:z+4,h:6+rng()*13,index:rng()<.5?1:0})
      if(rng()<.47)arr.push({type:'tree',x:centre(c,z)+j*(w+1.5+rng()*2.4),z:z+1,h:2.9+rng()*6.4,index:Math.floor(rng()*5)})
    }
    for(let z=10;z<c.len+30;z+=10){
      arr.push({type:z%50===10?'flag':'post',x:centre(c,z)+j*w,z,j})
      if(Math.abs(bend(c,z))>.15&&Math.sign(bend(c,z))===-j&&z%30===0)arr.push({type:'bend',x:centre(c,z)+j*(w-.5),z:z+.12,j})
    }
    if(!c.dirt)for(let z=88+(j>0?0:146);z<c.len+60;z+=265)arr.push({type:'lodge',x:centre(c,z)+j*(w+5),z,h:6.1})
  }
  if(!c.dirt)for(let z=128;z<c.len;z+=332)arr.push({type:'lift',x:centre(c,z),z})
  return arr.sort((a,b)=>a.z-b.z)
}
