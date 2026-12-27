import {sprays} from './paint.mjs'
// Render-only layer. Cameras, effects and quality changes never advance the fixed-tick simulation.
import {slope,groundY} from './lines.mjs'
import {boardYaw,chaseYaw} from './presentation.mjs'
import {height,bank,bend,clip,mix,altitude,ghostAt,rand} from './tour.mjs'
import {accelerator} from './gpu.mjs'
import {Mesh,GHOST,STATIC,CONTACT} from './mesh.mjs'
import {athlete,looseDeck} from './athlete.mjs'
import {skidMesh} from './skids.mjs'
import {features,approach,alpine,chaseLift} from './terrain.mjs'
import {district} from './district.mjs'
import {loadMaterials} from './materials.mjs'
import {mapInset} from './town.mjs'
import {halo,sparks} from './light.mjs'

const {sin,cos,PI,abs,max,min,hypot}=Math
function sky(g,w,h,yaw,horizon,s,skies,t){
  const map=s.c.map,night=map===7||s.id===8,dusk=map===3||map===8||map===14||map===12||map===2||s.id===5||s.id===1||s.id===6
  const src=map?(dusk||night?skies.venice_sunset:skies.kloofendal_48d_partly_cloudy_puresky):skies.lago_disola
  g.fillStyle=night?'#1d284b':dusk?'#f6cfa8':'#bed7ed'
  g.fillRect(0,0,w,h)
  if(src){
    const sw=max(w*(map?3.8:3.75),h*(map?2.84:3.93)),sh=sw/4
    const offset=map?(dusk?.65:.556):[.718,.664,.751,.584,.65,.738,.702,.69,.771][s.id]
    let left=w*.5-sw*(offset+yaw/(2*PI)),top=horizon-sh*(map?.898:.9)
    left=((left%sw)+sw)%sw-sw
    g.drawImage(src,left,top,sw,sh)
    if(left+sw<w)g.drawImage(src,left+sw-.5,top,sw,sh)
  }
  if(s.id===4||night||dusk&&!map){
    const bg=g.createLinearGradient(0,0,0,horizon+18)
    bg.addColorStop(0,s.id===4?'#677a90fb':night?'#020a25fe':s.id===5?'#351758ee':'#5a79a24a')
    bg.addColorStop(1,s.id===4?'#c4d6e1c7':night?'#493768b3':'#ff935980')
    g.fillStyle=bg;g.fillRect(0,0,w,horizon+18)
  }
  if(!map){
    let mist=g.createLinearGradient(0,horizon*.53,0,horizon*1.05)
    mist.addColorStop(0,'#d8e5f000')
    mist.addColorStop(1,night?'#282c58d6':dusk?'#f3d1c6cc':'#c4d8e8df')
    g.fillStyle=mist;g.fillRect(0,0,w,horizon*1.05)
  }
  if(night){
    const rng=rand(64)
    g.fillStyle='#ffffffa6'
    for(let i=0;i<124;i++)g.fillRect((rng()*w-yaw*w*.7+w*20)%w,rng()*horizon,1.31,1.31)
    if(!map){
      g.globalCompositeOperation='screen'
      for(let i=0;i<180;i++){
        const u=i/180,v=(.35+.17*sin(u*7+t*.19)+.05*sin(u*15))*horizon
        let glow=g.createLinearGradient(0,v-horizon*.56,0,v+22)
        glow.addColorStop(0,'#0ba4ef00');glow.addColorStop(.72,'#13e6af33');glow.addColorStop(.89,'#4af1b85c');glow.addColorStop(1,'#6dffef00')
        g.fillStyle=glow;g.fillRect(w*u,0,w/180+1,v+22)
      }
      g.globalCompositeOperation='source-over'
    }
  }
}
function grade(g,w,h,s,t,less){
  const night=s.c.map===7||s.id===8
  if(s.id===4&&!less){
    const rng=rand(482)
    for(let i=0;i<236;i++){
      let size=.68+rng()**3*2.25
      g.fillStyle=i%2?'#fff9':'#fffd'
      g.fillRect((rng()*w+size*t*125)%w,(rng()*h+t*size*86)%h,size,size*1.5)
    }
  }
  if(night){
    let c=g.createLinearGradient(0,h*.21,0,h)
    c.addColorStop(0,'#13155051');c.addColorStop(.76,'#08105829');c.addColorStop(1,'#1300224e')
    g.fillStyle=c;g.fillRect(0,0,w,h)
  }
  const edge=g.createRadialGradient(w*.5,h*.52,h*.16,w*.5,h*.52,hypot(w,h)*.54)
  edge.addColorStop(0,'#05132800');edge.addColorStop(.62,'#0314340c');edge.addColorStop(1,'#02112876')
  g.fillStyle=edge;g.fillRect(0,0,w,h)
  if(!less&&s.boosting){
    const rng=rand(55)
    for(let i=0;i<45;i++){
      const x=rng()-.5,y=rng()-.5,k=(t*1.8+rng())%1+.86
      if(abs(x)<.22)continue
      g.strokeStyle='#fff6';g.lineWidth=.6+rng()*1.7
      g.beginPath();g.moveTo(w*(.5+k*x),h*(.5+k*y));g.lineTo(w*(.5+(k+.19)*x),h*(.5+(k+.19)*y));g.stroke()
    }
  }
}
function rig(m,s,street,p,suit,alt,yaw,detail,touch){
  const y=street?groundY(s.c,p.x,p.z):height(p.z)+bank(s.c,p.x,p.z)
  let incline=street?0:-(height(p.z+1)-height(p.z-1))*.5
  if(p.flow)incline+=p.flow.pitch
  else if(!p.air&&!p.rail&&alt>0){
    const back=approach(s,p.x-.27*sin(yaw),p.z-.27*cos(yaw))
    incline-=Math.atan((alt-back)/.27)
  }
  let roll=p.flow?.cross||0
  if(s.c.map>=10&&!p.air&&!p.rail&&!p.trucks?.face){
    const [pitch,bank]=slope(s.c,p.x,p.z,yaw)
    incline+=pitch*.74;roll=bank*.74
  }
  // Match the wheelbase to the cap of a ledge. On a narrow rail, a
  // boardslide rests on the underside of the deck, a grind on its axles.
  if(p.flow&&p.rail&&detail&&!p.rail.curve){
    alt+=p.flow.roll*((p.rail.ledge?.013:.01)-.062*p.flow.stance)
  }else if(street&&p.rail&&detail&&s.lines&&!p.flow){
    const top=p.rail.ledge?.694:.715
    alt=top-(p.rail.ledge?.001:p.railStyle===1?.087:.025)
  }
  if(p.flow?.plant>0){
    const press=sin(p.flow.plant*PI/.32)
    incline-=.31*press;roll+=p.flow.plantSide*.46*press
    alt+=.21*press
  }
  m.push(p.x,y+alt,p.z,yaw,incline,roll)
  athlete(m,p,suit,street,detail,touch)
  m.pop()
}
function contact(m,s,p,yaw){
  const onFace=p.trucks?.face
  if(p.air||p.rail||!onFace&&approach(s,p.x,p.z))return
  const street=s.c.town,y=street?groundY(s.c,p.x,p.z):height(p.z)+bank(s.c,p.x,p.z),w=street?.389:.55,d=street?.67:1
  const h=street?.022:.028
  const [tilt,roll]=onFace?[p.flow.pitch,p.flow.cross]:s.c.map>=10?slope(s.c,p.x,p.z,yaw):[0,0]
  m.push(p.x,y+(onFace?altitude(p):0),p.z,yaw,street?tilt:-(height(p.z+1)-height(p.z-1))*.5,roll)
  m.push(0,0,0,street?.32:.62)
  m.quad([-w,h,-d],[w,h,-d],[w,h,d],[-w,h,d],0,CONTACT|STATIC)
  m.pop();m.pop()
}
function visibleFrom(x,z,sn,cs,aspect,range){
  return (u,v,r)=>{
    const a=u-x,b=v-z,d=a*sn+b*cs
    return d>-r&&d<range+r&&abs(a*cs-b*sn)<d*aspect+r*(1+aspect)
  }
}
export class Studio{
  constructor(){
    this.crew=[];this.rider=0;this.skies={};this.loaded={};this.ready=false
    this.boot=this.init().catch(e=>this.fail(e))
  }
  async init(){
    const bytes=await (await fetch(new URL('./raster.wasm',import.meta.url))).arrayBuffer()
    const {instance}=await WebAssembly.instantiate(bytes)
    this.api=instance.exports
    this.mesh=new Mesh(this.api)
    this.layer=document.createElement('canvas')
    this.ctx=this.layer.getContext('2d')
    if(!this.ctx)throw new Error('Missing offscreen canvas')
    this.ready=true
    try{this.gpu=accelerator()}catch{this.gpu=null}
  }
  fail(e){
    if(!this.failed)console.warn('3D unavailable. Switching to canvas graphics.',e)
    this.failed=true;this.ready=false
  }
  prepare(gear){
    return this.loaded[gear]??=this.boot.then(async()=>{
      if(!this.ready)return
      await loadMaterials(this.api,gear==='skate',this.skies,this.crew)
      try{this.gpu?.upload(this.api)}catch{this.gpu=null}
      this[gear]=true
    }).catch(e=>this.fail(e))
  }
  course(s){
    this.prepare(s.c.gear)
    this.budget=this.gpu?1490000:590000;this.slow=0;this.quick=0;this.yaw=s.heading
    this.alt=0;this.compression=0;this.lastAlt=0;this.lift=0;this.pull=0;this.pan=0
  }
  output(g,W,H,ratio,budget,camera,lighting,quality){
    const m=this.mesh,a=this.api
    if(m.level!==0||m.n>a.available()||m.count>a.capacity())throw new Error('Invalid mesh')
    const zoom=min(ratio,Math.sqrt(budget/(W*H))),w=max(1,Math.round(W*zoom)),h=max(1,Math.round(H*zoom))
    if(this.gpu){
      try{
        this.gpu.draw(m,w,h,camera,lighting,zoom)
        g.drawImage(this.gpu.canvas,0,0,W,H)
        return
      }catch{this.gpu=null}
    }
    if(w!==this.layer.width||h!==this.layer.height||!this.frame){
      this.layer.width=w;this.layer.height=h
      this.frame=new ImageData(new Uint8ClampedArray(a.memory.buffer,a.pixel_ptr(),4*w*h),w,h)
    }
    const [f,horizon,x,y,z,sn,cs]=camera
    a.draw(m.n,m.count,w,h,f*zoom,horizon*zoom,x,y,z,sn,cs,...lighting,quality?1:0)
    this.ctx.putImageData(this.frame,0,0)
    g.drawImage(this.layer,0,0,W,H)
  }
  model(g,W,H,gear,kit,angle){
    if(!this.ready||!this[gear])return false
    try{
      const m=this.mesh
      m.reset();m.rider=this.crew[this.rider]
      m.push(0,0,0,angle);athlete(m,{},kit,gear==='skate');m.pop()
      this.output(g,W,H,1,750000,[min(H*1.91,W*1.85),H*.5,0,.851,-3.85,0,1],[-1,-.86,0,0,0xffffff,100,.31,.6],true)
      return true
    }catch(e){this.fail(e);return false}
  }
  draw(view,s,time,suit,trace,dt,less,interval){
    if(!this.ready||!this[s.c.gear]||view.graphics==='classic')return false
    try{
      this.render(view,s,time,suit,trace,dt,less,interval)
      return true
    }catch(e){this.fail(e);return false}
  }
  render(view,s,time,suit,trace,dt,less,interval){
    const {W,H,g,graphics}=view,m=this.mesh,street=!!s.c.town,map=s.c.map,t=less?0:time
    if(interval>0&&interval<.15){
      const auto=s.flow&&graphics==='auto'
      // On a phone, react to a run of missed refreshes before the skater
      // reaches the next trick. One long frame (e.g. loading) cannot do it.
      const weight=s.trucks&&auto?clip((interval-.018)*105,-.45,2):interval>(auto?.024:.037)?1:-.4
      this.slow=max(0,this.slow+weight)
      this.quick=interval<(auto?.018:.024)?this.quick+1:0
      if(this.slow>=8){this.budget=max(264000,this.budget*.68);this.slow=0}
      if(this.quick>=120){this.budget=min(1500000,this.budget*(s.trucks&&auto?1.12:1.2));this.quick=0}
    }
    const budget=graphics==='speed'?315000:graphics==='detail'?2200000:this.budget
    const fast=budget<410000
    const night=s.id===8||map===7,dusk=[1,5,6].includes(s.id)||map===2||map===3||map===8||map===14||map===12
    const fog=map===11?0x9c8273:s.id===4?0xc3d5e1:night?0x3a396a:dusk?0xe1adb0:street?0xc0d4e4:0xbecee0
    const range=map===11?173:s.id===4?67:street?216:243
    const aim=street?s.heading:Math.atan(bend(s.c,s.z+12))*.63+s.lean*.09
    if(s.flow)this.yaw=chaseYaw(this.yaw,s,dt,less)
    else this.yaw+=Math.atan2(sin(aim-this.yaw),cos(aim-this.yaw))*(dt?1-Math.exp(-dt*(street?14:7)):1)
    const sn=sin(this.yaw),cs=cos(this.yaw),ground=street?groundY(s.c,s.x,s.z):height(s.z)+bank(s.c,s.x,s.z)
    const alt=s.flow||s.air||s.rail?altitude(s):approach(s)
    if(!s.trucks&&!alt&&this.lastAlt>.01&&this.lastAlt<.6)this.compression=.95
    this.lastAlt=alt;this.compression*=Math.exp(-dt*10)
    if(!s.flow||dt>0)this.alt=mix(this.alt,alt,dt?1-Math.exp(-dt*19):1)
    const impact=(s.t-(s.landingTime??-2))/.085
    if(s.trucks)this.compression=clip(s.flow.load*1.7+(!s.air&&!s.rail?alt*.27:0))
    else{
      if(impact>=0&&impact<6)this.compression=max(this.compression,s.impact*impact*Math.exp(1-impact))
      if(!s.air&&!s.rail&&alt>0)this.compression=max(this.compression,clip(alt*.43))
    }
    const back=s.contact?clip(((s.dynamics?1.02:.62)-s.t+s.contact.lastPaint)*4)*1.14:0
    const crash=s.dynamics?.spill
    const spread=crash?clip(s.fall*2)*(.54+crash.severity*.44):s.fall?.38:0
    const follow=less?0:back+(s.flow?.wind??(s.boosting?1:0))*(s.flow?.49:.31)+spread+clip(this.alt*.099)*.39
    if(!s.flow||dt>0)this.pull=mix(this.pull,follow,dt?1-Math.exp(-dt*6):1)
    const close=clip((.95-W/H)*1.9),zoom=s.cutaway?.zoom||0
    const distance=mix(4.68-close*.77+this.pull,max(2.84,1.55*H/W),zoom)
    // A portrait screen has less room for the board to roll away. Widen
    // the framing and share some of it with the board until the remount.
    const dx=crash&&!less?(crash.deck.x-s.x)*cs-(crash.deck.z-s.z)*sn:0
    const pan=s.cutaway?0:clip(dx*.4,-.75,.75)*close*clip(s.fall*2.4)
    this.pan=mix(this.pan,pan,1-Math.exp(-dt*10))
    const x=s.x-distance*sn+cs*this.pan,z=s.z-distance*cs-sn*this.pan
    let lift=map>=10?chaseLift(s,sn,cs,distance,ground,this.alt):0
    // Rise immediately over a lip, release gradually on the downhill side.
    this.lift=max(lift,mix(this.lift,lift,dt?1-Math.exp(-dt*9):1))
    lift=this.lift
    // Keep the landing visible while absorbing the first part of a pop
    // in the rider's legs. Tie the horizon to the camera lift on tall banks.
    const rise=s.trucks?.26*alt+.74*this.alt:s.flow?.72*alt+.28*this.alt:this.alt*.877
    const jolt=crash&&!less?clip(1-(crash.age-crash.lastBang)*6)*crash.severity:0
    const y=ground+1.77+rise+lift+.046*jolt*sin(51*s.t)-.72*zoom
    const f=H*(1.065-.33*close),horizon=H*(.364+.023*close-.081*zoom)-(this.alt*(s.flow?.058:map>=10?.045:.115)+lift)*f/distance
    const visible=visibleFrom(x,z,sn,cs,W/(2*f),range+5)
    m.reset();m.rider=this.crew[this.rider];m.streetCrew=this.crew;m.fast=fast
    const heading=s.flow?boardYaw(s):street?s.heading:this.yaw
    rig(m,s,street,s,suit,alt,heading,true,this.compression)
    if(crash){
      const b=crash.deck
      const [incline,bank]=slope(s.c,b.x,b.z,b.yaw)
      looseDeck(m,b,suit,incline,bank)
    }
    if(s.dynamics?.tracks.length)skidMesh(m,s)
    for(const p of s.bots){
      if(!visible(p.x,p.z,1.4)||p.z<s.z-1.75||p.z>s.z+92||p.z<s.z+1.5&&abs(p.x-s.x)<.7)continue
      rig(m,s,false,p,p.suit,p.air||approach(s,p.x,p.z),.63*bend(s.c,p.z),false,0)
    }
    const ghost=ghostAt(trace,s.t)
    features(m,s,visible,t)
    if(street)district(m,s,visible,t,x,z)
    else alpine(m,s,visible,t,fast)
    if(s.contact)sprays(m,s,visible,x,z,less)
    contact(m,s,s,heading)
    if(crash)contact(m,s,crash.deck,crash.deck.yaw)
    for(let p of s.bots)if(visible(p.x,p.z,1.4))contact(m,s,p,.63*bend(s.c,p.z))
    if(ghost&&visible(ghost.x,ghost.z,1.2)&&hypot(ghost.x-s.x,ghost.z-s.z)>.72){
      m.flags=GHOST
      rig(m,s,street,ghost,7,ghost.air||approach(s,ghost.x,ghost.z),street?ghost.heading:this.yaw,false,0)
      m.flags=0
    }
    sky(g,W,H,this.yaw,horizon,s,this.skies,t)
    this.output(g,W,H,max(view.ratio,graphics==='detail'?1.5:1),budget,[f,horizon,x,y,z,sn,cs],
      [dusk?1.49:-1.23,street?.72:-.64,s.x+sn*4,s.z+cs*4,fog,range,dusk?.91:night?-.36:.1,s.id===4?.38:night?.75:1],!fast)
    if(!less){
      if(s.rail)sparks(g,W/2,horizon+f*(y-ground-alt)/distance,f/distance,t)
      if(!street&&!s.air&&!s.rail&&s.v>8&&dt>0)view.burst(s,Math.round(dt*(39+abs(s.lean)*155+(s.fall?180:0))))
      if(!street){
        for(let p of view.spray){
          p.life-=dt;p.y+=p.vy*dt;p.x+=dt*p.vx;p.vy-=dt*9
          const d=(p.x-x)*sn+(p.z-z)*cs
          if(d<.7||p.life<=0)continue
          const k=f/d,px=W/2+((p.x-x)*cs-(p.z-z)*sn)*k,py=horizon+(y-height(p.z)-p.y)*k
          g.fillStyle='#fbfeff';g.globalAlpha=p.life*1.64
          g.beginPath();g.arc(px,py,k*p.size*.37,0,PI*2);g.fill()
        }
        g.globalAlpha=1
        view.spray=view.spray.filter(p=>p.life>0)
      }
    }
    if(map===11){
      g.save();g.globalCompositeOperation='screen'
      for(let v=-72;v<=72;v+=18)for(let u of [-30,-10,10,30]){
        const dx=u-x,dz=v-z,depth=sn*dx+cs*dz
        if(depth<4||depth>76)continue
        const px=W/2+f*(cs*dx-sn*dz)/depth,py=horizon+(y-12.55)*f/depth
        if(px< -W*.1||px>1.1*W||py< -H*.15||py>H)continue
        g.globalAlpha=.6;halo(g,px,py,6*f/depth,'#ffda98')
      }
      g.restore()
    }
    if(map===7){
      g.save();g.globalCompositeOperation='screen'
      for(let j of [-1,1])for(let i=-4;i<=4;i++)for(let k=1;k<=10;k++){
        let dx=2.4*j*k-x,dz=17*i-z,depth=sn*dx+cs*dz
        if(depth<3||depth>49)continue
        let u=W/2+f*(cs*dx-sn*dz)/depth,v=horizon+f*(y-7.86+2*sin(k*PI/10))/depth
        if(u<0||u>W||v<0||v>H)continue
        g.globalAlpha=.85
        halo(g,u,v,f*1.1/depth,k%2?'#ffa24e':'#fe3922')
      }
      g.restore()
    }
    if(dusk||map===1){
      const u=(.21-.49*sin(this.yaw))*W
      g.globalAlpha=.36;halo(g,u,horizon*.68,H*.51,'#ffc069');g.globalAlpha=1
    }
    grade(g,W,H,s,t,less)
    if(street)mapInset(g,W,H,s,ghost)
    else {
      g.save()
      const name=(p,label)=>{
        const dx=p.x-x,dz=p.z-z,d=sn*dx+cs*dz
        if(d<distance+1.5||d>46)return
        const u=W*.5+f*(dx*cs-dz*sn)/d
        const v=horizon+f*(y-height(p.z)-(p.air||approach(s,p.x,p.z))-2.12)/d
        if(abs(u-W*.5)<f*.064&&v>H*.319||v<H*.128)return
        const k=clip(f/d*.19,10,14)
        g.fillStyle='#0e1d32d6';g.fillRect(u-k*1.55,v-k*1.26,k*3.1,k*1.55)
        g.font='bold '+k+'px Body, sans-serif';g.textAlign='center';g.fillStyle='#fff'
        g.fillText(label,u,v-.105*k)
      }
      for(const p of s.bots)name(p,p.name.toUpperCase())
      if(ghost)name(ghost,s.duel?'P1':'PB')
      g.restore()
    }
  }
}
