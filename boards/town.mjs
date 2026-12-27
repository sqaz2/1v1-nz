import {panel} from './contact.mjs'
import {capHeight} from './ramps.mjs'
import {flatPaint} from './paint.mjs'
import {skidCanvas} from './skids.mjs'
import {currentStamp,stamps,crossingGuide,pinRoute} from './heights.mjs'
import {chaseYaw} from './presentation.mjs'
import {targetSpot,traffic,bendPoints} from './breakwater.mjs'
import {rims,groundY} from './lines.mjs'
import {clip,mix,rand,ghostAt,altitude} from './tour.mjs'
import {bitmap,path} from './scenery.mjs'
import {surface,lightPass,softShadow,sparks,halo} from './light.mjs'
import {rider} from './rider.mjs'
const {sin,cos,PI,abs,min,max}=Math
const themes=[
  ['#028bd2','#ffd795','#96adbf','#e6ded0','#bc4e29','#fdba44','#3f635b'],
  ['#327bb3','#fff3b9','#a5bdba','#cfbd98','#295075','#0b9d8b','#3f735b'],
  ['#6436a2','#ff936a','#918094','#c6adc3','#893656','#f77338','#364567'],
  ['#069bbf','#fcf3ba','#bc8054','#e0a672','#a63426','#ffe33e','#49723b'],
  ['#433c99','#ff987e','#75698e','#a394ab','#414677','#be59ff','#31355a'],
  ['#161545','#dc4787','#584679','#8c78a2','#283053','#f63779','#242a4a'],
  ['#0c1954','#eb5280','#343868','#53608f','#29264c','#12eff2','#093254'],
  ['#6b423e','#ffb144','#73504a','#ae8271','#87351f','#ff7026','#364738'],
  ['#433fbd','#ffa9c4','#95a4b8','#dddde8','#714579','#843bdd','#116a61']
]
const lime='#e0ff25',black='#122139'
function disk(g,x,y,r,col,ry=r){
  g.beginPath();g.ellipse(x,y,r,ry,0,0,PI*2);g.fillStyle=col;g.fill()
}
const townSky=new Map()
export function skyFor(c){
  if(townSky.has(c.id))return townSky.get(c.id)
  const [sky,sun,base,light,brick,paint,leaf]=themes[c.map-1]||themes[2]
  let img=bitmap(2048,492),g=img.getContext('2d'),rng=rand(c.seed)
  let grad=g.createLinearGradient(0,0,0,490);grad.addColorStop(0,sky);grad.addColorStop(.68,sun);grad.addColorStop(1,base)
  g.fillStyle=grad;g.fillRect(0,0,2048,492)
  disk(g,1216,247,63,'#fff6b4')
  for(let i=0;i<34;i++){
    let x=rng()*2048,y=38+rng()*224
    path(g,'#fffbdb54',[[x,y],[x+116,y-4],[x+167,y-10],[x+143,y+1],[x+251,y+6],[x+158,y+13]])
  }
  for(let i=0;i<2;i++)for(let x=-14;x<2068;){
    let w=22+rng()*72,y=330-rng()*143+i*65
    g.fillStyle=i?'#314767aa':'#55698b65'
    g.fillRect(x,y,w,490-y)
    g.fillRect(x+w*.3,y-13,w*.35,15)
    g.fillRect(x+w*.41,y-33,2,28)
    g.fillStyle=i?'#fbd794aa':'#eff8ff55'
    for(let j=0;j<4;j++)for(let k=0;k<6;k++)if(rng()>.46)g.fillRect(x+4+j*w*.23,y+k*13+6,w*.12,5)
    x+=w+rng()*23
  }
  if(c.map===7||c.map===9){
    for(let i=0;i<145;i++){
      disk(g,rng()*2048,rng()*220,rng()*1.7,'#fff8e1cd')
    }
    if(c.map===7){
      g.fillStyle='#292e6a';g.fillRect(0,393,2048,100)
      for(let n=0;n<160;n++){
        g.fillStyle=n%2?'#ff6687a6':'#4ebcda88'
        g.fillRect(rng()*2048,395+rng()*97,9+rng()*72,1+rng()*3)
      }
    }
  }
  if(c.map===2||c.map===4){
    for(let x=0;x<2060;x+=9){
      let y=286+36*sin(x*.019)+rng()*26
      path(g,leaf,[[x-29,450],[x,y],[x+33,450]])
    }
    if(c.map===2){g.fillStyle='#4ba4c2';g.fillRect(0,405,2048,86)}
  }
  if(c.map===5||c.map===2){
    for(let x=0;x<2048;x+=256){
      g.fillStyle=black;g.fillRect(x+61,275,34,208);g.fillRect(x+43,268,68,22)
      path(g,black,[[x+16,245],[x+144,245],[x+96,283],[x+60,283]])
      for(let i=0;i<8;i++)g.fillRect(x+32*i,212,4,30)
    }
    g.fillStyle='#292743';g.fillRect(0,232,2048,32);g.fillRect(0,211,2048,5)
  }
  townSky.set(c.id,img);return img
}
function trees(col){
  let cv=bitmap(210,300),g=cv.getContext('2d'),rng=rand(211)
  path(g,'#573e43',[[95,300],[106,82],[113,300]])
  for(let i=0;i<22;i++){
    let x=40+rng()*124,y=50+rng()*127,r=27+rng()*27
    let a=Array.from({length:7},(_,i)=>[x+r*cos(i*.9),y+r*sin(i*.9)])
    path(g,col,a)
    path(g,'#d3f76867',[a[0],a[4],a[5],a[6]])
  }
  return cv
}
const names=['APEX','RED DEER','VINYL','COFFEE','BOARD CO.','ARCADE','MARKET','ALBERTA']
function facades(c,blocks){
  let list=[],rng=rand(c.seed)
  const [, ,base,light,brick,paint,leaf]=themes[c.map-1]||themes[2]
  for(let side=0;side<4;side++){
    let a=side*PI*.5,depth=(side%2?c.w:c.length/2),span=(side%2?c.length/2:c.w)
    for(let j=0;j<10;j++){
      let w=span*.2,offset=(j-4.5)*w
      let x=sin(a)*depth+cos(a)*offset,z=cos(a)*depth-sin(a)*offset
      let h=c.map>=3?7+rng()*11:7+rng()*7
      if(c.map===2&&side===1||c.map===4&&side!==0||c.map===9||c.map===7&&side%2)h=0
      let color=[brick,base,'#a95843','#506285',light][Math.floor(rng()*5)]
      list.push({type:'building',x,z,a,w,h,color,j,name:names[(j+c.map+side)%names.length]})
      list.push({type:'bank',x,z,a,w,j})
      if(c.map!==7&&c.map!==8&&(j%2||c.map===4))list.push({type:'tree',x:x-sin(a)*1.3,z:z-cos(a)*1.3,a,h:6+rng()*4})
      else list.push({type:'lamp',x:x-sin(a)*1.3,z:z-cos(a)*1.3,a})
    }
  }
  for(let [index,b] of blocks.entries()){
    for(let side=0;side<4;side++){
      let a=side*PI*.5,depth=side%2?b.hw:b.hl,span=side%2?b.hl:b.hw
      const count=Math.max(1,Math.round(span*2/12)),w=span*2/count
      for(let i=0;i<count;i++){
        let offset=(i-(count-1)/2)*w
        let x=b.x-sin(a)*depth+cos(a)*offset,z=b.z-cos(a)*depth-sin(a)*offset
        let h=b.h,j=3*index+side+i
        let color=[brick,'#ce6a45','#334669','#d9956b','#7b373b','#cccbd5'][j%6]
        list.push({type:'building',x,z,w,a,h,color,j,name:names[(j+3)%names.length],kind:b.kind})
        if(b.kind==='shop'&&i===0&&side%2===0){
          list.push({type:'lamp',x:x-sin(a)*.86,z:z-cos(a)*.86,a,inner:true})
        }
      }
    }
  }
  return list
}
const loc=(o,s)=>[(s.x-o.x)*o.cos-(s.z-o.z)*o.sin,(s.x-o.x)*o.sin+(s.z-o.z)*o.cos]
export class Plaza{
  constructor(s){
    this.blocks=facades(s.c,s.blocks);this.sky=skyFor(s.c)
    this.colors=themes[s.c.map-1]||themes[2];this.tree=trees(this.colors[6]);this.yaw=s.heading
  }
  draw(view,s,t,suit,trace,dt,less,drawBoarder){
    const {g,W,H}=view,c=s.c
    let [sky,sun,base,light,brick,paint]=this.colors
    let alt=altitude(s)
    if(!alt&&!s.trucks){
      for(let o of s.obs)if(o.type==='ramp'){
        let [a,d]=loc(o,s)
        if(abs(a)<o.r&&abs(d)<o.length*.5)alt=1.28*(1-abs(d)*2/o.length)
      }
    }
    const diff=s.heading-this.yaw
    if(s.flow)this.yaw=chaseYaw(this.yaw,s,dt,less)
    else this.yaw+=Math.atan2(sin(diff),cos(diff))*min(1,dt*10)
    const angle=this.yaw,si=sin(angle),co=cos(angle)
    let narrow=W/H<.9,F=H*clip(W/H*.85,.57,1.05),horizon=H*(narrow?.35:.327)
    const zoom=s.cutaway?.zoom||0
    let distance=F/(H*((narrow?.13:.156)+zoom*(narrow?.092:.18)))+alt*.35
    const Y=alt*.70+distance*(H*((narrow?.67:.747)-.089*zoom)-horizon)/F
    const origin=groundY(c,s.x,s.z)
    const P=(x,z,y=0)=>{
      if(c.map>=10)y+=groundY(c,x,z)-origin
      let u=x-s.x,v=z-s.z,d=distance+u*si+v*co,k=F/max(.24,d)
      return [W*.5+(u*co-v*si)*k,horizon+(Y-y)*k,k,d]
    }
    const poly=(color,...ps)=>{
      if(ps.every(x=>x[3]<.3)||ps.every(x=>x[1]>H)||ps.every(x=>x[1]<0)||ps.every(x=>x[0]<0)||ps.every(x=>x[0]>W))return
      path(g,color,ps)
    }
    const line=(a,b,color,width)=>{
      if(a[3]<.2&&b[3]<.2)return
      g.beginPath();g.lineWidth=width;g.strokeStyle=color;g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()
    }
    let sw=max(W,H*1.65),sh=horizon*1.07,off=((.4+angle/(2*PI)*2)%1+1)%1
    g.drawImage(this.sky,-off*sw,0,sw+1,sh);g.drawImage(this.sky,sw-off*sw,0,sw+1,sh)
    let ground=g.createLinearGradient(0,horizon,0,H)
    ground.addColorStop(0,base);ground.addColorStop(.38,light);ground.addColorStop(1,base)
    g.fillStyle=ground;g.fillRect(0,horizon+2,W,H)
    // Intersect the pavement grid with the near plane before projecting it.
    function gridline(x,z,x1,z1,col,thickness){
      let a=P(x,z),b=P(x1,z1)
      if(a[3]<1&&b[3]<1)return
      if(a[3]<1||b[3]<1){
        let f=(1-a[3])/(b[3]-a[3]),h=P(mix(x,x1,f),mix(z,z1,f))
        if(a[3]<1)a=h;else b=h
      }
      line(a,b,col,thickness)
    }
    let w=c.w,l=c.length*.5
    const rect=(x,z,dx,dz,col)=>poly(col,P(x,z),P(x+dx,z),P(x+dx,z+dz),P(x,z+dz))
    const paved=c.map===1||c.map===2||c.map===5
    if(paved){
      let road=c.map===1?'#56667a':c.map===2?'#706562':'#453f61'
      for(let j of [-1,1]){
        rect(-w,l*.76*j-9,w*2,18,road)
        rect(w*.63*j-9,-l,18,l*2,road)
      }
      rect(-w,-8,w*2,16,road)
      rect(-8,-l,16,l*2,road)
      for(let z of [-l*.76,0,l*.76]){
        for(let j of [-1,1]){
          for(let i=-6;i<=6;i+=2){
            rect(i-.48,z+j*10-1.5,.96,3,'#f6edd393')
            rect(j*10-1.5,z+i-.48,3,.96,'#f6edd393')
          }
        }
      }
      for(let j of [-1,1]){
        rect(7.55*j,-l,.18,l*2,'#ffbf36cc')
        for(let z=-l+4;z<l;z+=6){
          rect(6.95*j,z,.19,3.4,'#fff4dbb6')
          rect(w*.63*j,z,.2,3.5,'#ffcc43c6')
        }
      }
    }
    if(c.map===2){
      rect(w-2,-l,65,2*l,'#4491b8')
      for(let z=-l;z<l;z+=4)rect(w+4+sin(z*6)*3,z,10,.8,'#b7ecffc9')
    }
    if(c.map===7){
      for(let i=-l;i<l;i+=2)rect(-w,i,2*w,.072,'#040a3080')
      for(let j of [-1,1]){
        for(let a of [8,48,58]){
          rect(a*j-.25,-l,.5,2*l,'#12faff26')
          rect(a*j-.07,-l,.14,2*l,'#7dffffcf')
        }
        for(let z=-90;z<=90;z+=10)rect(j*62,z,1.2,4.4,'#ff819bbb')
      }
    }
    if(c.map===8){
      for(let j of [-1,1])for(let a of [4,40,50,72]){
        rect(a*j-.42,-l,.84,2*l,'#251623a3')
        rect(a*j-.08,-l,.16,2*l,'#ffba61')
        for(let z=-98;z<=98;z+=3)rect(a*j-.7,z,1.4,.2,'#160e1d88')
      }
    }
    if(c.map===9)for(let j of [-1,1]){
      rect(j*11,-l,.44,2*l,'#a239ad')
      rect(j*12,-l,.15,2*l,'#fff7aa')
      for(let z=-78;z<=78;z+=5)rect(j*55,z,3.5,.4,'#753c9c92')
    }
    if(c.map===4)for(let j of [-1,1]){
      rect(j*w*.624-6,-l,12,l*2,'#78340e30')
      rect(j*w*.57,-l,.35,l*2,'#fee392')
      rect(j*w*.68,-l,.35,l*2,'#fee392')
    }
    for(let b of s.blocks){
      rect(b.x-b.hw-2,b.z-b.hl-2,2*b.hw+4,2*b.hl+4,light)
      rect(b.x-b.hw-4,b.z-b.hl-3,2*b.hw+4,2*b.hl+4,'#14273b44')
    }
    for(let j=-110;j<=110;j+=5){
      let col=j%25?'#293b5c24':'#29365846'
      gridline(j,-120,j,120,col,1.2)
      gridline(-105,j,105,j,col,1)
    }
    for(let j of [-1,1]){
      for(let v=-114;v<=114;v+=6){
        let a=j*w*.165
        poly('#ffffff92',P(a,v),P(a+.21,v),P(a+.21,v+3.6),P(a,v+3.6))
        let b=j*w*.83
        poly(paint+'9c',P(b,v),P(b+.38,v),P(b+.38,v+6),P(b,v+6))
      }
    }
    // The glow from the west-facing shop windows falls across the road.
    for(let b of s.blocks){
      let a=b.x-b.hw,z=b.z-b.hl,t=b.z+b.hl
      poly('#10183842',P(a,z),P(a+2*b.hw,z),P(a+2*b.hw-b.h*.93,z-b.h*.55),P(a-b.h*.93,z-b.h*.55),P(a-b.h*.93,t-b.h*.55),P(a,t))
    }
    if(c.map===5)for(let j of [-1,1])rect(-w,l*.37*j-12,w*2,18,'#1212315e')
    if(c.map>=10){
      // Sample the gameplay height field, including the bowl depression.
      // Paint distant cells first. Omit the near plane instead of filling
      // the screen with a triangle behind the chase camera.
      const cells=[],size=c.map===10?2:3
      for(let i=-18;i<18;i++)for(let j=-18;j<18;j++){
        const x=(Math.floor(s.x/size)+i)*size,z=(Math.floor(s.z/size)+j)*size
        if(abs(x)>w||abs(z)>l)continue
        const h=groundY(c,x,z),p=P(x,z)
        if(p[3]<1||p[0]<-p[2]*5||p[0]>W+p[2]*5)continue
        const q=P(x+size,z),r=P(x+size,z+size),u=P(x,z+size)
        if(min(q[3],r[3],u[3])<.3)continue
        if(h||groundY(c,x+size,z+size))cells.push([p[3],h,p,q,r,u])
      }
      cells.sort((a,b)=>b[0]-a[0])
      for(const [,h,p,q,r,u] of cells){
        poly(h<0?'#4299a8aa':'#ffb85c82',p,q,r,u)
        line(p,q,'#ffffff42',1);line(p,u,'#ffffff42',1)
      }
      if(c.map===10||s.lines){
        for(const {points} of s.lines?[{points:bendPoints}]:rims){
          const lift=s.lines?.68:.08
          for(let j=1;j<points.length;j++)line(P(...points[j-1],lift),P(...points[j],lift),'#54ffed',3)
        }
      }
      if(s.lines){
        for(const z of [-121,-109])line(P(-70,z),P(-62,z),'#ffc430',5)
        for(const j of [-1,1])for(const x of [5.8,11])gridline(x*j,-154,x*j,154,'#ffc430',2)
      }
    }
    if(s.port){
      for(let k=-124;k<=-64;k+=10){
        if((k-s.z)*co< -1)continue
        line(P(-12,k,9),P(12,k,9),'#f0ac52',5)
        for(let j of [-1,1]){
          line(P(j*12,k),P(j*12,k,9),'#103540',6)
          line(P(j*12,k,9),P(0,k,14),'#287479',5)
        }
      }
      const o=currentStamp(s)
      if(o)for(let j of [-1,1]){
        const x=o.x+j*(o.length?2.4:5.44),z=o.z-(o.length?o.length/2:6)
        line(P(x,z),P(x,z,2.3),'#ffba2b',4)
      }
    }
    surface(g,s,P,W,H)
    // Steel overpasses on the riverside and underpass routes.
    if(c.map===5||c.map===2){
      for(let z of (c.map===5?[-l*.37,l*.37]:[l*.38])){
        if(abs(z-s.z)<8)continue
        let y=c.map===5?10:14,a=c.map===5?9:6
        for(let j of [-1,1]){
          let start=z+j*a
          poly('#252741',P(-w,start,y),P(w,start,y),P(w,start,y+1.74),P(-w,start,y+1.74))
          line(P(-w,start,y+2.44),P(w,start,y+2.44),'#4e526a',2.3)
          for(let x=-w;x<w;x+=4)line(P(x,start,y),P(x,start,y+2.45),'#31334d',1.8)
          line(P(-w,start,y+.45),P(w,start,y+.45),paint,1.4)
        }
        poly('#171d33',P(-w,z-a,y),P(w,z-a,y),P(w,z+a,y),P(-w,z+a,y))
      }
    }
    const drawables=[],cars=[]
    if(s.lines&&!s.port)traffic(s.t,(x,z,j,i)=>cars.push({x,z,a:j>0?0:PI,type:'car',i}))
    for(let o of this.blocks.concat(s.obs,cars)){
      let [x,y,k,d]=P(o.x,o.z)
      if((o.kind||o.inner)&&((o.x-s.x)*sin(o.a)+(o.z-s.z)*cos(o.a)<0))continue
      if(d < -13||x< -k*16||x>W+k*16||o.cleared)continue
      drawables.push({o,x,y,k,d})
    }
    drawables.sort((a,b)=>b.d-a.d)
    for(let {o,x,y,k,d} of drawables){
      let ca=cos(o.a),sa=sin(o.a)
      const Q=(u,z,h=0)=>P(o.x+u*ca+z*sa,o.z-u*sa+z*ca,h)
      let a=o.w*.498,r=o.r
      if(o.type==='car'&&d>1.5){
        const col=['#35845d','#fbb023','#bf471f'][o.i]
        for(const j of [-1,1]){
          poly(black,Q(-1,j*2),Q(1,j*2),Q(1,j*2,.93),Q(-1,j*2,.93))
          poly(col,Q(-1,j*2,.32),Q(1,j*2,.32),Q(1,j*2,.93),Q(-1,j*2,.93))
          poly(col,Q(j,-2,.12),Q(j,2,.12),Q(j,2,.94),Q(j,-2,.94))
          line(Q(-.91,j*2,.63),Q(-.42,j*2,.63),j>0?'#fffbd1':'#ff6152',k*.15)
        }
        poly(col,Q(-1,-2,.93),Q(1,-2,.93),Q(1,2,.93),Q(-1,2,.93))
        for(const j of [-1,1])poly('#243857',Q(-.94,j*1.4,.94),Q(.94,j*1.4,.94),Q(.8,j,1.57),Q(-.8,j,1.57))
        poly(col,Q(-.8,-1,1.57),Q(.8,-1,1.57),Q(.8,1,1.57),Q(-.8,1,1.57))
      }
      if(o.type==='building'&&o.h){
        if(d<0)continue
        let h=o.h
        const wall=(x1,x2,y1,y2,col)=>poly(col,Q(x1,0,y1),Q(x2,0,y1),Q(x2,0,y2),Q(x1,0,y2))
        if(view.budget<=800000&&d>73){
          wall(-a,a,0,h,o.color||brick)
          wall(-a,a,h-.4,h,paint)
          continue
        }
        if(o.kind){
          const alt=o.j%2===1
          const strip=(x1,x2,y1,y2,col,off)=>poly(col,Q(x1,off,y1),Q(x2,off,y1),Q(x2,off,y2),Q(x1,off,y2))
          const ledge=(y1,y2,off,col)=>poly(col,Q(-a,0,y1),Q(a,0,y1),Q(a,off,y2),Q(-a,off,y2))
          wall(-a,a,0,h,o.color)
          if(o.kind==='shop'||o.kind==='depot'){
            if(d<54){
              for(let v=5.52;v<h-.26;v+=.48)wall(-a,a,v,v+.036,'#411b2440')
              for(let u of [-.98,.98])wall(a*u-.09,a*u+.09,.8,h,'#39132256')
            }
            if(o.j%3===0){
              wall(-a*.53,a*.12,h,h+.82,black)
              wall(-a*.41,a*.02,h+.56,h+1.15,'#794d43')
              wall(a*.42,a*.436,h,h+2.82,black)
              wall(a*.28,a*.58,h+2.2,h+2.24,black)
            }
          }
          if(o.kind==='shop'||o.kind==='depot'){
            wall(-a,a,0,3.7,black)
            for(let j=-1;j<=1;j++){
              let u=a*j*.59
              wall(u-.258*a,u+.258*a,.2,3.2,j===0?'#65728a':'#8bcadf')
              wall(u-.258*a,u+.258*a,1.8,3.21,'#4b6a82')
              wall(u-.234*a,u-.202*a,.5,3.24,'#ffffff84')
              if(j&&d<59){
                poly('#e4faff74',Q(u-.25*a,0,1),Q(u-.09*a,0,1),Q(u+.20*a,0,3.16),Q(u+.04*a,0,3.16))
                wall(u-.25*a,u+.25*a,1.71,1.79,black)
              }
              if(d<92){
                for(let yy=5.84;yy<h-1;yy+=2.57){
                  wall(u-.177*a,u+.177*a,yy,yy+1.67,black)
                  wall(u-.14*a,u+.14*a,yy+.13,yy+1.53,o.kind==='depot'?'#ffbe64':'#59819f')
                  wall(u-.191*a,u+.191*a,yy-.12,yy+.11,'#ffc48e')
                  wall(u-.027*a,u+.027*a,yy,yy+1.54,black)
                }
              }
            }
            let banner=alt?'#184665':'#c64028'
            wall(-a,a,3.63,5.37,banner)
            ledge(3.65,3.25,-1.1,alt?'#178f99':paint)
            strip(-a,a,3.05,3.25,black,-1.1)
            for(let i=-4;i<=4;i+=2){
              let u=a*i/5
              strip(u-.29,u+.29,3,3.25,'#ffeeb3',-1.12)
            }
            wall(-a,a,h-.57,h-.25,'#fee08b')
          }else{
            if(o.kind==='garden'){
              wall(-a,a,0,h,'#154346')
              for(let j=-4;j<=4;j++){
                let pt=Q(j*a/5,0,h-.4)
                disk(g,pt[0],pt[1],k*.89,j%2?'#127452':'#159658')
              }
              wall(-a,a,h-.61,h-.48,'#aef259')
            }
            if(o.kind==='pier')wall(-a,a,0,h,'#5a5875')
            if(o.kind==='stand')wall(-a,a,0,h,alt?'#be332d':'#2f4961')
            for(let n=0;n<10;n++){
              let u=a*(n/5-1)
              wall(u,u+a*.061,0,h,'#151c3842')
            }
            wall(-a,a,.6,1,paint)
            wall(-a,a,h*.42,h*.85,black)
            if(o.kind==='pier')wall(-a,a,h-.9,h-.48,paint)
          }
          wall(-a,a,h-.27,h,black)
          if(d>2&&d<118&&abs(cos(o.a-angle))>.53){
            let p=Q(0,0,o.kind==='shop'||o.kind==='depot'?4.52:h*.63)
            g.fillStyle='#fff5c3';g.font='italic 700 '+min(92,k*1.31)+'px Race';g.textAlign='center'
            g.fillText(o.kind==='shop'?o.name:o.kind==='depot'?'DEPOT  0'+(1+o.j%4):c.map===7?'LANTERN':c.map===8?'IRONWORKS':'SKY GARDEN',p[0],p[1]+k*.42,k*a*1.56*abs(cos(o.a-angle)))
          }
          ledge(1.22,0,-1.8,'#32415a')
          ledge(1.22,1,-.32,paint)
          line(Q(-a,-.05,1.22),Q(a,-.05,1.22),lime,max(1,k*.065))
          continue
        }
        wall(-a,a,0,h,o.color);wall(-a,a,h-.47,h,black);wall(-a,a,4.7,5.05,black)
        wall(-a*.91,a*.91,.3,4.1,black)
        for(let n=-2;n<=2;n++){
          let u=a*n*.35
          wall(u-.145*a,u+.145*a,.6,3.8,n===0?'#795854':'#a3dafa')
          if(d<95){
            wall(u-.145*a,u+.145*a,2.3,3.8,'#4a6580')
            for(let yy=6;yy<h-1.4;yy+=3)wall(u-.105*a,u+.105*a,yy,yy+1.68,c.map>3?'#ffcf76':'#365876')
          }
        }
        wall(-a*.96,a*.96,3.72,5,o.j%2?black:paint)
        if(d>4&&d<112&&abs(cos(o.a-angle))>.48){
          let p=Q(0,0,4.35)
          g.fillStyle='white';g.font='italic 700 '+min(68,k*1.15)+'px Race';g.textAlign='center'
          g.fillText(o.name,p[0],p[1]+k*.39,k*a*1.32)
        }
      }
      if(o.type==='tree'&&d>1.5){
        g.drawImage(this.tree,x-k*o.h*.35,y-k*o.h,k*o.h*.7,k*o.h)
      }
      if(o.type==='lamp'&&d>1.5){
        line(Q(0,0),Q(0,0,7.5),black,k*.147);line(Q(0,0,7.5),Q(1,0,7.5),black,k*.15)
        let p=Q(1,0,7.43);disk(g,p[0],p[1],k*.24,'#fffbb8');halo(g,p[0],p[1],k*.82,'#ffb654')
      }
      if(o.type==='bank'&&d>0){
        poly('#303d59',Q(-a,-.3,2.7),Q(a,-.3,2.7),Q(a,-4.3),Q(-a,-4.3))
        poly(o.j%2?paint:'#bcc6cd',Q(-a,-.3,2.7),Q(a,-.3,2.7),Q(a,-2.3,.89),Q(-a,-2.3,.89))
        line(Q(-a,-.32,2.75),Q(a,-.32,2.75),lime,k*.105)
      }
      if(o.type==='ramp'&&d>-4){
        const half=o.length*.5,baseY=groundY(c,o.x,o.z)
        const deck=(side,v,h=panel(o,v))=>{
          const x=o.x+side*ca+v*sa,z=o.z-side*sa+v*ca
          return P(x,z,h+baseY-groundY(c,x,z))
        }
        poly('#15243e47',Q(-r-1.2,-half-.5),Q(r-.6,-half-.5),Q(r,half),Q(-r-1,half))
        const far=sa*si+ca*co>=0?1:-1
        for(const j of [far,-far]){
          for(let n=0;n<6;n++){
            const a=half*j*n/6,b=half*j*(n+1)/6
            for(const side of [-r,r]){
              poly('#354460',deck(side,a,0),deck(side,b,0),deck(side,b),deck(side,a))
            }
            poly(j===1?'#a57245':'#c48b52',deck(-r,b),deck(r,b),deck(r,a),deck(-r,a))
            line(deck(-r,b),deck(r,b),'#523a32aa',1)
            for(const side of [-r,r])line(deck(side,b),deck(side,a),n%2?'#fff6dd':'#ff5718',max(1,k*.11))
          }
          for(const u of [1.3,2.7]){
            const v=u+.83
            poly('#fff9e5',deck(-1.59,v*j),deck(0,u*j),deck(1.59,v*j),deck(0,(u+.5)*j))
          }
        }
        const a=deck(-r,0,capHeight),b=deck(r,0,capHeight)
        line(a,b,'#4b5366',max(2.5,k*.21))
        line(a,b,'#ff5718',max(1.7,k*.135))
      }
      if(o.type==='rail'&&d>-8){
        let b=o.length*.5
        if(o.ledge)poly('#696864',Q(-.62,-b,.67),Q(.62,-b,.67),Q(.62,b,.67),Q(-.62,b,.67))
        for(let h=-b;h<=b+.02;h+=b*.5)line(Q(0,h),Q(0,h,.67),black,max(1.2,Q(0,h)[2]*.127))
        poly('#1a253a63',Q(0,-b),Q(0,b),Q(-.4,b),Q(-.4,-b))
        for(let [h,v,col] of [[.53,.146,black],[.641,.124,'#fe5a16'],[.696,.064,'#fff3b1']]){
          poly(col,Q(-v,-b,h),Q(v,-b,h),Q(v,b,h),Q(-v,b,h))
        }
      }
      if(o.type==='pad')poly(lime,Q(-2,-2),Q(2,-2),Q(2,2),Q(-2,2))
      if(o.type==='star'&&d>1.8){
        let [X,Y]=Q(0,0,2+.18*sin(t*4+o.id)),rad=clip(k*.88,6,55)
        halo(g,X,Y,rad*1.67,'#ffd322')
        for(let j of [1,.79]){
          let pts=Array.from({length:10},(_,n)=>{
            let u=n*PI/5+sin(t*3)*.19,v=j*rad*(n%2===0?1:.53)
            return [X+sin(u)*v,Y-cos(u)*v]
          })
          path(g,j===1?black:'#ffeb27',pts)
        }
      }
    }
    if(s.dynamics?.tracks.length)skidCanvas(g,s,P)
    if(s.contact?.marks.length)flatPaint(g,s,P,less)
    let ghost=ghostAt(trace,s.t)
    if(ghost){
      let [x,y,k,d]=P(ghost.x,ghost.z,ghost.air)
      if(d>distance+.13&&d<70){
        g.globalAlpha=.31;rider(g,x,y,k,{...ghost,c},2,t,(c.gear==='skate'?1:0)+angle-ghost.heading);g.globalAlpha=1
      }
    }
    const shadowHeight=s.trucks?.face?alt:0
    let [x,y,k]=P(s.x,s.z,shadowHeight)
    let shadow=(dx,dz)=>P(s.x+dx,s.z+dz,shadowHeight)
    let cast=1+alt*.35
    poly('#10183354',shadow(-.25,-.16),shadow(-cast-.34,-cast*.65),shadow(-cast-.25,-cast*.95),shadow(-cast+.24,-cast*.97),shadow(-cast+.34,-cast*.57),shadow(.31,-.12))
    softShadow(g,x,y,k,alt-shadowHeight,-.08)
    if(!s.air)disk(g,x,y,k*.48,'#14213344',.09*k)
    let p=P(s.x,s.z,alt)
    if(s.dynamics?.spill){
      const b=s.dynamics.spill.deck
      const deck=P(b.x,b.z,b.y-groundY(c,b.x,b.z))
      if(deck[3]>.65)rider(g,deck[0],deck[1],deck[2],{c,deckOnly:true,flip:b.pitch},suit,t,1.02+angle-b.yaw)
      rider(g,p[0],p[1],k,s,suit,t,(1.02+angle-s.heading)*(1-zoom)+.26*zoom)
    }else if(s.trucks&&(s.trucks.face||s.flow.load>.025))rider(g,p[0],p[1],k,s,suit,t)
    else drawBoarder(g,p[0],p[1],k,s,suit,t,true)
    if(!less&&s.rail)sparks(g,p[0],p[1],k,t)
    let sunX=(1216/2048-off)*sw
    lightPass(g,W,H,s,sunX<-.27*W?sunX+sw:sunX,c.map<5)
    mapInset(g,W,H,s,ghost)
  }
}
export function mapInset(g,W,H,s,ghost){
  if(s.cutaway)return
    const c=s.c
    // An always north-up inset makes the five collectible spots navigable.
    const size=clip(min(W,H)*.18,74,127),mx=W-size*.5-W*.033,my=max(H*.125+10,68)+size/2
    g.save();g.translate(mx,my)
    g.fillStyle='#06172ddd';g.fillRect(-size/2,-size/2,size,size)
    g.strokeStyle='#ebf5ff73';g.lineWidth=1;g.strokeRect(-size/2,-size/2,size,size)
    const mapX=u=>u*size/c.width,mapY=z=>-z*size/c.length
    if(c.map===10){
      g.strokeStyle='#62ebfb';g.lineWidth=1.45
      for(const line of rims){
        g.beginPath()
        for(const [x,z] of line.points)g.lineTo(mapX(x),mapY(z))
        g.closePath();g.stroke()
      }
    }
    g.fillStyle='#727f9eab'
    for(let b of s.blocks)g.fillRect(mapX(b.x-b.hw),mapY(b.z+b.hl),mapX(2*b.hw),-mapY(2*b.hl))
    for(let o of s.obs){
      if(o.cleared)continue
      g.save();g.translate(mapX(o.x),mapY(o.z));g.rotate(o.a)
      if(o.type==='star')disk(g,0,0,3,'#ffe125')
      else{g.fillStyle=o.type==='rail'?'#ff7239':'#92a3bc';g.fillRect(-1.25,-3,2.5,6)}
      g.restore()
    }
    if(s.lines){
      g.beginPath();g.strokeStyle='#ff7743';g.lineWidth=1.45
      for(const [x,z] of bendPoints)g.lineTo(mapX(x),mapY(z))
      g.stroke()
      if(s.port){
        g.fillStyle='#43b7c780'
        g.fillRect(mapX(-129),mapY(-29),mapX(22),-mapY(127))
        g.fillRect(mapX(-12),mapY(-64),mapX(24),-mapY(60))
        if(s.port.order){
          g.strokeStyle='#ffcf6c';g.lineWidth=2;g.beginPath()
          for(const [i,id] of s.port.order.entries()){
            if(i===3&&s.port.side){
              g.lineTo(0,mapY(47));g.lineTo(mapX(s.port.side*116),mapY(47))
            }
            g.lineTo(mapX(stamps[id].x),mapY(stamps[id].z))
          }
          g.stroke()
        }
      }
      const o=s.port?crossingGuide(s)||pinRoute(s)||currentStamp(s):targetSpot(s)
      if(o&&!s.duel){
        g.beginPath();g.setLineDash([2,3]);g.moveTo(mapX(s.x),mapY(s.z));g.lineTo(mapX(o.x),mapY(o.z))
        for(let q=o.next;q;q=q.next)g.lineTo(mapX(q.x),mapY(q.z))
        g.strokeStyle='#82ffec';g.stroke();g.setLineDash([])
        g.beginPath();g.arc(mapX(o.x),mapY(o.z),5.5,0,2*PI);g.lineWidth=2;g.stroke()
        if(o.next){
          const goal=currentStamp(s)
          disk(g,mapX(goal.x),mapY(goal.z),3.2,'#ffcf6c')
        }
      }
    }
    if(ghost){
      disk(g,mapX(ghost.x),mapY(ghost.z),4.2,'#081629')
      disk(g,mapX(ghost.x),mapY(ghost.z),3,'#4ceeff')
    }
    g.translate(mapX(s.x),mapY(s.z));g.rotate(s.heading)
    path(g,lime,[[0,-7],[5,5],[0,3],[-5,5]])
    g.restore()
}
