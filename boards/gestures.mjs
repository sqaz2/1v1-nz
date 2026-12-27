import {flightTime} from './skating.mjs'
// Gestures are relative to where each thumb lands. Latched roles survive
// centre-line crossings, and one-shot commands survive between simulation ticks.
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
const mode=s=>s.air?'air':s.rail?'rail':'ground'
export class Gestures {
  constructor(){this.reset()}
  reset(){
    this.left=null;this.right=null;this.pulse=0;this.nudge=0;this.pending={}
  }
  begin(id,x,y,width,height,now,s,steerOnly=false){
    let short=Math.min(width,height)
    let p={id,x,y,now,start:mode(s),dx:0,dy:0}
    if(x<width/2){
      if(this.left)return false
      this.pulse=0;this.nudge=0
      this.left={...p,low:!steerOnly&&y>=height*.5,range:clamp(short*(steerOnly?.124:.143),44,72),steering:steerOnly,steerOnly}
    }else{
      if(this.right)return false
      this.right={...p,threshold:clamp(short*.062,21,34),action:''}
    }
    return true
  }
  move(id,x,y,now,s){
    let p=this.left
    if(p&&p.id===id){
      let dx=x-p.x
      // Slide the neutral point on long drags. Reversing direction still
      // takes only a thumb-width, even after dragging across the display.
      p.dx=clamp(dx,-p.range,p.range)
      p.x=x-p.dx
      // Small corrections still balance a manual. A gradual drag off the
      // lower-left zone starts steering well before the end of thumb travel.
      const cutoff=p.range*(now-p.now<128?.265:s.flow?.49:.88)
      if(Math.abs(p.dx)>cutoff||Math.abs(y-p.y)>p.range*1.18)p.steering=true
      return
    }
    p=this.right
    if(!p||p.id!==id)return
    if(p.action==='boost'||p.action==='brake'){
      if(y-p.y>p.threshold)p.action='brake'
      if(y-p.y< -p.threshold)p.action='boost'
      return
    }
    if(p.action)return
    p.dx=x-p.x;p.dy=y-p.y
    if(Math.max(Math.abs(p.dx),Math.abs(p.dy))<p.threshold)return
    const side=Math.abs(p.dx)>Math.abs(p.dy),up=p.dy<0
    if(s.air){
      if(side){
        this.pending.jump=true;this.pending.spinSign=Math.sign(p.dx)
      }else if(up)this.pending.flip=true
      else {p.action='grab';return}
    }else if(s.rail){
      this.pending.trick=true;this.pending.railSide=side&&p.dx>0?1:-1
    }else if(side&&s.c.town){
      this.pending.reverse=true
    }else if(!side){
      p.action=up?'boost':'brake'
      this.pending[p.action]=true
      return
    }else return
    p.action='flick'
  }
  end(id,now,s,cancel=false){
    let p=this.left
    if(p&&p.id===id){
      this.left=null
      if(!cancel&&p.low&&!p.steering&&!s.air&&!s.rail&&now-p.now<175)this.pulse=Math.max(0,.29-s.manual)
      if(!cancel&&p.steering&&now-p.now<120&&Math.abs(p.dx)>6)this.nudge=clamp(p.dx/(p.range*.9),-1,1)
      return
    }
    p=this.right
    if(!p||p.id!==id)return
    this.right=null
    if(cancel||p.action||now-p.now>=210)return
    if(s.dynamics?.spill)this.pending.jump=true
    else if(s.contact&&s.flow.autoExit&&s.flow.grace>0||s.trucks?.grace)this.pending.jump=true
    else if(s.flow&&s.air&&flightTime(s)<.128)this.pending.jump=true
    else if(s.air)this.pending.trick=true
    else if(p.start!=='air'||s.flow&&s.t-s.landingTime<.128)this.pending.jump=true
  }
  read(now,s){
    const l=this.left,r=this.right,out=this.pending
    this.pending={}
    const pressure=this.pulse>0||!!(l&&l.low&&!l.steering)
    // Buffer quick taps and flicks for a few physics ticks on slow displays.
    this.pulse=Math.max(0,this.pulse-1/90)
    if(s.air||s.rail||out.jump)this.pulse=0
    let dir=this.nudge
    this.nudge=Math.abs(dir)>.02?dir*.85:0
    if(l){
      const correcting=pressure&&!s.air&&!s.rail
      const range=correcting?clamp(l.range*.44,23,26):l.range*.91
      let n=clamp((Math.abs(l.dx)-3)/(range-3),0,1)
      dir=Math.sign(l.dx)*n*(l.steerOnly?.95+.05*n:.65+.35*n)
    }
    if(r&&!r.action&&now-r.now>=210)r.action=s.air?'grab':s.rail?'ride':'boost'
    return {...out,dir,active:!!l||!!dir,manual:pressure,hold:r?.action==='grab',brake:!!out.brake||r?.action==='brake',boost:!!out.boost||r?.action==='boost'}
  }
}

// Optional sliding zones for players coming from the six-course game.
// Keep each pointer's original half until release, even over another thumb.
export class Zones {
  constructor(){this.reset()}
  reset(){this.points=new Map();this.pending={};this.wasJump=false}
  begin(id,x,y,width,height,now,s) {
    const h=Math.min(height*.54,340)
    if(y<height-h)return false
    const left=x<width*.5
    if(left&&[...this.points.values()].some(p=>p.left))return false
    this.points.set(id,{left,ox:x,oy:y,width,height,h})
    this.move(id,x,y,now,s)
    return true
  }
  move(id,x,y,now,s){
    const p=this.points.get(id)
    if(!p)return
    if(p.left){
      const dir=Math.abs(x-p.ox)>8?Math.sign(x-p.ox):0
      if(dir&&!p.dir&&s.air){this.pending.jump=true;this.pending.spinSign=dir}
      p.dir=dir;p.boost=y-p.oy < -18;p.brake=y-p.oy>18
    }else{
      const action=y>=p.height-p.h/2?'jump':x<p.width*.75?'flip':'grab'
      if(action!==p.action){
        if(action==='jump')this.pending.jump=true
        else if(s.rail){this.pending.trick=true;this.pending.railSide=action==='flip'?-1:1}
        else if(action==='flip')this.pending.flip=true
      }
      p.action=action
    }
  }
  end(id,now,s,cancel){
    const p=this.points.get(id)
    if(cancel&&p&&!p.left)this.pending={}
    this.points.delete(id)
  }
  read(){
    const out=this.pending;this.pending={}
    for(const p of this.points.values()){
      if(p.left)Object.assign(out,{dir:p.dir,active:true,brake:p.brake,boost:p.boost})
      else if(p.action==='grab')out.hold=true
    }
    return out
  }
}
