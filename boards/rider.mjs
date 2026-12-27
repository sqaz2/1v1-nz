// Articulated rider. The joints are in board coordinates, including in the locker view.
import {clip, mix, suits} from './tour.mjs'
import {fallPose} from './spills.mjs'
const {sin,cos,PI,abs}=Math
const rgb=new Map()
function paint(hex,f){
  if(f===1)return hex
  const key=hex+Math.round(f*32)
  if(!rgb.has(key)){
    let n=parseInt(hex.slice(1),16)
    rgb.set(key,'rgb('+[(n>>16),(n>>8)&255,n&255].map(x=>Math.min(255,Math.round(x*f))).join(',')+')')
  }
  return rgb.get(key)
}
const along=(a,b,f)=>a.map((x,i)=>mix(x,b[i],f))
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=v=>{let d=Math.hypot(...v)||1;return v.map(x=>x/d)}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const ink='#101c31', navy='#25334b', black='#080f20'
export function rider(ctx,x,y,scale,r,suit=0,clock=0,angle=null){
  const [,coat,hi,lo,accent]=suits[suit]
  const q=r.dynamics?.spill&&fallPose(r.dynamics.spill)
  const reel=q?.reel
  const lean=r.lean||0,fall=q?0:r.fall||0,air=r.rail?0:clip((r.air||0)*1.4),slide=!!r.rail,grab=air*Number(!!r.grabbing)
  const gear=r.c?.gear||r.gear||'snow',skate=gear==='skate'
  let style=r.style||0,kick=Math.abs(sin(style*.5)),manual=(r.rail||r.air)?0:r.weight??clip((r.manual||0)*6)
  let sway=(r.sway||0)*manual
  const spring=r.trucks&&!q?r.flow.load:0
  const crouch=.125*spring+.029*sin(clock*6)+.067+manual*.085+air*.13+Number(!!r.boosting)*.14+grab*.16
  const grind=r.railStyle||0
  const press=grind?(grind===1?1:-1):0
  const yaw=(angle??(1.02-lean*.47+(slide?(skate?(grind===1?-.98:.45):grind?.41:-.99):0)+air*-.34))+(r.spin||0)+fall*7+(r.move==='Cork 360'?style:0)
  const pitch=(r.trucks&&!q?r.flow.pitch:0)+(skate&&grind===1?0:press*.23)+(r.flip||0)+fall*5+air*.1- .325*manual+(r.move==='Rodeo'?style:0)
  const tilt=(r.trucks&&!q?-r.flow.cross:0)+press*.18+lean*.42+sway*.37+fall*2.2+air*.19+kick*({Method:-.89,Tabletop:1.12,'Cork 360':.62,Rodeo:-.76}[r.move]||0)
  let ca=cos(yaw),sa=sin(yaw)
  const cb=cos(pitch),sb=sin(pitch),cc=cos(tilt),sc=sin(tilt)
  const faces=[],pivot=.76-crouch, view=angle===null?.265:.075, small=scale<32
  function vertex(v){
    if(reel){
      const [x,y,z]=v,c=cos(reel.theta),s=sin(reel.theta)
      v=[x,.28+(y-.28)*c-z*s,z*c+(y-.28)*s+reel.shift]
    }
    let u=v[0]*ca-v[2]*sa,w=v[0]*sa+v[2]*ca,h=v[1]-pivot
    let a=h*cb-w*sb,b=h*sb+w*cb
    let j=u*cc+a*sc+sc*pivot*(1-air),k=a*cc-u*sc+pivot
    return [j,-k-b*view-manual*(skate?.078:.219),b-k*view]
  }
  function face(col,arr,bias=0){
    let p=arr.map(vertex)
    let depth=bias
    for(let a of p) depth+=a[2]/p.length
    faces.push([depth,col,p])
  }
  function tube(a,b,ra,rb,col,depth=1,n=small?5:8,bias=0){
    let axis=unit(b.map((v,i)=>v-a[i]))
    let d=unit(cross(axis, abs(axis[2])>.96?[0,1,0]:[0,0,1])), e=cross(d,axis)
    let prevA,prevB
    for(let i=0;i<=n;i++){
      let theta=(i+.5)*2*PI/n,dx=cos(theta),dz=sin(theta)*depth
      let v=d.map((f,j)=>f*dx+e[j]*dz),p=a.map((f,j)=>f+v[j]*ra),q=b.map((f,j)=>f+v[j]*rb)
      if(i>0){
        let l=vertex(v),o=vertex([0,0,0])
        let light=.91+.16*(l[0]-o[0])-.27*(l[1]-o[1])-.09*(l[2]-o[2])
        face(paint(col,light),[prevA,prevB,q,p],bias)
      }
      prevA=p;prevB=q
    }
    let cap=(center,rad)=>Array.from({length:n},(_,i)=>{
      let t=(i+.5)*2*PI/n;return center.map((x,j)=>x+(d[j]*cos(t)+e[j]*sin(t)*depth)*rad)
    })
    face(col,cap(b,rb),bias+.018);face(paint(col,.74),cap(a,ra),bias+.018)
  }
  function band(a,b,s,t,r1,r2,col,d=1,n,bias){tube(along(a,b,s),along(a,b,t),r1,r2,col,d,n,bias)}
  function orb(p,r,col,d=1){
    let a=add(p,[0,-r,0]),b=add(p,[0,r,0])
    band(a,b,.04,.35,r*.42,r,col,d);band(a,b,.35,.74,r,r*.9,col,d)
    band(a,b,.74,.98,r*.9,r*.38,paint(col,1.12),d)
  }
  // Laminated deck, upturned tips, edge and diagonal graphics.
  let profile=[[-1,.08,.115],[-.93,.025,.174],[-.78,0,.19],[-.45,0,.175],[0,0,.15],[.45,0,.175],[.78,0,.19],[.93,.025,.174],[1,.08,.115]]
  let B=(i,s,h=0)=>{
    if(!skate)return [profile[i][0],profile[i][1]+h,s*profile[i][2]]
    let a=r.move==='Pop shove-it'?style:0,b=r.move==='Kickflip'||r.move==='Heelflip'?style:0
    let x=profile[i][0]*.663,y=profile[i][1]+h,z=s*profile[i][2]*.87
    return [x*cos(a)-z*sin(a),.12+y*cos(b)-z*sin(b),x*sin(a)+(z*cos(b)+y*sin(b))*cos(a)]
  }
  for(let i=1;i<profile.length;i++){
    face(ink,[B(i-1,1),B(i,1),B(i,-1),B(i-1,-1)],.025)
    face(i%3===0?accent:ink,[B(i-1,1,-.053),B(i,1,-.053),B(i,-1,-.053),B(i-1,-1,-.053)],.03)
    for(let j of [-1,1])face(accent,[B(i-1,j),B(i,j),B(i,j,-.046),B(i-1,j,-.046)],-.035)
  }
  for(let j of [-1,1]){
    if(skate){
      const a=j===1?5:3
      for(let side of [-1,1])orb(B(a,side*.89,-.104),.061,'#fff0c8')
      tube(B(a,.69,-.08),B(a,-.69,-.08),.025,.025,navy)
    }else face(accent,[[j*.55,.01,-.17],[j*.91,.04,.01],[j*.73,.01,.01],[j*.94,.044,.15],[j*.52,.01,.02],[j*.68,.01,-.015]],-.06)
  }
  if(r.deckOnly)return draw()
  if(q)faces.length=0
  const hips=[-.05-.13*manual,.76-crouch*.68,-.048+sway*.1],neck=[.12+lean*.06+.08*manual-.11*sway,1.37-crouch,.07+crouch*.6+sway*.16]
  if(q){
    hips[1]-=.34*q.drop+.14*q.load
    neck[0]+=.49*q.drop;neck[1]-=.81*q.drop+.2*q.load
    neck[2]-=.28*q.roll
    if(reel){
      neck[1]-=.25*reel.curl
      neck[0]-=.085*reel.curl
    }
  }
  const head=add(neck,[.065,.175,.03])
  for(let j of [-1,1]){
    const ankle=[j*(skate?.25:.345),.13+(skate?.115+kick*.26:0),.01],knee=[j*.36+.082-.11*manual,.44-crouch*.36-(j===1?.085:0)*manual,.19+crouch*.48+manual*.1],hip=add(hips,[j*.135,0,0])
    if(q){ankle[0]-=.58*q.drop;knee[0]-=.23*q.drop;knee[1]-=.16*q.drop}
    if(reel){
      const target=[-.79+.41*reel.curl,.2-.19*reel.curl+j*.1*reel.kick,j*.12]
      ankle.splice(0,3,...along(ankle,target,reel.weight))
      knee.splice(0,3,...along(knee,[-.41+.2*reel.curl,.24-.42*reel.curl,j*.14],reel.weight))
      hip.splice(0,3,...along(hip,add(hips,[0,0,j*.1]),reel.weight))
    }
    if(skate){
      let sole=add(ankle,[j*.01,-.056,.046])
      tube(add(sole,[0,-.06,0]),add(sole,[0,-.024,0]),.112,.113,'#fff9e9',1.74)
      tube(add(sole,[0,-.022,0]),add(sole,[0,.082,-.022]),.115,.102,ink,1.75)
      tube(add(sole,[0,.058,-.03]),add(ankle,[0,.126,0]),.099,.096,lo,1.18)
      band(ankle,knee,.17,.42,.097,.102,'#f2e4d0')
      band(ankle,knee,.34,.41,.104,.108,ink)
    }else{
      tube(add(ankle,[.017*j,-.075,.015]),add(ankle,[.017*j,.073,.015]),.155,.126,black,1.41,6)
      tube(ankle,add(ankle,[0,.17,0]),.119,.118,ink)
      if(!small){
        tube(add(ankle,[.017*j,-.11,.015]),add(ankle,[.017*j,-.067,.015]),.158,.158,accent,1.42,6)
        tube(add(ankle,[0,-.076,-.114]),add(ankle,[0,.131,-.087]),.152,.114,navy,.42,6)
        tube(add(ankle,[0,.046,-.114]),add(ankle,[0,.081,-.114]),.147,.141,accent,.43,6)
        band(ankle,knee,.15,.27,.133,.134,'#60708b')
      }
    }
    band(ankle,knee,skate?.42:.24,1.07,skate?.125:.155,.142,navy,1.04)
    band(knee,hip,-.1,1.15,.15,.174,ink,1.05)
    if(!small){
      band(knee,hip,.08,.39,.16,.168,navy)
      band(ankle,knee,.61,.77,.154,.158,'#1e2941')
    }
  }
  ca=cos(yaw-.62*(1-(reel?.weight||0)));sa=sin(yaw-.62*(1-(reel?.weight||0)))
  band(hips,neck,-.19,.26,.255,.214,ink,.8)
  band(hips,neck,-.10,.31,.263,.255,coat,.79,small?6:10)
  band(hips,neck,.31,.76,.255,.285,coat,.79,small?6:10)
  band(hips,neck,.71,.99,.289,.254,lo,.81)
  band(hips,neck,.84,1.04,.293,.23,hi,.82)
  if(!small){
    band(hips,neck,-.085,-.045,.27,.27,lo,.8)
    // Back patch and angular ridge mark.
    let P=(a,b)=>add(along(hips,neck,b),[a,0,-.238])
    face(ink,[P(-.16,.03),P(.16,.03),P(.16,.72),P(-.16,.72)],-.056)
    face(accent,[P(-.12,.26),P(.015,.61),P(.12,.26),P(.07,.26),P(.01,.43),P(-.04,.26)],-.087)
    face(accent,[P(-.12,.21),P(.12,.21),P(.12,.16),P(-.12,.16)],-.09)
  }
  for(let j of [-1,1]){
    let shoulder=add(neck,[j*.222,-.074,-.018]),elbow=add(shoulder,[j*(.286+air*.068+manual*.067),-.154+air*.112+j*lean*.135+manual*(.14-j*.11)-j*sway*.23,.067])
    let hand=add(elbow,[j*(.230+air*.06+.063*manual),-.135+j*.12+air*.09+manual*(.16-.115*j)-j*.09*sway,.134+j*.072])
    if(q){
      hand=along(hand,[neck[0]+.28,.102,j*.37],q.reach)
      if(reel){
        shoulder=along(shoulder,add(neck,[-.072,0,j*.17]),reel.weight)
        hand=along(hand,[-.045,.064,j*.073],reel.guard)
      }
      elbow=along(shoulder,hand,.48);elbow[2]+=j*.14*q.reach
    }
    if(j===-1&&(grab||r.move==='Method')){
      hand=[-.48,.115,.14];elbow=along(shoulder,hand,.49);elbow[0]-=.12
    }
    band(shoulder,elbow,-.18,1.14,.151,.128,coat)
    band(elbow,hand,-.11,.78,.134,.106,j===1?hi:coat)
    if(!small){
      band(shoulder,elbow,.13,.18,.155,.153,hi)
      band(shoulder,elbow,.69,.79,.136,.135,lo)
    }
    if(!small){band(elbow,hand,.31,.46,.13,.129,ink);band(elbow,hand,.46,.52,.13,.13,accent)}
    band(elbow,hand,.76,1.08,.106,.095,ink)
    orb(hand,.109,black,.94)
  }
  const hood=add(neck,[-.026,-.052,-.105])
  tube(add(hood,[0,-.127,0]),add(hood,[0,.09,0]),.15,.242,lo,.85)
  tube(add(hood,[0,.075,0]),add(hood,[0,.12,0]),.244,.22,coat,.82)
  orb(head,.216,ink,1.04)
  if(!small&&skate){
    tube(add(head,[0,-.015,0]),add(head,[0,.073,0]),.222,.209,navy)
    tube(add(head,[0,.053,0]),add(head,[0,.083,0]),.215,.206,hi)
    tube(add(head,[0,.021,.159]),add(head,[0,.046,.172]),.186,.177,black,.95)
    tube(add(head,[0,-.088,0]),add(head,[0,-.05,0]),.208,.22,'#293852')
  }else if(!small){
    tube(add(head,[0,-.035,0]),add(head,[0,.034,0]),.222,.222,'#44536b',1.04,10)
    tube(add(head,[0,.03,0]),add(head,[0,.044,0]),.225,.222,black,1.04,10)
    tube(add(head,[0,.095,0]),add(head,[0,.115,0]),.191,.184,'#394d68')
    tube(add(head,[0,-.002,0]),add(head,[0,.008,0]),.225,.225,accent)
    let G=(u,v,t)=>add(head,[.86*u+.51*t,v,-.51*u+.86*t])
    for(let j of [-1,1]){
      face(black,[G(0,.068,.25),G(j*.179,.06,.15),G(j*.17,-.083,.143),G(0,-.086,.251)],-.02)
      face('#ff7319',[G(0,.045,.256),G(j*.168,.043,.16),G(j*.145,-.063,.166),G(0,-.052,.256)],-.045)
      face('#ffdb46',[G(0,.011,.259),G(j*.163,.011,.168),G(j*.145,-.059,.17),G(0,-.048,.26)],-.055)
    }
  }
  draw()
  function draw(){
  faces.sort((a,b)=>b[0]-a[0])
  ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);ctx.lineWidth=.65/scale;ctx.lineJoin='round'
  for(let [,color,p,width] of faces){
    if(width){
      ctx.beginPath();ctx.moveTo(...p[0]);ctx.lineTo(...p[1])
      ctx.lineCap='round';ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();ctx.lineWidth=.65/scale;continue
    }
    ctx.beginPath();ctx.moveTo(...p[0])
    for(let i=1;i<p.length;i++)ctx.lineTo(p[i][0],p[i][1])
    ctx.closePath();ctx.fillStyle=ctx.strokeStyle=color;ctx.fill();if(!small)ctx.stroke()
  }
  ctx.restore()
  }
}
