import {contacts,solids,canLock,paintWall,transition,bowlAir,redirect,rollOut} from './contact.mjs'
import {dynamics,startSpill,stepSpill} from './spills.mjs'
import {trucks,resetSupport,support,touchdown,lipAllowed,sidePop} from './ramps.mjs'
import {newMotion,flightTime,arc,movement,moveFree,lineUp,catchRail,grind,followCurve,depart,deflect,finishMotion,groundRamp} from './skating.mjs'
import {initHeights,portTick,portLanding,portRail} from './heights.mjs'
import {traffic,initDistrict,landedLine,railLine,streetTick} from './breakwater.mjs'
import {freightRail,closestRim,onCurve,stepCurve,groundY} from './lines.mjs'
import {doubles,extension,plaza,blocks,routes,moves,railStyles,styleMove,slideLabels,turnLabels} from './sports.mjs'
// World-space metres, seconds. Discrete input events are consumed once, at a fixed tick.
export const step = 1 / 90
export const clip = (v,a=0,b=1) => Math.max(a,Math.min(b,v))
export const mix = (a,b,f) => a+(b-a)*f
export const ease = f => (3-2*f)*f*f
export const rand = n => () => ((n = (1664525*n + 1013904223) >>> 0)/4294967296)
export const tour = [
  {name:'Pine Ridge',sport:'Downhill',kind:'race',level:'Easy',len:920,w:11,base:25,seed:34,
   sky:'#4badee',ice:'#c4def4',shadow:'#6495ce',edge:'#007ddf',light:'#f8fdff',
   line:[0,1,7,10,-3,-11,-6,6,14,6,-5,-8,6,9,1,0],
   pace:[26.4,24.8,23.15],goal:[3,2,1],tip:'Race three riders. Ride the lime strips and hold boost to take the lead.'},
  {name:'Copper Pass',sport:'Slalom',kind:'gate',level:'Easy',len:960,w:11,base:23,seed:79,
   sky:'#ef996d',ice:'#dbceee',shadow:'#977eb9',edge:'#5857d8',light:'#fff1dc',
   line:[0,-2,-9,-6,6,17,9,-3,-12,-2,13,11,1,-9,-1,3],
   goal:[8,11,14],count:14,tip:'Pass between the matching flags. Aim for the coloured stripe on the snow.'},
  {name:'Glacier Park',sport:'Slopestyle',kind:'park',level:'Medium',len:1120,w:12,base:24,seed:293,
   sky:'#75cce1',ice:'#bfebf2',shadow:'#5296ae',edge:'#009daa',light:'#f6ffff',
   line:[0,2,6,3,-8,-10,0,8,12,5,-8,-11,-6,4,10,1,0],
   goal:[3000,6500,10500],tip:'Ramps launch you. Tap spin or flip in the air. Link tricks and rail slides to multiply points.'},
  {name:'Wolf Creek',sport:'Boardercross',kind:'race',level:'Hard',len:1330,w:9.4,base:28,seed:456,
   sky:'#89bfeb',ice:'#bdd3e3',shadow:'#5688ac',edge:'#ef5429',light:'#fffbeb',
   line:[0,0,-10,-19,-2,13,0,-18,-6,14,22,2,-15,-10,7,17,2,-18,-10,8,11,-2,0],
   pace:[30.15,28.8,27.6],goal:[3,2,1],tip:'Cut inside the bends and jump the boulders. Save boost for a clear stretch.'},
  {name:'Whiteout',sport:'Storm slalom',kind:'gate',level:'Expert',len:1230,w:10,base:26.5,seed:94,
   sky:'#8098b1',ice:'#bad2eb',shadow:'#6992c2',edge:'#304eab',light:'#eaf5ff',
   line:[0,0,9,20,6,-10,-6,8,4,-12,3,20,7,-7,-18,-3,10,18,0,-10,-2],
   goal:[12,16,20],count:21,tip:'Read the next gate through the flurries. Use the brake to set up tight turns.'},
  {name:'Afterglow',sport:'Big air',kind:'park',level:'Expert',len:1480,w:11,base:28,seed:585,
   sky:'#392f82',ice:'#aeacd9',shadow:'#655596',edge:'#f24eb6',light:'#f7ebff',
   line:[0,1,9,12,0,-14,-5,6,18,1,-13,-3,8,4,-12,-5,14,11,-6,-11,5,1],
   goal:[7000,13500,20000],tip:'Stack rotations on big kickers. Hold spin to add a grab. Finish each move before touchdown.'}
].concat(extension).map((c,id)=>({gear:'snow',...c,id}))
export const suits=[
  ['Wildfire','#ff4916','#ff8827','#ab1f0e','#e1ff13'],
  ['Voltage','#c4ee18','#faff8d','#70a425','#ff5325'],
  ['Riptide','#10caf9','#92feff','#006cd4','#ffec3c'],
  ['Orchid','#a567ff','#edacff','#4a23be','#56ffed'],
  ['Polar','#fafbff','#ffffff','#90b4d4','#ff4433'],
  ['Punch','#fc286c','#ff8997','#a3094e','#8dffef'],
  ['Midnight','#202e46','#465373','#11192b','#ffb016'],
  ['Glacier','#40ffe5','#eafffb','#048dba','#f74377'],
  ['Sunburn','#ffba24','#fff588','#d53819','#00ffd9'],
  ['Alpenglow','#e03cad','#ffb4ee','#6629c4','#ffb324'],
  ['Neon','#222036','#514078','#0c081f','#48ffbd'],
  ['Nightshift','#296dff','#aafe45','#2a2153','#75edfb'],
  ['Headliner','#f5c248','#fffbd9','#af601d','#0e1324'],
  ['Foam','#30dcb4','#edfff4','#105450','#ffac42'],
  ['Sunset','#ef5928','#ffb422','#63172f','#34e3c0'],
  ['Kingfisher','#0962a3','#60d6f6','#121c36','#ff812c'],
  ['Podium','#fff1c8','#ffcf37','#704315','#e20737'],
  ['Bluebird','#3265ee','#82edff','#13204e','#fef223'],
  ['Daybreak','#ff86a6','#fff2b3','#693664','#c3fff8'],
  ['Courier','#af1f49','#ff847b','#2b1b27','#ffc444'],
  ['Pilot','#199ba6','#cbf8ec','#0b304c','#ffb641'],
  ['Afterdeck','#672ac9','#ecaeff','#311639','#ff9478'],
  ['Skipper','#f47839','#fed47b','#8c1c48','#16edc0'],
  ['Signal','#ffdd2c','#f4ffe2','#402853','#ff3961'],
  ['Beacon','#b5ef47','#f7ffcc','#102f30','#ff3e76']
]
export function centre(c,z){
  let p=clip(z/c.len)*(c.line.length-1),i=Math.floor(p),f=p-i
  let a=c.line[Math.max(0,i-1)],b=c.line[i],d=c.line[i+1]??b,e=c.line[i+2]??d
  return b+.5*f*(d-a+f*(2*a-5*b+4*d-e+f*(3*(b-d)+e-a)))
}
export const bend=(c,z)=>(centre(c,z+3)-centre(c,z-3))/6
export const height=z=>.64*Math.sin(z*.038)+.3*Math.sin(.071*z)-.15*Math.sin(.019*z)
export const bank=(c,x,z)=>Math.max(0,Math.abs(x-centre(c,z))-c.w)*(.28+.14*Math.cos(.132*x+.056*z))
export const ordinal=n=>['','1st','2nd','3rd','4th'][n]
export const badges=['','Bronze','Silver','Gold']
export function clock(t){const n=Math.round(100*t);return Math.floor(n/6000)+":"+String(Math.floor(n/100)%60).padStart(2,"0")+"."+String(n%100).padStart(2,"0")}
export function value(c,num){return c.kind==='race'?ordinal(num):c.kind==='gate'?num+' / '+c.count:num.toLocaleString('en-US')+' pts'}
export function course(id){
  let c=tour[id],rng=rand(c.seed),obs=[]
  if(c.town)return plaza(c)
  function add(type,z,off,r,extra={}){
    obs.push({type,x:centre(c,z)+off,z,r,...extra})
  }
  if(id>=6&&c.kind!=='gate')routes(c,add)
  else if(c.kind==='race'){
    // Sequence entries describe a line through a bend. Boost strips, jumps and hazards alternate.
    let easy=[[47,0],[99,4],[146,-6,'fir'],[192,3,'ramp'],[255,0,'rock'],[312,-4],[355,3,'fir'],[409,-2,'rock'],[455,3],[509,-4,'ramp'],[580,6,'fir'],[615,-5,'rock'],[646,1],[703,2,'fir'],[753,-3],[803,5,'rock'],[849,1],[880,-5,'fir']]
    let hard=[[52,1],[87,0,'rock'],[118,-4],[150,3,'fir'],[186,-3,'ramp'],[236,4,'rock'],[263,-4],[305,-3,'rock'],[305,6,'fir'],[346,2],[379,-4,'fir'],[411,1,'ramp'],[470,0,'rock'],[502,5],[536,-1,'fir'],[573,-5,'rock'],[608,2],[643,4,'fir'],[683,-3,'ramp'],[741,-1],[776,3,'rock'],[776,-6,'fir'],[808,-1],[850,-3,'fir'],[891,1,'rock'],[925,5],[956,-1,'rock'],[995,-4,'ramp'],[1047,3,'fir'],[1080,-2],[1110,-5,'fir'],[1149,3,'rock'],[1181,-1],[1223,5,'fir'],[1260,-2,'rock'],[1296,2]]
    for(let [z,off,t='pad'] of (id===0?easy:hard))add(t,z,off,t==='pad'?2.15:t==='ramp'?3.15:t==='rock'?1.23:1.04)
  }
  if(c.kind==='gate'){
    for(let i=0;i<c.count;i++){
      let z=62+i*(c.len-117)/(c.count-1),x=i?((i%2)?1:-1)*(2.9+rng()*(id===1?1.9:2.6)):0
      if(id===4&&[5,6,14,15].includes(i))x*=-.78
      add('gate',z,x,id===1?3.85:3.15,{i})
      if(i%3===2)add('rock',z,-Math.sign(x)*6.6,1.18)
    }
  }
  if(c.kind==='park'&&id<6){
    let lines=id===2?[0,-4,2,4,-1,-4,1,4,-3,-1,4,-1]:[0,-4,4,-1,3,-3,-5,4,-4,2,4,-3,1,4,-4,0]
    lines.forEach((s,i)=>{
      let z=62+i*(c.len-147)/(lines.length-1)
      let type=i%4===2?'rail':'ramp'
      add(type,z,s,type==='rail'?1.6:id===2?3.8:3.35,{big:i%4===3||id===5})
      if(type==='rail'||i%3===1)add(type==='rail'?'ramp':'rail',z,s<0?5:-5,type==='rail'?3:1.45,{big:false})
      else if(i>0&&i%2===0)add(i%4===0?'fir':'rock',z,s>0?-6:6,1.16)
      if(i%4===1)add('pad',z-32,s*.6,2)
    })
  }
  add('finish',c.len,0,c.w)
  return obs.sort((a,b)=>a.z-b.z)
}
export function create(id,free=false,legacy=false){
  const c=tour[id]
  const state={id,c,obs:course(id),blocks:c.town?blocks(c):[],free:!!(free&&c.town),heading:0,turnBack:0,lastBank:-4,stars:0,unique:new Set(),angleSpeed:0,
    skills:{pads:0,gateRun:0,bestGates:0,airMoves:0,flips:0,mix:0,grinds:0,switches:0,exits:0,transfers:0,manual:0,kickflips:0},
    balance:0,manual:0,weight:0,sway:0,manualLock:false,style:0,move:'',lastName:'',link:0,departed:-100,transfer:false,railSign:1,
    t:0,z:c.town?-c.length/2+9:0,x:0,dx:0,v:6,lean:0,boost:55,burst:0,boosting:false,fall:0,air:0,vy:0,
    spin:0,flip:0,turn:null,hold:0,grabbing:false,combo:0,last:-100,tricks:[],rail:null,railDist:0,place:4,crashes:0,
    score:0,gates:0,passed:0,maxCombo:0,topSpeed:0,landed:0,done:false,events:[],track:[],tick:0,
    trace:[],bots:(c.pace||[]).map((pace,i)=>({pace,x:[-3.4,3.5,0][i],z:[3,2,6][i],v:6,lean:0,air:0,vy:0,
        name:['Rio','Kai','Sol'][i],suit:[3,2,1][i],lane:[-3.4,3.5,0][i]}))}
  if(c.town&&legacy!==true)state.flow=newMotion()
  if(c.town&&(!legacy||legacy==='ride3.'||legacy==='ride4.'))state.contact=contacts()
  if(c.town&&(!legacy||legacy==='ride4.'))state.dynamics=dynamics()
  if(c.town&&!legacy)state.trucks=trucks()
  if(c.map===13||c.map===14)initDistrict(state)
  if(c.map===14)initHeights(state)
  return state
}
const emit=(s,kind,label='',detail='')=>s.events.push({kind,label,detail})
function bail(s,reason,down=0){
  const spill=s.dynamics&&startSpill(s,down,altitude(s))
  if(s.flow)Object.assign(s.flow,newMotion())
  s.impact=clip(s.v/14,.35,1);s.takeoff=null
  s.stall=0;s.exitTrick=false;s.skills.gateRun=0
  s.railStyle=0;s.queue=null;s.transfer=false;s.link=0;s.fall=1.02; s.v*=.39;s.dx*=.2;s.air=s.vy=s.combo=s.flip=s.spin=s.hold=s.burst=0
  s.weight=s.sway=s.manual=s.balance=s.style=0;s.move='';s.manualLock=true;s.rail=s.turn=null;s.tricks=[];s.grabbing=false;s.crashes++;s.boosting=false
  if(spill){
    spill.reason=reason
    s.fall=spill.duration;s.impact=spill.severity
    s.v=Math.hypot(spill.vx,spill.vz)
    s.angleSpeed=s.lean=s.turnBack=0
  }
  emit(s,'crash','Wipeout',reason)
}
function launch(s,power,kind,height=0){
  s.takeoff=null
  if(s.trucks&&kind!=='edge')resetSupport(s)
  if(s.c.map>=10)s.lastFloor=groundY(s.c,s.x,s.z)
  s.exitTrick=s.departed===s.t&&s.qualifiedRail&&['snow','skate'].includes(s.c.gear)
  s.queue=null;s.transfer=false;s.style=0;s.move='';s.onRamp=power>8;s.lip=s.onRamp?1.27:s.departed===s.t?.68:0;s.flight=power/8;s.vy=power;s.air=.04;s.flip=s.spin=s.hold=0;s.tricks=[];s.turn=null
  if(s.flow)arc(s,kind||'ollie',power,s.contact?Math.max(height,s.flow.guide,s.flow.release):height)
  if(kind!=='edge')emit(s,'pop')
}
function reward(s,points,name){
  s.combo=s.link>0?Math.min(8,s.combo+1):1
  const repeated=name===s.lastName&&s.c.town
  if(s.transfer){s.skills.transfers++;name='Transfer + '+name;points+=420;s.transfer=false}
  s.maxCombo=Math.max(s.maxCombo,s.combo);s.last=s.t;s.landed++;s.lastName=name
  s.repeats=repeated?(s.repeats||0)+1:0
  s.link=s.c.town?2.65:5.7
  let score=Math.round(points*(1+.25*(s.combo-1))*(repeated?(s.repeats>1?.32:.55):1))
  s.score+=score;s.boost=Math.min(100,s.boost+points*.034)
  emit(s,'trick',name,'+'+score.toLocaleString('en-US')+' pts'+(s.combo>1?'   ×'+(1+.25*(s.combo-1)):''))
}
export function airtime(s){return s.flow?flightTime(s):(s.vy+Math.sqrt(s.vy*s.vy+32*s.air))/16}
function airStep(s,k,dt){
  const previousHeight=s.air
  const modern=!!s.flow
  // A neutral jump pressed just ahead of contact is an ollie on the
  // landing. A directional swipe is still a deliberate aerial spin.
  if(modern&&k.jump&&!k.spinSign&&airtime(s)<.128){
    s.flow.buffer=.145;k={...k,jump:false}
  }
  if(modern&&s.turn&&(k.trick||k.jump||k.flip)){
    const left=(1-s.turn.phase)*s.turn.duration
    if(left<=.20||k.trick)s.queue={trick:k.trick,jump:k.jump,flip:k.flip,dir:k.dir,spinSign:k.spinSign}
  }
  if(s.queue&&!s.turn){k={...k,...s.queue};s.queue=null}
  // A short automatic hop can take one style. Do not turn a follow-up
  // tap at the wheels-down cue into a half rotation and a forced bail.
  if(s.contact&&s.flow.autoExit&&s.tricks.length&&airtime(s)<.29)
    k={...k,trick:false,flip:false,jump:false}
  // Accept the second thumb tap during the first style, even before
  // the normal end-of-trick buffer. Held buttons do not produce tap edges.
  if(!modern&&s.c.map>=10&&s.turn?.type==='style'&&k.trick)s.queue={trick:true,dir:k.dir}
  if(!s.turn&&k.trick){
    const follow=(modern||s.c.map>=10)&&s.tricks.some(name=>moves.skate.some(([basic])=>name===basic))
    let [move,duration,points]=follow?doubles[k.dir<-.28?1:k.dir>.28?2:0]:styleMove(s.c.gear,k.dir)
    if(modern)duration*=.84
    s.move=move;s.turn={type:'style',move,points,phase:0,duration,sign:k.dir<0?-1:1};emit(s,'rotate')
  }else if(!s.turn&&(k.jump||k.flip)){
    let flip=k.flip
    s.turn={type:flip?'flip':'spin',phase:0,duration:modern?(flip?.57:.46):(flip?.72:.56),sign:k.spinSign||(k.dir<0?-1:1)}
    emit(s,'rotate')
  }
  let turn=s.turn
  if(turn){
    turn.phase=clip(turn.phase+dt/turn.duration)
    s[turn.type]=Math.PI*2*ease(turn.phase)*turn.sign
    if(turn.phase>=1){s.tricks.push(turn.move||turn.type);s.turn=null;s[turn.type]=0;s.move=''}
    if(!modern&&turn.phase>.72&&(k.trick||k.flip||k.jump))s.queue={trick:k.trick,flip:k.flip,jump:k.jump,dir:k.dir,spinSign:k.spinSign}
  }else if(s.queue){s.queue=null
  }
  s.grabbing=!!k.hold
  if(s.grabbing)s.hold+=dt
  // Air is clearance relative to the terrain. Keep the ballistic path in
  // world space as the deck drops away or a transition rises under the rider.
  if(s.c.map>=10){
    const floor=groundY(s.c,s.x,s.z)
    s.air+=(s.lastFloor??floor)-floor
    s.lastFloor=floor
  }
  if(modern){
    s.air+=s.vy*dt-.5*s.flow.gravity*dt*dt
    s.vy-=s.flow.gravity*dt
  }else{s.air+=s.vy*dt-8*dt*dt;s.vy-=16*dt}
  const landing=s.trucks&&s.air<2?touchdown(s):null
  if(!s.trucks&&modern&&s.vy<0&&s.air>0&&s.air<1.28&&s.air<=groundRamp(s,true)){
    s.flow.approach=s.air
    s.air=0
  }
  // Catch the trucks on the way down, before the wheels sink through a
  // ledge. The same segment acceptance is used by the ground lock below.
  if((s.lines||modern)&&s.air>0&&s.air<.74&&s.vy<0&&altitude(s)<=.715&&s.v>4&&s.t-s.departed>.36){
    for(const o of s.obs){
      if(o.type!=='rail')continue
      const x=s.x-o.x,z=s.z-o.z,along=x*o.sin+z*o.cos,align=Math.cos(s.heading-o.a)
      if(Math.abs(align)>.69&&Math.abs(along)<o.length/2&&along*Math.sign(align)<=o.length*.26&&
        Math.abs(x*o.cos-z*o.sin)<=o.r){
        if(s.contact){
          if(previousHeight<.48||s.flow.blocked===o)continue
          s.flow.onBar=o
        }
        s.air=0;break
      }
    }
  }
  // Catch a pool rim on the descent using the same lower-left hold as a
  // rolling grind. Test the height of the deck, not the bottom of the pool.
  let lip
  if(s.contact&&s.c.map===10&&s.vy<0&&k.manual&&s.t-s.departed>.45){
    const clearance=s.air+s.lastFloor
    if(clearance<=.20&&clearance>=-.24)lip=closestRim(s.x,s.z,s.heading,1.1)
    if(lip)s.air=0
  }
  if(s.air<=0){
    if(s.contact){
      s.flow.vert=null;s.flow.autoExit=false
      if(lip)s.flow.approach=Math.max(0,.082-s.lastFloor)
    }
    const down=landing?.down??-s.vy
    s.landingTime=s.t;s.impact=clip(down/13,.25,1)
    s.air=s.vy=s.spin=s.flip=s.style=0;s.move='';s.queue=null;s.grabbing=false
    if(s.turn){
      if(s.turn.phase<(modern?.78:.83)&&s.turn.phase>.13){bail(s,'Start the rotation earlier',down);return}
      if(s.turn.phase>=(modern?.78:.83))s.tricks.push(s.turn.move||s.turn.type)
      s.turn=null
    }
    let spins=s.tricks.filter(t=>t==='spin').length,flips=s.tricks.filter(t=>t==='flip').length,grab=s.hold>.25
    let moves=s.tricks.filter(t=>t!=='spin'&&t!=='flip')
    let bonus=moves.reduce((a,m,i)=>a+(moves.indexOf(m)===i?1:.65)*[-1,0,1].map(d=>styleMove(s.c.gear,d)).concat(doubles).find(row=>row[0]===m)[2],0)
    const styles=s.unique.size
    for(let move of moves){
      if(doubles.some(([name])=>name===move))s.skills.doubles=(s.skills.doubles||0)+1
      else s.unique.add(move)
    }
    const variety=styles<3&&s.unique.size===3
    const held='Grab'
    let points=spins*320+flips*460+(grab?180:0)+(spins&&flips?180:0)+bonus+Math.max(0,new Set(s.tricks).size-1)*120
    if(points){
      s.skills.airMoves+=spins+flips+moves.length+Number(grab)
      s.skills.kickflips+=moves.filter(m=>m==='Kickflip').length
      s.skills.flips+=flips
      if(spins&&flips)s.skills.mix++
      // The exit is only banked on a clean landing. A failed trick never pays.
      const exit=s.exitTrick
      if(exit)s.skills.exits++
      s.exitTrick=false
      const base=s.onRamp?points:Math.round(points*(s.c.town?.49:.32))
      if(modern)s.flow.landingTurn=.23
      reward(s,base+(exit?350:0),[exit?'Rail out':'',spins?spins*360+'°':'',flips?((flips>1?flips+'× ':'')+'Flip'):'',...moves,grab?held:''].filter(Boolean).join(' + '))
      if(s.port)portLanding(s,spins,flips,grab,moves,exit)
      if(s.lines)landedLine(s,spins,flips,grab,moves,exit)
    }else emit(s,'land')
    if(lip)findCoping(s,{manual:true},lip)
    if(landing?.edge&&!s.rail&&!s.fall){
      const o=landing.edge
      const along=(s.x-o.x)*o.sin+(s.z-o.z)*o.cos
      lock(s,o,along,Math.cos(s.heading-o.a))
    }
    if(variety&&s.c.kind==='park'){s.score+=1000;emit(s,'power','All three styles','+1,000 pts')}
  }
}
function lock(s,o,along,alignment){
  s.railSign=Math.sign(alignment)
  s.railDist=o.length/2+along*s.railSign
  s.railEntry=s.railDist
  s.rail=o
  if(s.flow)catchRail(s,o)
  else{s.heading+=Math.asin(Math.sin(o.a-s.heading)*s.railSign);s.angleSpeed=0}
  s.transfer=!!(s.lastRail&&o!==s.lastRail&&s.t-s.departed<3.6)
  if(s.lines&&!s.flow){
    s.balance=0;s.x=o.x+along*o.sin;s.z=o.z+along*o.cos
    s.v=Math.max(4.1,s.v*Math.abs(alignment))
  }
  s.manual=0;emit(s,'rail',o.crest?'Coping grind':slideLabels[s.c.gear],'Jump to dismount')
}
function shiftGrind(s,dir){
  if(s.railStyle)return
  s.railStyle=dir>.28?2:1
  s.railStyleStart=s.railDist
  const longSwitch=s.lines&&[1,16,20].includes(s.rail?.spot)
  emit(s,'rail',railStyles[s.c.gear][s.railStyle-1],longSwitch?'Hold for 6 m':'Hold for 2 m')
}
function slideOff(s){
  const coping=s.rail.curve
  let dist=s.railDist-(s.railEntry||0);s.departed=s.t;s.lastRail=s.rail;s.rail=null;s.balance=0
  const shift=s.railStyle&&s.railDist-s.railStyleStart>=2
  s.qualifiedRail=dist>2
  if(s.qualifiedRail){s.skills.grinds++;if(shift)s.skills.switches++}
  if(s.lines)railLine(s,s.lastRail,dist,shift)
  if(s.port)portRail(s,s.lastRail,shift)
  if(coping&&dist>2&&!s.lines)s.skills.coping=(s.skills.coping||0)+dist
  if(dist>2)reward(s,Math.round(dist*(coping||s.lastRail.crest?48:34))+(shift?275:0),shift?railStyles[s.c.gear][s.railStyle-1]:s.lastRail.crest?'Coping grind':coping&&!s.lines?'Pool grind':slideLabels[s.c.gear])
  s.railStyle=0
}
function advanceBots(s,dt){
  for(let [i,b] of s.bots.entries()){
    let z=b.z
    b.v=Math.min(b.v+dt*(7.8+i*.5),b.pace*(1+.048*Math.sin(z*.034+i*4)))
    b.z+=dt*b.v
    let target=centre(s.c,b.z)+b.lane+Math.sin(z*.029+i*3)*1.8
    for(let o of s.obs){
      let d=o.z-z
      if(d>32)break
      if(d < -2)continue
      if((o.type==='fir'||o.type==='rock')&&Math.abs(o.x-target)<2.25)target=o.x+Math.sign(target-o.x||1)*2.4
      if(o.type==='ramp'&&z<o.z&&b.z>=o.z&&Math.abs(o.x-b.x)<o.r)b.vy=9
    }
    b.lean=clip((target-b.x)*.4,-1,1)
    b.x+=clip((target-b.x)*dt*3,-9*dt,9*dt)
    b.air=Math.max(0,b.air+b.vy*dt)
    b.vy=b.air?b.vy-16*dt:0
  }
  s.place=1+s.bots.filter(b=>b.z>s.z).length
}
export function advance(s,k={}){
  if(s.done)return
  let dt=step,c=s.c,dir=clip(k.dir||0,-1,1),old=s.z,ox=s.x
  s.t+=dt;s.tick++
  if(s.trucks)s.trucks.manual=!!k.manual
  if(s.dynamics){
    const d=s.dynamics
    if(d.tracks.length&&s.t-d.tracks[0].time>15)d.tracks.shift()
    if(d.spill){
      stepSpill(s,k,dt)
      if(!d.spill&&s.trucks){
        // Stand up on the same surface the skater finished sliding on.
        support(s,s.x,s.z)
        s.trucks.landed=s.trucks.face?.o||null
      }
      finishTownTick(s);return
    }
  }
  if(s.flow){
    const f=s.flow
    if(s.contact)f.onBar=null
    if(!s.air&&f.buffer>0&&!s.fall&&!s.stall){k={...k,jump:true};f.buffer=0}
    f.buffer=Math.max(0,f.buffer-dt)
    if(!s.air&&!s.rail&&(k.trick||k.flip)&&!s.fall){
      f.held=.145;f.next={trick:k.trick,flip:k.flip,dir,railSide:k.railSide}
    }else if(f.held>0){
      f.held=Math.max(0,f.held-dt)
      if(s.air||s.rail){
        if(!k.trick&&!k.flip)k={...k,...f.next}
        f.held=0
      }
    }
  }
  if(!s.manual&&!s.rail&&!(s.flow&&s.air&&s.link>0))s.link=Math.max(0,s.link-dt)
  if(s.link===0)s.combo=0
  if(!s.dynamics?.wall)balance(s,k,dt,dir)
  if(s.dynamics?.spill){finishTownTick(s);return}
  // Shift the hips and unweight the front wheel or nose before the torso follows.
  s.weight=mix(s.weight,s.manual?1:0,dt*(s.manual?18:14))
  s.sway=mix(s.sway,s.manual?s.balance:0,dt*12)
  if(s.c.town){rideTown(s,k,dt,dir);return}
  if(s.manual)dir*=.4
  s.burst=Math.max(0,s.burst-dt);s.fall=Math.max(0,s.fall-dt)
  let boost=k.boost&&s.boost>0&&!s.fall&&!k.brake&&!s.rail
  if(boost)s.boost=Math.max(0,s.boost-19*dt)
  else if(!k.boost&&!s.fall)s.boost=Math.min(100,s.boost+2.3*dt)
  s.boosting=!!(boost||s.burst)
  let edge=Math.abs(s.x-centre(c,s.z))>c.w-.55
  let target=c.base+(boost?9.3:0)+(s.burst?6.5:0)-Math.abs(s.lean)*1.55
  if(edge)target*=.60
  if(k.brake&&!s.air)target=9
  if(s.fall)target=6
  s.v+=clip(target-s.v,-(k.brake?31:14)*dt,(s.boosting?19:8.2)*dt)
  s.topSpeed=Math.max(s.topSpeed,s.v)
  s.z+=dt*s.v
  if(s.fall)dir=0
  s.lean=mix(s.lean,dir,dt*8)
  let vel=dir*(s.air?6:10.8)*(k.brake?.84:1)
  s.dx=mix(s.dx,vel,dt*(s.air?4.6:10.7))
  s.x+=s.dx*dt+(centre(c,s.z)-centre(c,old))*(s.air?.24:.58)
  if(s.rail){
    s.railDist=s.z-s.rail.z
    s.x=s.rail.x;s.dx=0
    if(k.trick)shiftGrind(s,k.railSide||dir)
    if(k.jump||s.railDist>=17)slideOff(s)
  }
  if(!s.fall){
    if(!s.air&&k.jump)launch(s,7.75)
    else if(s.air)airStep(s,k,dt)
  }
  let side=s.x-centre(c,s.z)
  if(Math.abs(side)>c.w+.65){
    s.x=centre(c,s.z)+Math.sign(side)*(c.w-.35);s.dx=0
    if(!s.fall){bail(s,'Course edge');s.dx=-Math.sign(side)*8}
  }
  for(let o of s.obs){
    if(o.z>s.z)break
    if(o.z<=old)continue
    let hit=Math.abs(o.x-mix(ox,s.x,(o.z-old)/(s.z-old)))<=o.r
    if(o.type==='gate'){
      s.passed++
      if(hit&&!s.fall){
        o.cleared=true;s.gates++;s.skills.bestGates=Math.max(s.skills.bestGates,++s.skills.gateRun);s.boost=Math.min(100,s.boost+8)
        emit(s,'gate','Gate clear',s.gates+' / '+c.count)
      }else {s.skills.gateRun=0;emit(s,'miss','Missed gate')}
    }
    if(!hit||s.fall)continue
    if(o.type==='pad'&&s.air<.55){
      s.skills.pads++;s.boost=Math.min(100,s.boost+30);s.burst=1.4;s.v=Math.max(s.v,c.base+5);o.cleared=true
      emit(s,'power','Surge','+30 boost')
    }
    if(o.type==='ramp'&&s.air<.28&&!s.turn){launch(s,c.kind==='race'?8.8:o.big?14.6:12.6);emit(s,'kicker')}
    if(o.type==='rail'&&!s.air){s.rail=o;s.railDist=0;s.x=o.x;s.transfer=s.t-s.departed<3.6&&o!==s.lastRail;emit(s,'rail',slideLabels[c.gear],'Jump to dismount')}
    if(o.type==='fir'||(o.type==='rock'&&s.air<1.14))bail(s,o.type==='fir'?'Tree impact':'Jump over rocks')
  }
  advanceBots(s,dt)
  if(s.tick%3===1){
    s.track.push([s.x,s.z,!!(s.air||s.fall||s.rail)])
    if(s.track.length>32)s.track.shift()
  }
  if(!s.free&&s.tick%9===1)recordFrame(s)
  if(s.z>=c.len){
    s.t-=(s.z-c.len)/s.v;s.z=c.len;s.done=true
    s.mark=c.kind==='race'?s.place:c.kind==='gate'?s.gates:s.score
    s.medal=s.free?0:c.goal.filter(n=>c.kind==='race'?s.mark<=n:s.mark>=n).length
    emit(s,'end')
  }
}
const trickNames=['',...new Set(Object.values(moves).flat().concat(doubles).map(([name])=>name))]
export function altitude(s){
  if(s.displayHeight!==undefined)return s.displayHeight
  if(s.dynamics?.spill)return s.dynamics.spill.lift
  if(s.flow){
    if(s.air)return s.air
    if(s.rail)return s.flow.railHeight
    return Math.max(s.flow.guide,s.flow.release,s.flow.approach)
  }
  if(s.c?.map>=10){
    if(s.air){
      const fraction=clip(airtime(s)/s.flight)
      return Math.max(.001,s.air+(s.lip||0)*fraction)
    }
    if(s.rail?.curve&&!s.lines)return .082-groundY(s.c,s.x,s.z)
  }
  return s.air?s.air+(s.lip||0)*clip(airtime(s)/s.flight):s.rail?.68:0
}
function recordFrame(s){
  const yaw=s.flow?s.heading+s.flow.grindYaw+s.flow.skid*.39:s.heading
  s.trace.push([s.x,s.z,altitude(s),s.lean,s.spin,s.flip,yaw,s.style,s.manual,trickNames.indexOf(s.move),Number(!!s.rail),Number(!!s.grabbing),s.railStyle||0,s.weight,s.sway,s.c.kind==='gate'?s.gates:s.score].map(n=>Math.round(n*100)/100))
}
export function ghostAt(trace,t){
  if(!trace||!trace.length)return null
  // The first sample is at tick 1, then every ninth tick.
  let n=Math.max(0,(t-step)*10),i=Math.floor(n),p=trace[i],q=trace[i+1]||p
  if(!Array.isArray(p)||!Array.isArray(q)||p.length<6||q.length<6)return null
  let [x,z,air,lean,spin,flip,heading=0,style=0,manual=0]=p.map((v,j)=>{
    const d=(q[j]??v)-v
    return j>=4&&j<=7?v+Math.atan2(Math.sin(d),Math.cos(d))*(n-i):mix(v,q[j]??v,n-i)
  })
  let nearest=n-i<.5?p:q
  return {x,z,air,lean,spin,flip,heading,style,manual,move:trickNames[nearest[9]]||'',rail:!!nearest[10],grabbing:!!nearest[11],railStyle:nearest[12]||0,weight:nearest[13],sway:nearest[14]||0,progress:p[15]}
}

// Landing a manual keeps the chain alive. Drift gradually gets stronger while balancing.
function balance(s,k,dt,dir){
  if(!k.manual)s.manualLock=false
  let held=k.manual&&!s.stall&&!s.manualLock&&!s.air&&!s.fall&&!s.rail&&!k.jump
  if(held){
    if(!s.manual)s.balance=0
    s.manual+=dt
    let sign=(s.landed%2===0?1:-1)
    s.balance+=dt*(sign*(.24+s.manual*.051)+Math.sin(s.t*3)*.25+dir*1.76)
    if(Math.abs(s.balance)>1){s.link=0;bail(s,'Countersteer to balance')}
  }else if(s.manual){
    if(!s.fall&&s.manual>=1-1e-6)s.skills.manual++
    if(!s.fall&&s.manual>.36)reward(s,Math.round(Math.min(s.manual,4)*98),turnLabels[s.c.gear])
    s.manual=s.balance=0
  }
}
export function endRide(s){
  if(s.done)return
  s.mark=s.score;s.medal=s.free?0:s.c.goal.filter(n=>s.score>=n).length
  s.done=true;emit(s,'end')
}
function findCoping(s,k,landed){
  if((s.c.map!==10&&!s.lines)||s.rail||s.fall||s.air||s.stall||s.t-s.departed<.45||s.v<3.2)return
  const hit=landed||(s.lines?closestRim(s.x,s.z,s.heading,1.15,[freightRail]):closestRim(s.x,s.z,s.heading,1.32))
  if(s.contact&&!landed){
    if(!s.lines&&groundY(s.c,s.x,s.z)<-1.03)return
    if(s.lines&&s.flow.blocked===freightRail){
      if(hit)return
      s.flow.blocked=null
    }
  }
  if(!hit)return
  if((s.lines?Math.abs(hit.alignment)>.75:k.manual)&&!k.jump){
    s.railCorrected=false
    if(s.flow){
      const point=onCurve(hit.line,hit.at)
      s.flow.rimWorld=groundY(s.c,s.x,s.z)+s.flow.approach
      s.flow.curveX=s.x-point.x;s.flow.curveZ=s.z-point.z
      s.flow.guide=0;s.flow.slip=0
    }
    s.rail=hit.line;s.railEntry=s.railDist=0;s.pathOffset=hit.at;s.railSign=hit.side
    s.manual=s.balance=s.angleSpeed=s.turnBack=0
    s.transfer=s.t-s.departed<3.6&&s.lastRail!==s.rail
    emit(s,'rail',s.lines?'Snake run':'Pool grind','Balance, then jump out')
  }
}
function bankTricks(s,k,oldX,oldZ){
  if(s.c.map<10||s.fall||s.air||s.rail||s.stall||s.t-s.lastBank<1.25)return
  const y=groundY(s.c,s.x,s.z),up=y-groundY(s.c,oldX,oldZ)
  const atLip=s.c.map===10?y>-.97&&y<-.02:s.c.map===11?y>1.16:y>3.65
  if(!atLip||up<.003||s.v<2.1||!k.brake)return
  s.stall=.68;s.lastBank=s.t;s.v=0;s.manual=s.balance=s.turnBack=0
  s.stallName=k.dir<-.24?'Nose stall':k.dir>.24?'Blunt stall':'Axle stall'
  s.stallHeading=s.heading
  emit(s,'rail',s.stallName,'Tap jump to pop out')
}
function finishTownTick(s){
  const c=s.c
  // Visual phases use distance and time, independent of renderer frame rate.
  if(!s.air&&!s.rail&&!s.fall)s.wheel=((s.wheel||0)+s.v*step/.037)%(Math.PI*2)
  if(s.fall||s.air||s.rail||s.manual||s.stall||s.dynamics?.wall)s.push=0
  else if(s.push||s.t<.3||s.boosting||s.v<c.base*.67){
    const next=(s.push||0)+step*(s.boosting?1.47:1.17)
    s.push=next>=1?0:next
  }
  if(s.flow)finishMotion(s,step)
  s.topSpeed=Math.max(s.topSpeed,s.v)
  if(s.lines)streetTick(s)
  if(s.port)portTick(s)
  if((!s.free||s.recordPace)&&s.tick%9===1)recordFrame(s)
  if(!s.free&&s.t+1e-6>=c.limit){s.t=c.limit;endRide(s)}
}
function rideTown(s,k,dt,dir){
  let {c,flow}=s,oldX=s.x,oldZ=s.z
  let edge
  if(s.stall>0){
    s.stall=Math.max(0,s.stall-dt)
    if(k.jump||s.stall<=0){
      const exit=s.stallHeading+Math.PI
      s.stall=0
      if(s.dynamics)redirect(s,exit,.31)
      else s.heading=exit
      s.v=c.base*.78
      s.skills.stalls=(s.skills.stalls||0)+1
      reward(s,360,s.stallName)
      if(flow&&!s.dynamics){flow.grindYaw=flow.impactYaw=-Math.PI;flow.rebound=.31}
      if(k.jump){launch(s,9.4,'bank',.13);s.lip=.13}
    }
    finishTownTick(s);return
  }
  const planting=s.dynamics?.wall
  if(!planting&&!s.trucks?.face)findCoping(s,k)
  s.fall=Math.max(0,s.fall-dt);s.burst=Math.max(0,s.burst-dt)
  if(planting)rollOut(s,k,dir,dt)
  else if(flow){
    if(k.reverse&&flow.landingTurn>0&&!s.rail&&!s.air&&!s.fall&&!s.turnBack){
      flow.landingTurn=0
      reward(s,175,'Revert')
    }
    flow.landingTurn=Math.max(0,flow.landingTurn-dt)
    dir=movement(s,k,dt,dir)
  }
  else{
    // ride1 skate challenges keep their original integrator.
    const boost=k.boost&&s.boost>0&&!s.fall&&!k.brake&&!s.rail&&!s.air
    if(boost)s.boost=Math.max(0,s.boost-18*dt)
    else if(!k.boost)s.boost=Math.min(100,s.boost+3*dt)
    s.boosting=!!(boost||s.burst)
    if(s.fall)dir=0
    if(s.manual)dir*=.21
    if(k.reverse&&!s.air&&!s.rail&&!s.fall&&!s.turnBack){s.turnBack=.42;s.turnDir=dir<0?-1:1}
    const speed=s.fall?2:k.brake?0:s.manual?c.base*.88:c.base+(boost?5:0)+(s.burst?3:0)
    s.v+=clip(speed-s.v,-dt*(k.brake?23:12),dt*8)
    if(s.lines&&!s.fall&&!s.rail&&!s.air&&!k.brake){
      const dx=Math.sin(s.heading)*.32,dz=Math.cos(s.heading)*.32
      const rise=groundY(c,s.x+dx,s.z+dz)-groundY(c,s.x-dx,s.z-dz)
      s.v=clip(s.v-dt*(13*rise/Math.hypot(.64,rise)+Math.abs(s.angleSpeed)*.54),0,22)
    }
    s.lean=mix(s.lean,dir,dt*9)
    s.angleSpeed=mix(s.angleSpeed,dir*(s.air?.5:1.84),dt*10.8)
    if(s.turnBack>0){
      let f=Math.min(dt,s.turnBack);s.heading+=s.turnDir*f*Math.PI/.42;s.turnBack-=f
    }else if(!s.rail)s.heading+=s.angleSpeed*dt
  }
  if(s.contact&&!planting)flow.plant=Math.max(0,(flow.plant||0)-dt)
  if(s.rail?.curve){
    stepCurve(s,dt)
    if(flow)followCurve(s,dt)
    if(s.lines){
      // Signed direction and time-dependent balance adapted from GodotSkate.
      s.balance+=dt*s.railSign*(.16+.007*s.railDist)
      if(dir*s.balance<-.015)s.railCorrected=true
    }
    s.balance+=dt*dir*1.85
    if(k.trick)shiftGrind(s,k.railSide||dir)
    if(Math.abs(s.balance)>1)bail(s,s.lines?'Countersteer on the bend':'Countersteer on the coping')
    else if(k.jump||k.brake||!s.rail.closed&&(s.pathOffset<=0||s.pathOffset>=s.rail.length)){
      slideOff(s)
      if(flow)depart(s,dir,k.jump)
      else s.heading+=dir*.69
      if(s.contact&&k.jump&&!s.lines){
        // A neutral tap drops into the bowl. Steering towards the deck
        // transfers out. Path orientation gives the inside on every loop.
        const face=onCurve(s.lastRail,s.pathOffset).direction
        const inward=Math.abs(dir)<.2||dir*s.railSign>0
        const aim=face+(s.railSign<0?Math.PI:0)+s.railSign*(inward?.98:-.82)
        redirect(s,aim)
      }
      if(k.jump&&!s.contact){launch(s,8.1,'out',flow?.release);s.lip=s.lines?.68:.082}
    }
  }else if(s.rail){
    let o=s.rail
    s.railDist+=s.v*dt
    let d=(s.railDist-o.length/2)*s.railSign
    if(flow)grind(s,o,d,dt)
    else{s.x=o.x+d*o.sin;s.z=o.z+d*o.cos}
    if(k.trick)shiftGrind(s,k.railSide||dir)
    if(s.lines){
      // Increasing time on the trucks amplifies drift. A short tap shifts
      // stance, while small corrections continue to act through the meter.
      const d=s.railDist-s.railEntry
      s.balance+=dt*(s.railSign*(.13+.012*d)+.14*Math.sin(3*s.t)+dir*1.68)
      if(Math.abs(s.balance)>1)bail(s,'Countersteer on the rail')
    }
    if(s.rail&&(k.jump||s.railDist>=o.length||k.brake)){
      slideOff(s)
      if(flow)depart(s,dir,k.jump)
    }
  }else if(flow){
    if(s.contact&&flow.vert)bowlAir(s,dt,dir,k.manual)
    else moveFree(s,dt)
    if(!planting)lineUp(s,dir,dt)
    if(s.contact)solids(s,oldX,oldZ,dir)
    if(s.dynamics?.collision){
      bail(s,s.dynamics.collision.kind+' impact · Jump earlier')
      finishTownTick(s);return
    }
    if(s.trucks&&!s.air&&!s.fall)edge=support(s,oldX,oldZ)
  }else{
    s.x+=Math.sin(s.heading)*s.v*dt;s.z+=Math.cos(s.heading)*s.v*dt
  }
  if(!s.fall){
    const vert=s.contact&&!edge&&!s.trucks?.face&&transition(s,oldX,oldZ,k)
    if(planting&&k.jump&&!s.air){
      launch(s,8.95,'bank',s.trucks?.face?.h||edge?.height||.09)
    }else if(edge){
      if(k.jump)launch(s,7.48,'ollie',edge.height)
      else launch(s,edge.vy,'edge',edge.height)
    }else if(s.trucks?.grace&&s.air&&k.jump&&!k.spinSign){
      launch(s,7.48,'ollie',s.air)
    }else if(vert){
      launch(s,vert,'bank',.035)
      emit(s,'kicker',k.jump?'High air':'Pool air','Hold balance to catch the rim')
    }else if(s.contact&&s.departed===s.t&&!k.jump&&!k.brake){
      // Lift both trucks on reaching an open end even without an input.
      s.v+=clip((s.c.base-s.v)*.77,0,2.85)
      launch(s,4.3,'rolloff',flow.release)
      flow.autoExit=true;flow.grace=.119;s.exitTrick=false
    }else if(s.contact&&s.air&&flow.autoExit&&flow.grace>0&&k.jump&&!k.spinSign){
      flow.autoExit=false
      launch(s,7.56,'out',s.air);s.exitTrick=s.qualifiedRail
    }else if(flow&&!s.air&&k.jump&&flow.grace>0){
      launch(s,7.56,'out',flow.release)
      s.exitTrick=s.qualifiedRail
    }else if(flow&&!s.air&&k.jump&&flow.approach>.12&&flow.pitch<0&&s.v>3&&
      (!s.trucks||s.trucks.face&&!s.trucks.landed&&s.trucks.grade>.055)){
      // A well-timed pop up the ramp adds lift at its crest.
      flow.preload=.38
    }else if(!s.air&&k.jump){
      const lift=c.map>=10?groundY(c,s.x,s.z)-groundY(c,oldX,oldZ):0
      const pop=s.trucks&&!s.trucks.face?sidePop(s):0
      if(s.trucks?.face)launch(s,7.48+Math.max(0,s.trucks.grade)*3.8,'ollie',s.trucks.face.h)
      else if(pop>7.28)launch(s,pop,'side',flow.guide)
      else if(lift>.011){launch(s,Math.min(13.5,8.85+lift*35));s.lip=.02}
      else launch(s,c.gear==='skate'?7.48:7.95,'ollie',flow?Math.max(flow.guide,flow.approach):0)
    }
    else if(s.air)airStep(s,k,dt)
  }
  if(s.dynamics?.spill){finishTownTick(s);return}
  for(let o of s.obs){
    let x=s.x-o.x,z=s.z-o.z
    const reach=Math.max(17,o.length/2+o.r)
    if(Math.abs(x)>reach||Math.abs(z)>reach)continue
    let across=x*o.cos-z*o.sin,along=x*o.sin+z*o.cos
    if(o.type==='star'&&!o.cleared&&Math.hypot(x,z)<3.7){
      o.cleared=true;s.stars++
      let n=s.stars===5?2500:500
      s.score+=n;s.boost=Math.min(100,s.boost+20)
      emit(s,'power',s.stars===5?'All five stars!':'Star '+s.stars+' / 5','+'+n+' pts')
      continue
    }
    if(s.air||s.rail||s.fall||Math.abs(across)>o.r)continue
    let last=(oldX-o.x)*o.sin+(oldZ-o.z)*o.cos,alignment=Math.cos(s.heading-o.a)
    if(o.type==='rail'&&canLock(s,o,along,last,alignment)&&Math.abs(along)<o.length/2&&Math.abs(alignment)>.69&&s.t-s.departed>.36&&s.v>4){
      s.railSign=Math.sign(alignment)
      s.railDist=o.length/2+along*s.railSign
      if(s.railDist>o.length*.76)continue
      lock(s,o,along,alignment)
    }
    if(last*along<=0&&last!==along){
      if(o.type==='ramp'&&s.v>3&&Math.abs(alignment)>.35&&lipAllowed(s,o,along,alignment)){
        const lip=flow?Math.min(1.27,flow.approach+dt*11):1.27
        launch(s,(o.high?13:10.4)+Math.min(s.v*.085,1.8)+(flow?.preload>0?.92:0),'ramp',lip)
        if(s.lines){s.takeoff=o;s.launchDir=Math.sign(alignment)}
        emit(s,'kicker')
      }else if(o.type==='pad'){s.burst=1.4;s.boost=Math.min(100,s.boost+25);emit(s,'power','Surge','+25 boost')}
    }
  }
  if(s.lines&&!s.port&&!s.fall&&!s.rail&&s.air<1.48&&Math.abs(Math.abs(s.x)-8.6)<1.04){
    traffic(s.t,(x,z)=>{
      if(!s.fall&&Math.abs(s.x-x)<1.04&&Math.abs(s.z-z)<2.04)bail(s,'Traffic · jump or use the pavement')
    })
  }
  if(!s.dynamics?.wall)bankTricks(s,k,oldX,oldZ)
  // A glancing approach to a storefront keeps you moving along the bank.
  let bankX=false,bankZ=false,block=-1
  for(let b of s.blocks){
    let x=s.x-b.x,z=s.z-b.z
    let px=b.hw+1.45-Math.abs(x),pz=b.hl+1.45-Math.abs(z)
    if(px<=0||pz<=0)continue
    const margin=s.contact?.012:.21
    if(px<pz){s.x+=Math.sign(x)*(px+margin);bankX=x*Math.sin(s.heading)<0}
    else{s.z+=Math.sign(z)*(pz+margin);bankZ=z*Math.cos(s.heading)<0}
    if(s.contact&&(bankX||bankZ))block=s.blocks.indexOf(b)
  }
  if(flow)flow.preload=Math.max(0,flow.preload-dt)

  let wallX=Math.abs(s.x)>c.w-3,wallZ=Math.abs(s.z)>c.length/2-3
  if(wallX||wallZ||bankX||bankZ){
    if(flow){
      if(s.contact){
        const axis=wallX||bankX?'x':'z'
        s.x=clip(s.x,3.01-c.w,c.w-3.01);s.z=clip(s.z,3.01-c.length/2,c.length/2-3.01)
        if(s.dynamics&&s.stall){finishTownTick(s);return}
        const mark=paintWall(s,block,axis,dir,k)
        if(mark){
          if(mark.hop&&!s.air)launch(s,9.65,'bank',s.trucks?.face?.h||.028)
          if(mark.fresh)reward(s,320,'Call Me Daddy')
          emit(s,'stamp','Call Me Daddy',mark.fresh?'Wall stamp · '+s.contact.painted.size+' this run':'Wall ride')
          finishTownTick(s);return
        }
      }
      const direct=deflect(s,wallX||bankX,wallZ||bankZ)
      s.x=clip(s.x,3.04-c.w,c.w-3.04);s.z=clip(s.z,3.04-c.length/2,c.length/2-3.04)
      if(!s.contact&&direct&&!s.air&&!s.fall&&s.v>4&&s.t-s.lastBank>1.3&&
          (c.map===11||c.map===12)&&groundY(c,s.x,s.z)>1.2){
        s.lastBank=s.t;launch(s,10.8,'bank',.02);emit(s,'kicker')
      }
      finishTownTick(s);return
    }
    let angle=s.heading
    if(wallX||bankX)angle=-angle
    if(wallZ||bankZ)angle=Math.PI-angle
    s.heading+=Math.atan2(Math.sin(angle-s.heading),Math.cos(angle-s.heading))
    s.x=clip(s.x,4-c.w,c.w-4);s.z=clip(s.z,4-c.length/2,c.length/2-4)
    s.turnBack=0;s.rail=null;s.railStyle=0
    if(!s.air&&!s.fall&&s.t-s.lastBank>1.3&&s.v>5&&(wallX||wallZ||bankX&&Math.abs(Math.sin(s.heading))>.48||bankZ&&Math.abs(Math.cos(s.heading))>.48)){
      launch(s,11.7);if(c.map>=10)s.lip=.05;s.lastBank=s.t;emit(s,'kicker')
    }
  }
  finishTownTick(s)
}
