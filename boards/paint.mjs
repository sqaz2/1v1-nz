// One alpha-cut texture shared by both 3D renderers and the Classic view.
import {POSTER,CUT,EMIT,STATIC} from './mesh.mjs'
import {groundY} from './lines.mjs'
const {min,max,sin,cos,abs}=Math
const ink='#11122c',pink='#ff3178',teal='#20f6e2',cream='#fff8d7'
export function lettering(g){
  let seed=9912
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const dot=(x,y,r,c)=>{g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill()}
  const shape=(c,...v)=>{
    g.fillStyle=c;g.beginPath();g.moveTo(v[0],v[1])
    for(let j=2;j<v.length;j+=2)g.lineTo(v[j],v[j+1])
    g.fill()
  }
  g.save();g.scale(1,512/288)
  for(let j=0;j<240;j++){
    const a=rand()*6.283,r=.69+rand()*.31
    dot(255+cos(a)*242*r,145+sin(a)*138*r,1+rand()**3*6,[pink,teal,ink,ink][j%4])
  }
  g.translate(258,139);g.rotate(-.086)
  shape(teal,-237,4,-136,-24,-175,-80,202,-108,159,-62,237,-80,186,13,203,68,-218,108,-190,42)
  shape(pink,-227,-8,-131,-45,-144,-88,217,-76,185,-20,238,-29,181,32,194,88,-208,91)
  for(let j=0;j<22;j++){
    const x=rand()*351-185,y=62+rand()*53,r=rand()*3.5+1,c=j%2?ink:pink
    g.fillStyle=c;g.fillRect(x,47,r*2,y-47)
    dot(x+r,y,r*1.28,c)
  }
  shape(ink,-222,6,-130,-34,-161,-98,191,-101,166,-42,222,-50,186,26,182,73,-194,93)
  g.textAlign='center';g.lineJoin='round';g.textBaseline='alphabetic'
  g.transform(1,0,-.16,1,0,0)
  function word(str,y,w,h,colour){
    g.save()
    g.font='1000 128px "DejaVu Sans",Arial,sans-serif'
    const edge=g.measureText(str)
    g.translate(0,y);g.scale(w/edge.width,h/(edge.actualBoundingBoxAscent||94))
    for(const [stroke,width,t] of [[ink,20,9],[ink,18,0],[colour,2.2,0]]){
      g.lineWidth=width;g.strokeStyle=stroke;g.strokeText(str,0,t)
    }
    g.fillStyle=colour;g.fillText(str,0,0);g.restore()
  }
  word('CALL ME',-23,283,63,cream)
  word('DADDY',62,394,82,'#e1ff1d')
  shape(teal,-186,84,-96,69,212,66,141,73,158,84,89,73)
  for(let x of [-175,174]){
    shape(cream,x,-79,x+4,-65,x+18,-60,x+4,-57,x,-41,x-3,-57,x-16,-60,x-3,-65)
  }
  g.restore()
}
function scaleOf(mark,t,less){
  const u=min(1,max(0,(t-mark.time)*6))
  return less?1:.58+.42*(1-(1-u)**3)+.086*sin(u*Math.PI)
}
export function sprays(m,s,visible,eyeX,eyeZ,less){
  for(const p of s.contact.marks){
    if(!visible(p.x,p.z,p.w)||((p.x-eyeX)*sin(p.a)+(p.z-eyeZ)*cos(p.a))<.5)continue
    const k=scaleOf(p,s.t,less),w=p.w*k/2,h=p.h*k/2
    m.push(p.x,p.y+p.h/2,p.z,p.a)
    // At an open perimeter the panel is the back of the perimeter fence.
    if(p.id<0&&(s.c.map<10||s.port&&p.face===3)){
      m.box(0,-.56,.12,p.w+.65,p.h+1.56,.16,0x3f5361,STATIC)
      m.box(0,p.h/2+.18,.08,p.w+.72,.085,.32,0xf3bc32,STATIC)
    }
    m.quad([-w,-h,0],[w,-h,0],[w,h,0],[-w,h,0],0x909090,POSTER|CUT|STATIC|EMIT,.998,.998,[0,0,-1],.001,.001)
    const age=s.t-p.time
    if(age>=0&&age<.39&&!less){
      for(let j=0;j<31;j++){
        const r=.032*(1-age/.39),a=j*2.4,d=.71+age*1.9
        m.box(w*d*cos(a),h*d*sin(a)-age*age*2,-.14-age*j*.072,r,r*2.4,r,[0xff2078,0x31ffde,0xe5ff12][j%3],EMIT)
      }
    }
    m.pop()
  }
}
let sticker
export function flatPaint(g,s,P,less){
  if(!sticker){
    sticker=document.createElement('canvas');sticker.width=sticker.height=512
    lettering(sticker.getContext('2d'))
  }
  for(const p of s.contact.marks){
    const sx=sin(p.a),sz=cos(p.a),dx=p.x-s.x,dz=p.z-s.z
    if(dx*sx+dz*sz<0||abs(dx)+abs(dz)>48)continue
    const k=scaleOf(p,s.t,less),w=p.w*k/2,h=p.h*k
    const point=u=>{const x=p.x+sz*u,z=p.z-sx*u;return P(x,z,p.y+(p.h+h)/2-groundY(s.c,x,z))}
    const a=point(-w),b=point(w)
    if(a[3]<1||b[3]<1||b[0]<=a[0])continue
    g.save()
    g.transform(b[0]-a[0],b[1]-a[1],0,h*(a[2]+b[2])*.5,a[0],a[1])
    g.drawImage(sticker,0,0,1,1);g.restore()
  }
}
