// Local motion and touch replay. Keep an in-memory window of gameplay only.
// No DOM text, device IDs, keys, saved profile, camera or microphone data.
import {altitude,tour} from './tour.mjs'
import {moves,doubles} from './sports.mjs'
const {round,cos,sin,atan2,min,max}=Math
const Hz=90,span=20*Hz,stride=6
const heading=x=>round(100*atan2(sin(x),cos(x)))
export const roles=['Drag','Swipe','Left','Right','Steer','Jump','Style','Pop','Landing','Kick','Brace','Auto','Boost','Flip','Spin','Slide','5-0','Manual','Grab','Brake','180°','Rim']
const actions=['Jump','Style','Spin','Flip','Manual','Grab','Boost','Brake','180°','Auto','Slide','5-0']
const styles=['',...moves.skate.map(m=>m[0]),...doubles.map(m=>m[0])]
export const surfaces=['Street','Ramp','Grind','Slide','5-0','Air','Wipeout','Wall','Manual']
const clamp=n=>max(0,min(1000,round(n*1000)))
const ms=t=>(t/Hz).toFixed(2)
export function mask(k,auto){
  return [k.jump&&!k.spinSign,k.trick&&!k.railSide,k.jump&&k.spinSign,k.flip,k.manual,k.hold,k.boost,k.brake,k.reverse,auto,k.railSide<0,k.railSide>0]
    .reduce((n,v,i)=>v?n|(1<<i):n,0)
}
export const keys=n=>actions.filter((_,i)=>n&(1<<i)).join(' + ')
export const direction=x=>x?(x<0?'Left ':'Right ')+Math.abs(x)+'%':'Straight'
const state=s=>s.fall?6:s.rail?2+(s.railStyle||0):s.air?5:s.dynamics.wall?7:s.manual?8:s.trucks.face?1:0
function sample(s){
  const f=s.flow,b=s.dynamics.spill,d=b?.deck
  const p=[s.tick,round(s.x*100),round(s.z*100),round(100*altitude(s)),heading(s.heading),
    heading(f.grindYaw),round(10*s.v),round(s.lean*100),heading(s.spin),heading(s.flip),heading(s.style),
    max(0,styles.indexOf(s.move)),state(s),round(100*f.pitch),round(100*f.cross),round(s.weight*100),
    round(s.balance*100),round(s.vy*10),Number(!!s.grabbing)+2*Number(!!s.boosting),round(f.load*100)]
  if(b)p.push(round(b.age*90),round(b.duration*90),b.side,round(b.severity*100),round(b.contact*100),round(b.roll*100),
    Number(b.braced),round(d.x*100),round(d.z*100),round(d.y*100),heading(d.yaw),heading(d.pitch),heading(d.tilt))
  return p
}
// Fixed-capacity buffers. Even an all-day free ride uses the same memory.
class Ring{
  constructor(size){this.size=size;this.rows=[];this.head=0}
  add(row){this.rows[this.head]=row;this.head=(this.head+1)%this.size}
  all(){return this.rows.slice(this.head).concat(this.rows.slice(0,this.head))}
}
export class RunLog{
  constructor(s,layout){
    this.id=s.id
    this.start=s.tick;this.layout=layout
    this.motion=new Ring(span/stride+2)
    this.inputs=new Ring(span+2)
    this.points=new Ring(3000)
    this.events=new Ring(200)
    this.down=new Map()
    this.motion.add(sample(s))
  }
  touch(tick,id,phase,x,y,role){
    if(phase==='down'){
      const slots=[...this.down.values()].map(t=>t.slot)
      const slot=[0,1,2,3].find(i=>!slots.includes(i))
      if(slot===undefined||!roles.includes(role))return
      this.down.set(id,{slot,role})
    }
    const t=this.down.get(id)
    if(!t)return
    const px=clamp(x),py=clamp(y)
    if(phase==='move'&&((t.x===px&&t.y===py)||tick-t.tick<3))return
    t.x=px;t.y=py;t.tick=tick
    this.points.add([tick,t.slot,phase==='down'?1:phase==='move'?2:0,px,py,roles.indexOf(t.role)])
    if(phase==='up')this.down.delete(id)
  }
  release(tick){
    for(const [id,t] of this.down)this.touch(tick,id,'up',t.x/1000,t.y/1000)
  }
  note(tick,text){this.events.add([tick,text.slice(0,96)])}
  frame(s,k,auto=false){
    const n=s.tick,dir=round(100*(k.dir||0)),bits=mask(k,auto)
    if(dir!==this.dir||bits!==this.bits||n%90===0){
      this.inputs.add([n,dir,bits])
      this.dir=dir;this.bits=bits
    }
    if(n%stride===0)this.motion.add(sample(s))
    if(n%90===0)for(const t of this.down.values())this.points.add([n,t.slot,2,t.x,t.y,roles.indexOf(t.role)])
    for(const e of s.events){
      if(e.kind==='crash')this.note(n,'Wipeout · '+(s.dynamics.spill?.reason||e.detail||'Impact'))
      else if(e.kind==='rotate')this.note(n,s.move||(s.turn?.type==='flip'?'Flip':'Spin'))
      else if(e.kind==='land')this.note(n,'Landed')
      else if(e.kind==='pop')this.note(n,'Jump')
      else if(e.label)this.note(n,e.label)
    }
  }
  clip(s){
    const end=s.tick,start=max(this.start,end-span)
    const cut=ring=>ring.all().filter(a=>a[0]>=start).map(([t,...row])=>[t-start,...row])
    const frames=cut(this.motion),inputs=cut(this.inputs),touches=cut(this.points)
    if(!frames.length||frames.at(-1)[0]!==end-start)frames.push([end-start,...sample(s).slice(1)])
    if(!inputs.length||inputs[0][0]>0){
      const prior=this.inputs.all().findLast(r=>r[0]<start)
      if(prior)inputs.unshift([0,prior[1],prior[2]])
    }
    // A thumb may have been held before the left edge of the window.
    const held=new Map()
    for(const [t,slot,kind,x,y,role] of this.points.all()){
      if(t>=start)break
      if(kind)held.set(slot,[0,slot,1,x,y,role])
      else held.delete(slot)
    }
    return {version:1,park:this.id,layout:this.layout,start,length:end-start,frames,inputs,touches:[...held.values(),...touches],events:cut(this.events)}
  }
}
export const tag='watch1.'
const valid=(v,a,b)=>Number.isSafeInteger(v)&&v>=a&&v<=b
const invalid=()=>{throw Error('Invalid Streetline replay')}
export function check(log){
  if(!log||log.version!==1||!valid(log.park,0,tour.length-1)||!tour[log.park].town||
    !valid(log.layout,0,15)||!valid(log.start,0,1e10)||!valid(log.length,1,span))invalid()
  function rows(list,limit,test){
    if(!Array.isArray(list)||list.length>limit)invalid()
    let last=0
    for(const row of list){
      if(!Array.isArray(row)||!valid(row[0],last,log.length)||!test(row))invalid()
      last=row[0]
    }
  }
  rows(log.frames,303,r=>(r.length===(r[12]===6?33:20))&&r.every(n=>valid(n,-50000,50000))&&
    valid(r[11],0,styles.length-1)&&valid(r[12],0,8)&&valid(r[6],0,300)&&valid(r[3],0,3000)&&
    (r[12]!==6||valid(r[24],1,100)))
  if(!log.frames.length||log.frames.at(-1)[0]!==log.length)invalid()
  rows(log.inputs,span+2,r=>r.length===3&&valid(r[1],-100,100)&&valid(r[2],0,4095))
  rows(log.touches,3004,r=>r.length===6&&valid(r[1],0,3)&&valid(r[2],0,2)&&valid(r[3],0,1000)&&valid(r[4],0,1000)&&valid(r[5],0,roles.length-1))
  rows(log.events,200,r=>r.length===2&&typeof r[1]==='string'&&r[1].length<=96&&!/[\x00-\x1f]/.test(r[1]))
  return log
}
async function transform(bytes,stream,limit){
  const reader=new Blob([bytes]).stream().pipeThrough(stream).getReader()
  const chunks=[]
  let size=0
  for(;;){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.length
    if(size>limit){await reader.cancel();invalid()}
    chunks.push(value)
  }
  return new Uint8Array(await new Blob(chunks).arrayBuffer())
}
export async function encode(log){
  const data=new TextEncoder().encode(JSON.stringify(check(log)))
  const bytes=await transform(data,new CompressionStream('deflate'),45000)
  return tag+btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export async function decode(hash){
  if(!hash.startsWith(tag)||hash.length>60100||!/^[a-zA-Z0-9_-]+$/.test(hash.slice(tag.length)))invalid()
  const bytes=Uint8Array.from(atob(hash.slice(tag.length).replaceAll('-','+').replaceAll('_','/')),c=>c.charCodeAt(0))
  const raw=await transform(bytes,new DecompressionStream('deflate'),360000)
  return check(JSON.parse(new TextDecoder().decode(raw)))
}
export function report(log){
  const lines=['Streetline · '+tour[log.park].name+' · '+ms(log.length)+' s',
    (log.layout&1?(log.layout&2?'Buttons · Easy steering':'Buttons · Classic steering'):'Gestures or controller')+
    ' · Landing assist '+(log.layout&4?'on':'off')+' · Speed '+(log.layout&8?'70%':'100%')]
  const entries=log.events.map(([t,text])=>[t,text])
  const pressed=[]
  for(const [t,slot,phase,x,y,id] of log.touches){
    if(phase===1){
      const entry=[t,'Touch '+roles[id]+' ('+round(x/10)+'%, '+round(y/10)+'%)']
      pressed[slot]=entry
      entries.push(entry)
    }else if(!phase&&pressed[slot]){
      const entry=pressed[slot]
      entry[1]+=' · '+(t===entry[0]?'tap':ms(t-entry[0])+'s')
      pressed[slot]=null
    }
  }
  let prev=-99,side=0,flags=0
  for(const [t,x,m] of log.inputs){
    if(m&&m!==flags)entries.push([t,keys(m)])
    flags=m
    if(x&&(Math.sign(x)!==side||t-prev>=30)){
      entries.push([t,direction(x)]);prev=t
    }
    if(side&&!x)entries.push([t,'Straight'])
    side=Math.sign(x)
  }
  const timeline=entries.sort((a,b)=>a[0]-b[0]).map(([t,label])=>ms(t)+'s  '+label)
  return lines.concat([...new Set(timeline)]).join('\n')
}
export const fileText=log=>report(log)+'\n\nStreetline data\n'+JSON.stringify(log)+'\n'

// Sample the visible pose into a separate render-only skater. Scrubbing
// never calls advance, commits a score or touches a saved ghost.
function indexAt(rows,t){
  let lo=-1,hi=rows.length
  while(hi-lo>1){
    const i=(hi+lo)>>1
    if(rows[i][0]<=t)lo=i
    else hi=i
  }
  return lo
}
export function pose(p,log,t){
  const i=max(0,indexAt(log.frames,t)),a=log.frames[i],b=log.frames[i+1]||a
  const u=a===b?0:max(0,min(1,(t-a[0])/(b[0]-a[0])))
  const row=u<.5?a:b
  const lerp=j=>a[j]+(b[j]-a[j])*u
  const angle=j=>{
    const d=(b[j]-a[j])/100
    return a[j]/100+atan2(sin(d),cos(d))*u
  }
  const state=row[12],y=lerp(3)/100,f=p.flow
  p.t=(log.start+t)/Hz;p.tick=round(log.start+t)
  p.x=lerp(1)/100;p.z=lerp(2)/100;p.displayHeight=y
  p.v=lerp(6)/10;p.lean=lerp(7)/100;p.heading=angle(4);f.grindYaw=angle(5)
  p.spin=angle(8);p.flip=angle(9);p.style=angle(10);p.move=styles[row[11]]
  p.air=state===5?max(.01,y):0;p.rail=state>=2&&state<=4?{type:'rail'}:null
  p.railStyle=p.rail?state-2:0;p.manual=state===8?1:0;p.trucks.face=state===1
  p.weight=lerp(15)/100;p.balance=lerp(16)/100;p.vy=lerp(17)/10
  p.grabbing=!!(row[18]&1);p.boosting=!!(row[18]&2)
  f.pitch=lerp(13)/100;f.cross=lerp(14)/100;f.load=lerp(19)/100
  f.tuck=min(1,p.air)*.55;f.nose=p.air?min(.28,max(-.11,p.vy*.038)):0
  f.grab=Number(p.grabbing);f.pump=Number(p.boosting);f.roll=Number(!!p.rail);f.stance=Number(p.railStyle===1)
  p.fall=0;p.dynamics.spill=null
  if(state===6){
    const h=j=>a[12]===6&&b[12]===6?lerp(j):row[j]
    const contact=row[24]/100,age=h(20)/90,duration=row[21]/90
    p.fall=max(.01,duration-age)
    p.dynamics.spill={age,duration,side:row[22],severity:row[23]/100,contact,shoulder:contact+.125,roll:h(25)/100,
      braced:!!row[26],lastBang:-2,reach:0,lift:y,deck:{x:h(27)/100,z:h(28)/100,y:h(29)/100,yaw:row[30]/100,pitch:row[31]/100,tilt:row[32]/100,wheel:0}}
  }
  const input=log.inputs[indexAt(log.inputs,t)]||[0,0,0],note=log.events[indexAt(log.events,t)]
  return {surface:surfaces[state],steer:input[1],keys:keys(input[2]),note:note&&t-note[0]<78?note[1]:''}
}
export function fingers(log,t){
  const result=[]
  for(let i=indexAt(log.touches,t);i>=0&&result.length<4;i--){
    const point=log.touches[i],slot=point[1]
    if(result.some(p=>p.slot===slot))continue
    const path=[point]
    if(point[2]!==1)for(let j=i-1;j>=0&&t-log.touches[j][0]<=30;j--){
      const prev=log.touches[j]
      if(prev[1]!==slot)continue
      if(!prev[2])break
      path.unshift(prev)
      if(prev[2]===1)break
    }
    result.push({slot,path,role:roles[point[5]],opacity:point[2]?1:max(0,1-(t-point[0])/22)})
  }
  return result.filter(p=>p.opacity>0)
}
