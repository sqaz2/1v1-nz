import {Studio} from './studio.mjs'
import {height,centre,bend,bank,rand,clip,mix,ghostAt,altitude} from './tour.mjs'
import {surface,lightPass,softShadow,sparks} from './light.mjs'
import {Plaza} from './town.mjs'
import {bitmap,path,populate,trees,greenTrees,crags,stones,hut,panorama} from './scenery.mjs'
import {rider} from './rider.mjs'

const {sin,cos,PI,abs,max,min,floor}=Math
const dark='#101f38',lime='#e0ff25'
function line(g,c,width,...a){
  g.beginPath();g.lineWidth=width;g.strokeStyle=c;g.moveTo(a[0][0],a[0][1])
  for(let i=1;i<a.length;i++)g.lineTo(a[i][0],a[i][1])
  g.stroke()
}
function oval(g,x,y,w,h,c,rot=0){
  g.beginPath();g.ellipse(x,y,w,h,rot,0,2*PI);g.fillStyle=c;g.fill()
}
function rampY(s){
  if(s.air)return 0
  for(let o of s.obs)if(o.type==='ramp'&&o.z>=s.z&&o.z-s.z<9&&abs(o.x-s.x)<o.r)return (1-(o.z-s.z)/9)**1.55*1.24
  return 0
}
function mark(g,x,y,scale,clr){
  g.save();g.translate(x,y);g.scale(scale,scale)
  path(g,clr,[[-.51,.26],[-.09,-.29],[.04,-.07],[.18,-.26],[.48,.26],[.26,.26],[.17,.05],[.02,.26],[-.1,.06],[-.27,.26]])
  g.restore()
}
// Scaled sprite levels avoid repeatedly filtering full-resolution trees in the distance.
const levels=new Map()
function texture(img,height){
  if(height>img.height*.56)return img
  let set=levels.get(img)
  if(!set){set=[img];levels.set(img,set)}
  let level=0
  while(level<4&&height<set[level].height*.56){
    let a=set[level++]
    if(!set[level]){
      const b=bitmap(Math.ceil(a.width*.5),Math.ceil(a.height*.5))
      b.getContext('2d').drawImage(a,0,0,b.width,b.height)
      set[level]=b
    }
  }
  return set[level]
}
// Cache repeated grounded poses. Air rotations, grabs, bails and rails are live joint poses.
const poses=new Map()
function drawBoarder(g,x,y,h,r,suit,t,me){
  if(r.air||r.fall||r.rail||r.manual||r.weight>.02){rider(g,x,y,h,r,suit,t);return}
  const steps=me?12:3,lean=Math.round(steps*r.lean)/steps,boost=!!r.boosting
  const size=me?194:100
  let gear=r.c?.gear||r.gear||'snow',frame=0
  const key=[gear,frame,suit,size,lean,boost].join('/')
  let sprite=poses.get(key)
  if(!sprite){
    sprite=bitmap(2.85*size,2.65*size)
    rider(sprite.getContext('2d'),1.425*size,2.02*size,size,{lean,boosting:boost,gear},suit,frame*.785/6.7)
    if(poses.size>36)poses.delete(poses.keys().next().value)
    poses.set(key,sprite)
  }
  const dy=h*(1+.017*sin(t*5.7))
  g.drawImage(sprite,x-1.425*h,y-2.02*dy,h*2.85,dy*2.65)
}
export class View{
  constructor(canvas){
    this.el=canvas;this.g=canvas.getContext('2d',{alpha:false})
    this.studio=new Studio()
    this.graphics='auto'
    this.budget=1960000;this.resize()
    this.spray=[]
  }
  resize(){
    let w=this.W=this.el.clientWidth||innerWidth,h=this.H=this.el.clientHeight||innerHeight
    let ratio=min(devicePixelRatio||1,2.2,Math.sqrt(this.budget/(w*h)))
    this.ratio=ratio;this.el.width=Math.round(w*ratio);this.el.height=Math.round(h*ratio)
    this.g.setTransform(this.el.width/w,0,0,this.el.height/h,0,0)
  }
  course(s){
    this.studio.course(s)
    this.town=s.c.town?new Plaza(s):null
    this.env=s.c.town?[]:populate(s.id).concat(s.obs).sort((a,b)=>b.z-a.z)
    this.slow=0;this.lastFrame=null;this.spray=[];this.last=-1;this.heading=0;this.cameraX=0
  }
  burst(s,n){
    if(this.town)return
    while(n-->0)this.spray.push({x:s.x+Math.random()-.5,z:s.z-Math.random()*.4,y:.07,vx:(Math.random()-.5)*5-s.lean*2,vy:Math.random()*3+1,life:.38,size:.025+Math.random()*.08})
  }
  draw(s,clock,suit,trace,less=false){
    let {g,W,H}=this,c=s.c,dt=clip(s.t-this.last,0,.085)
    if(this.last===-1)dt=0
    this.last=s.t
    // Respond during the countdown too, before the player needs to steer.
    const interval=this.lastFrame===null?0:clock-this.lastFrame
    if(s.cutaway)dt=clip(interval,0,.085)
    this.lastFrame=clock
    if(this.studio.draw(this,s,clock,suit,trace,dt,less,interval))return
    if(interval>.039)this.slow++
    else this.slow=max(0,this.slow-.29)
    if(this.slow>=12&&this.budget>600000){
      this.budget=Math.max(550000,Math.min(W*H*this.ratio*this.ratio*.69,this.budget*.62))
      this.slow=0;this.resize()
    }
    if(this.town)return this.town.draw(this,s,clock,suit,trace,dt,less,drawBoarder)
    let narrow=W/H<.9,alt=altitude(s)+rampY(s)
    let lens=min(1.16,max(.62,W/H*.9)),focus=H*lens
    let far=s.id===4?110:this.budget<=800000?128:172
    this.heading=mix(this.heading,(centre(c,s.z+32)-centre(c,s.z))/32*.74,dt*4.8)
    this.cameraX=mix(this.cameraX,s.x,dt*9.7)
    const follow=(this.cameraX*.62+s.x*.38),yaw=this.heading
    let boost=clip((s.v-c.base)/10)
    let camDist=focus/(H*(narrow?.134:.156))+(less?0:boost*.63)+alt*.38
    let horizon=H*((narrow?.372:.36)+.005*cos(s.z*.03)+(less?0:s.lean*.004))
    const target=(narrow?.68:.753)*H
    let camY=height(s.z)+alt*.74+camDist*(target-horizon)/focus
    const proj=(x,z,y=0)=>{
      let d=(z-s.z)+camDist,scale=focus/max(.65,d)
      return [W*.5+(x-follow-yaw*(z-s.z))*scale,horizon+(camY-height(z)-y)*scale,scale]
    }
    let art=panorama(s.id)
    g.fillStyle=c.sky;g.fillRect(0,0,W,H)
    if(art){
      let aw=max(W*1.21,H*1.48),ah=max(H*.495,min(H*.63,aw*art.height/art.width))
      let left=(W-aw)*(.5+.32*sin(s.z*.004+s.id*2)+yaw*.4)
      g.drawImage(art,left,horizon-ah*.804,aw,ah)
    }
    if(s.id===1||s.id===5||s.id===6||s.id===16){
      let x=W*(.69-yaw*.52),y=H*.142,R=H*.21
      let sun=g.createRadialGradient(x,y,0,x,y,R)
      sun.addColorStop(0,'#fffab6bb');sun.addColorStop(1,'#ff6f4000')
      g.fillStyle=sun;g.fillRect(x-R,y-R,R*2,R*2)
      oval(g,x,y,H*.039,H*.039,'#fff6c6')
    }
    let sky=g.createLinearGradient(0,horizon-H*.105,0,horizon+H*.046)
    sky.addColorStop(0,c.ice+'00');sky.addColorStop(1,c.ice)
    g.fillStyle=sky;g.fillRect(0,horizon-H*.105,W,H*.2)
    g.fillStyle=c.light;g.fillRect(0,horizon+H*.024,W,H)
    let snow=g.createLinearGradient(0,horizon,0,H)
    snow.addColorStop(0,c.ice);snow.addColorStop(.45,c.light);snow.addColorStop(1,c.ice)
    g.fillStyle=snow;g.fillRect(0,horizon+2,W,H)
    const road=(z,off,y=0)=>proj(centre(c,z)+off,z,y)
    const stripe=(a,b,z,z2,col,extra=0)=>path(g,col,[road(z,a),road(z,b),road(z2,b+extra),road(z2,a+extra)])
    // Spline edges, snowbanks, groomer grooves and ice fragments.
    let start=floor((s.z-camDist)/4)*4
    for(let z=start+far+4-(far%4);z>=start;z-=4){
      if(z+4<s.z-camDist+.2)continue
      let p=road(z+4,0)
      if(p[1]>H+8)continue
      let rng=rand(z*1157+24690)
      for(let j of [-1,1]){
        let w=c.w*j
        path(g,c.dirt?'#66823b':c.ice,[road(z,w),road(z+4,w),road(z+4,w+15*j,3.6),road(z,w+15*j,3.6)])
        path(g,c.shadow+'42',[road(z,w),road(z+4,w),road(z+4,w+5*j,1.4),road(z,w+7*j,1.56)])
        stripe(w-j*.32,w+j*.06,z,z+4,c.dirt?'#a37c3c':c.edge+'e6')
        stripe(w-j*.94,w-j*.80,z,z+4,c.edge+'70')
        if(c.dirt){
          stripe(.59*j,1.04*j,z,z+4,'#59260823')
          stripe(3.1*j,3.57*j,z,z+4,'#70432b25')
          if(z-s.z<52)for(let n=0;n<6;n++){
            let a=w*rng(),b=z+4*rng()
            path(g,'#613e2b61',[road(b,a),road(b,a+.12),road(b+.17,a+.1)])
          }
        }
        if((z%20+20)%20===0)stripe(w-j*1.3,w-j*.42,z,z+1.2,c.edge+'80')
        stripe(w-j*2,w-j*1.6,z,z+4,c.ice+'88')
        if(z-s.z<54){
          for(let i=0;i<5;i++){
            let f=w*rng(),a=z+rng()*3.8,len=rng()*3+.2
            stripe(f,f+j*(.02+rng()*.08),a,a+len,i%2?(c.dirt?'#f0d68152':'#ffffff85'):c.shadow+'27',.06)
          }
          for(let i=0;i<3;i++){
            let off=(i+.4)*.23*w
            stripe(off,off+.056,z,z+4,c.shadow+'1d')
            stripe(off+.14,off+.18,z,z+4,c.shadow+'15')
          }
          let u=4*sin(z*.026+j)+j*3,v=4*sin((z+4)*.026+j)+j*3
          stripe(u,u+.085,z,z+4,c.shadow+'38',v-u)
        }
      }
    }
    // Cast broken treeline shadows across the trail. The sun stays on
    // the same side of the valley as the rider changes direction.
    for(let z=floor((s.z-6)/7)*7;z<s.z+77;z+=7){
      let rng=rand((z+375)*42713+c.seed),w=c.w
      let reach=rng()*(c.dirt?1.72:1.22)*w
      let base=centre(c,z)+w+1
      if(reach<2)continue
      let points=[]
      for(let j=0;j<10;j++){
        let f=j/10,tip=base-reach*(f+rng()*.128)
        points.push(proj(tip,z+f*6+(1-f)*rng()*3.7))
      }
      for(let j=10;j>=0;j--){
        let f=j/10
        points.push(proj(base-reach*f,z+f*6-(1-f)*rng()*2.6))
      }
      path(g,c.dirt?'#291c303d':c.shadow+'2c',points)
    }
    surface(g,s,proj,W,H)
    // A faint racing line runs into the next pair of slalom gates.
    let upcoming=s.obs.filter(o=>o.type==='gate'&&o.z>s.z)
    if(upcoming.length){
      let o=upcoming[0],z=Math.min(o.z,s.z+105),col=o.i%2?'#f74c19':'#007aff'
      let dest=mix(s.x,o.x,(z-s.z)/(o.z-s.z))
      let P=(a,dx)=>proj(mix(s.x,dest,a)+dx,mix(s.z,z,a))
      for(let j=1;j<14;j++){
        let a=j/14,b=a+.034
        path(g,col+'67',[P(a,-.08),P(a,.08),P(b,.08),P(b,-.08)])
      }
    }
    for(let j=1;j<s.track.length;j++){
      let a=s.track[j-1],b=s.track[j]
      if(a[2]||b[2]||a[1]<s.z-camDist+.2)continue
      path(g,c.shadow+'6b',[proj(a[0]-.12,a[1]),proj(b[0]-.12,b[1]),proj(b[0]+.12,b[1]),proj(a[0]+.12,a[1])])
      line(g,'#ffffff',1.8,proj(a[0]-.12,a[1]),proj(b[0]-.12,b[1]))
    }
    let racers=[...s.bots.map((b,i)=>({...b,type:'rider',style:b.suit})),{type:'me',x:s.x,z:s.z}]
    let ghost=ghostAt(trace,s.t)
    if(ghost&&abs(ghost.z-s.z)+abs(ghost.x-s.x)>.95)racers.push({...ghost,type:'ghost'})
    let things=this.env.filter(o=>o.z+(o.type==='rail'?17:0)>s.z-camDist+1&&o.z<s.z+far)
    things.push(...racers)
    things.sort((a,b)=>b.z-a.z)
    for(let o of things){
      let {x,z,type}=o
      if(type==='rail')z=max(z,s.z-camDist+1.1)
      let dist=z-s.z
      if(dist<=-camDist+1||dist>far)continue
      let wild=type==='tree'||type==='boulder'||type==='lodge'
      let by=wild?bank(c,x,z)*.55:0
      let [X,Y,S]=proj(x,z,by)
      let pad=S*(type==='gate'?5.5:wild?o.h*(type==='tree'?.25:.82):type==='ramp'?4:2.6)
      if(!['lift','finish','rail'].includes(type)&&(X+pad<0||X-pad>W))continue
      let fog=clip((dist-17)/(far-14))
      g.globalAlpha=1-fog*(s.id===4?.96:.87)
      let Q=(a,b,d=0)=>proj(x+a,z+d,by+b)
      if(wild||type==='fir'||type==='rock'){
        let fir=type==='tree'||type==='fir',rock=type==='rock'||type==='boulder',h=S*(o.h||(fir?5.1:1.49))
        let w=h*(fir?.475:rock?1.57:1.41)
        if(h<8)continue
        if(dist<95){
          let len=type==='tree'?o.h*.7:type==='fir'?3.7:2
          path(g,c.shadow+'50',[Q(.16,0,-.48),Q(-len,0,.4),Q(-len*.68,0,1.6),Q(.3,0,.58)])
          oval(g,X,Y,w*.38,h*.049,c.shadow+'72')
        }
        let img=fir?(c.dirt?greenTrees:trees)[o.index??3]:rock?(c.dirt?crags:stones)[o.index??0]:hut
        g.drawImage(texture(img,h*this.ratio),X-w*.5,Y-h*.954,w,h)
        if(type==='fir'||type==='rock'){
          line(g,'#fc501d',max(S*.062,1),Q(-o.r,0),Q(o.r,0))
          if(dist<56){
            for(let j of [-1,1]){
              let a=o.r*j
              line(g,'#ff531b',S*.077,Q(a,0),Q(a,.84))
              line(g,'#fff',S*.08,Q(a,.46),Q(a,.61))
            }
          }
        }
      }else if(type==='flag'||type==='post'){
        let h=type==='post'?1.21:4.35
        line(g,c.shadow+'64',S*.068,Q(0,0),Q(-1.3,0,.3))
        line(g,dark,max(1,S*.069),Q(0,0),Q(0,h))
        if(type==='flag'){
          let j=o.j,m=(z-10)%100===0,clr=m?lime:dark
          path(g,clr,[Q(0,1.08),Q(0,h),Q(j*.56,h+.03),Q(j*.98,h-.26),Q(j*.93,1.58)])
          path(g,m?dark:lime,[Q(0,1.5),Q(0,1.3),Q(j*.93,1.81),Q(j*.93,2.01)])
          mark(g,X+j*.46*S,Y-3.42*S,S*.8,m?dark:lime)
        }else{
          line(g,z%20===0?'#ff5427':c.edge,max(1,S*.13),Q(0,.18),Q(0,h))
          line(g,'white',max(1,S*.14),Q(0,.81),Q(0,.93))
        }
      }else if(type==='bend'){
        let j=o.j
        path(g,dark,[Q(-1,1.25),Q(1,1.25),Q(1,2.7),Q(-1,2.7)])
        for(let u of [-.57,.18])line(g,lime,.23*S,Q(-u*j,1.48),Q(-(u+.47)*j,1.98),Q(-u*j,2.48))
      }else if(type==='lift'){
        for(let j of [-1,1]){
          let xx=j*(c.w+2.4)
          line(g,dark,.27*S,Q(xx,0),Q(xx,11.5));line(g,dark,.31*S,Q(xx-.6,11.45),Q(xx+.6,11.45))
        }
        line(g,dark,max(1,S*.055),Q(-46,11.6),Q(46,11.6))
        for(let j=-1;j<=1;j++){
          let u=(clock*2.2+z)%13-6.5+j*13,a=Q(u,10),w=S*1.87
          line(g,dark,S*.11,Q(u,11.6),a)
          g.fillStyle='#ee4925';g.fillRect(a[0]-w/2,a[1],w,1.56*S)
          g.fillStyle=dark;g.fillRect(a[0]-w*.5,a[1]+.19*S,w,.86*S)
          g.fillStyle='#aff1ff';g.fillRect(a[0]-w*.42,a[1]+.27*S,w*.56,.58*S)
        }
      }else if(type==='gate'){
        let col=o.cleared?'#08bd92':o.i%2?'#ff4e1c':'#0064f6',r=o.r
        path(g,col+'66',[Q(-r,.012,-.58),Q(r,.012,-.58),Q(r,.012,.64),Q(-r,.012,.64)])
        line(g,col,S*.074,Q(-r,0),Q(r,0))
        for(let j of [-1,1]){
          let a=r*j,b=a+1.12*j
          line(g,dark,max(1,S*.084),Q(a,0),Q(a,3.5))
          line(g,col,max(1,S*.147),Q(a,0),Q(a,1.3))
          path(g,col,[Q(a,1.35),Q(a,3.6),Q(b,3.47),Q(b,1.27)])
          line(g,'white',.11*S,Q(a,1.58),Q(b,1.5))
          mark(g,X+(a+b)*.5*S,Y-2.66*S,.9*S,'white')
        }
      }else if(type==='pad'){
        let r=o.r
        path(g,dark,[Q(-r,0,-3),Q(r,0,-3),Q(r,0,3),Q(-r,0,3)])
        for(let u of [-2.6,-.86,.9]){
          path(g,lime,[Q(-r,.012,u),Q(0,.012,u+1),Q(r,.012,u),Q(r,.012,u+.96),Q(0,.012,u+1.96),Q(-r,.012,u+.96)])
        }
      }else if(type==='ramp'){
        if(dist<-.1)continue
        let w=o.r
        let A=(u,v)=>Q(u,1.24*v**1.55,9*v-9)
        for(let i=4;i>=1;i--){
          let a=i*.25,b=a-.25
          path(g,i===4?c.edge:c.dirt?(i%2?'#9a6233':'#ac7644'):'#a4cee9',[A(-w,a),A(w,a),A(w,b),A(-w,b)])
          for(let j of [-1,1])line(g,dark,S*.105,A(w*j,a),A(w*j,b))
        }
        for(let a of [.18,.46,.76])path(g,'#fff',[A(-1.8,a),A(0,a+.1),A(1.8,a),A(1.8,a+.084),A(0,a+.184),A(-1.8,a+.084)])
        line(g,lime,S*.13,A(-w,1),A(w,1))
      }else if(type==='rail'){
        let rem=o.z+17-z
        for(let u of [0,5,11,16.85]){
          let a=o.z+u-z
          if(a>=0)line(g,dark,.13*Q(0,0,a)[2],Q(0,0,a),Q(0,.72,a))
        }
        for(let [y,w,color] of [[.62,.16,dark],[.73,.13,c.dirt?'#714027':'#ff581d'],[.78,.057,'#fff']]){
          path(g,color,[Q(-w,y),Q(w,y),Q(w,y,rem),Q(-w,y,rem)])
        }
      }else if(type==='finish'){
        for(let j of [-1,1])line(g,dark,S*.67,Q(c.w*j,0),Q(c.w*j,7))
        path(g,dark,[Q(-c.w,4.5),Q(c.w,4.5),Q(c.w,7),Q(-c.w,7)])
        g.font='italic bold '+(S*2.2)+'px Race';g.fillStyle=lime;g.textAlign='center';g.fillText('FINISH',X,Y-5*S)
        for(let i=0;i<36;i++)for(let j=0;j<2;j++){
          let a=c.w*(i/18-1),b=a+c.w/18
          path(g,(i+j)%2?dark:'#fff',[Q(a,0,j),Q(b,0,j),Q(b,0,j+1),Q(a,0,j+1)])
        }
      }else if(['me','ghost','rider'].includes(type)){
        let me=type==='me',shade=type==='ghost',a=me?alt:o.air
        if(!me&&dist<-.65)continue
        if(!me&&dist<1&&abs(s.x-x)<1.15)g.globalAlpha=.28
        if(shade)g.globalAlpha=.28
        if(dist<30)softShadow(g,X,Y,S,a,-.11)
        if(!shade){
          let sh=(u,v)=>Q(u-a*.72,0,v+a*.24)
          path(g,c.shadow+'79',[sh(-.32,-.16),sh(-1.2,.24),sh(-1.53,.06),sh(-1.64,.18),sh(-1.41,.53),sh(-1.77,.54),sh(-1.96,.71),sh(-1.85,.98),sh(-1.53,.93),sh(-1.42,1.19),sh(-.97,1.24),sh(-1.14,.89),sh(-.14,.34)])
          if(!a)oval(g,X,Y+.02*S,S*.63,S*.103,'#1b356887',-.26)
        }
        if(dist>65){
          line(g,dark,max(2,S*.55),Q(0,0),Q(.01,1.75))
          line(g,['#ed5352','#befe04','#007cfe','#c169f0'][o.style??2],max(2,S*.62),Q(0,.75),Q(0,1.45))
        }else drawBoarder(g,X,Y-a*S,S,me?s:{...o,gear:c.gear},me?suit:shade?2:o.style,clock,me)
        if(me&&s.rail&&!c.dirt&&!less)sparks(g,X,Y-a*S,S,clock)
        if(!me&&dist>2&&dist<42){
          let ty=Y-S*(a+2.23),k=clip(S*.21,10,14),label=shade?(s.duel?'P1':'PB'):o.name.toUpperCase()
          g.font='bold '+k+'px Body';g.textAlign='center';g.fillStyle=dark
          g.fillRect(X-k*1.54,ty-k*1.26,k*3.08,k*1.56)
          g.fillStyle='#fff';g.fillText(label,X,ty-k*.11)
        }
      }
    }
    g.globalAlpha=1
    if(!less&&!s.air&&!s.rail&&s.v>8&&dt>0)this.burst(s,Math.round(dt*(25+abs(s.lean)*110+(s.fall?130:0))))
    for(let p of this.spray){
      p.x+=p.vx*dt;p.vy-=12*dt;p.y+=p.vy*dt;p.life-=dt
      if(p.z<=s.z-camDist+.6)continue
      let [x,y,r]=proj(p.x,p.z,p.y)
      g.globalAlpha=clip(p.life*2.4)
      oval(g,x,y,r*p.size,r*p.size*.66,c.dirt?'#cf9864':'#fff',-.35)
    }
    this.spray=this.spray.filter(p=>p.life>0&&p.z>s.z-camDist)
    g.globalAlpha=1
    if(s.id!==4)lightPass(g,W,H,s,W*(.69-yaw*.52),s.id!==8&&s.id!==5)
    if(s.id===4){
      let fog=g.createLinearGradient(0,0,0,H*.78)
      fog.addColorStop(0,'#e5f1ff38');fog.addColorStop(.43,'#e2f5ffa8');fog.addColorStop(1,'#ecffff00')
      g.fillStyle=fog;g.fillRect(0,0,W,H*.78)
      let rng=rand(832)
      for(let i=0;i<160;i++){
        let a=(rng()+clock*(.32+rng()*.19))%1*W,b=(rng()+clock*.34)%1*H
        line(g,'#ffffffa8',rng()*2+.6,[a,b],[a+7,b+3])
      }
    }
    if(!less&&boost>.11){
      let rng=rand(113)
      for(let j=0;j<40;j++){
        let u=(j%2?1:-1)*(W*.28+rng()*.58*W),v=H*(rng()-.41),f=(clock*2.4+rng())%.54+.65
        g.globalAlpha=boost*.64
        line(g,'#fff',rng()*2+.5,[W/2+u*f,horizon+v*f],[W/2+u*(f+.15),horizon+v*(f+.15)])
      }
      g.globalAlpha=1
    }
  }
}
