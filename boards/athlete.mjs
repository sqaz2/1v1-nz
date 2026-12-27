// Two separate board constructions and one articulated human rig. Board local
// +X is the nose. Feet follow the deck except during released street tricks.
import {skater} from './skinner.mjs'
import {fallPose,reachForGround} from './spills.mjs'
import {clip,suits} from './tour.mjs'
import {hex,tint,CLOTH,CHROME,GLASS,BADGE,CUT} from './mesh.mjs'
const {sin,cos,PI,abs}=Math, sides=[-1,1]
const ink=0x151c28, rubber=0x232d39,white=0xf6f4e7,steel=0x9da9b9, skin=0xc77c51

function board(m,street,main,trim,t,fine,kit){
  const length=street?.444:.812,w=street?.11:.156,h=street?.018:.027,n=fine?26:12
  let prev
  for(let i=0;i<=n;i++){
    let a=-cos(i*PI/n),x=a*length,p=abs(a)
    let wide=w*(street?1:1+.07*p)*Math.sqrt(1-clip((p-(street?.8:.88))/(street?.2:.12))**2)
    let y=(street?.062:.105)*clip((p-(street?.6:.73))/(street?.4:.27))**1.55
    let row=[[x,y,-wide],[x,y,wide],[x,y+h,-wide],[x,y+h,wide]]
    if(prev){
      let paint=street?ink:p>.82?trim:p>.68?main:0x1e2935
      m.quad(prev[2],row[2],row[3],prev[3],paint,street?CLOTH:GLASS)
      if(street&&kit>=20){
        // Alternating bands and high-contrast colour breaks under
        // the board keep the sailing kits legible during quick flips.
        const field=kit===20?abs(a):kit===21?a+.35:kit===22?a*2:kit===23?a*4:a*3
        const band=Math.cos(field*PI)
        const color=band<-.49?trim:band>.46?main:kit===24?white:ink
        m.quad(prev[0],row[0],row[1],prev[1],color,0,1,1,[0,-1,0])
      }else if(street&&kit>=13){
        const u=(1-cos((i-1)*PI/n))*.5
        m.quad(prev[0],row[0],row[1],prev[1],0x999999,22,(a+1)*.5-u,.236,[0,-1,0],u,.007+(kit%2?3:2)*.25)
      }else m.quad(prev[0],row[0],row[1],prev[1],(i%6<2?trim:main),0,1,1,[0,-1,0])
      m.quad(prev[0],row[0],row[2],prev[2],street?0xe2af74:0x536674,0,1,1,[0,0,-1])
      m.quad(prev[1],row[1],row[3],prev[3],street?0xde9662:0x536674,0,1,1,[0,0,1])
    }
    prev=row
  }
  for(const side of sides){
    if(street){
      const x=side*.24
      m.box(x,-.012,0,.084,.028,.082,steel,CHROME)
      m.rod([x,-.049,-.107],[x,-.049,.107],.013,steel,CHROME)
      m.rod([x,-.05,0],[x,-.01,0],.021,steel,CHROME)
      for(const dir of sides){
        m.push(x,-.049,.091*dir,0,dir*PI/2)
        m.loft([[-.021,0],[-.02,.031],[-.016,.037],[.016,.037],[.021,.032],[.021,0]],white,0,fine?14:7)
        if(fine){
          m.oval(0,.022,0,.015,.006,.015,ink,CHROME,8,4)
          m.oval(.021*sin(t),.022,.021*cos(t),.005,.002,.005,main,0,6,3)
        }
        m.pop()
      }
    }else{
      m.box(side*.31,.046,0,.162,.037,.316,ink)
      m.push(side*.31,.054,-.133,0,-.23)
      m.box(0,.1,0,.14,.218,.025,trim,GLASS)
      m.box(0,.105,-.014,.086,.158,.014,ink)
      m.pop()
    }
  }
}
function shoe(m,street,trim,fine){
  m.loft([[0,0,0],[.002,.071,.161,.034],[.03,.075,.164,.034],[.039,.072,.16,.034]],street?white:rubber,0,12)
  m.loft([[.03,.072,.16,.034],[.068,.075,.157,.033],[.082,.074,.153,.03],[.098,.074,.12,-.006],[.144,.07,.081,-.025],[street?.166:.24,.079,.089,-.025]],ink,CLOTH)
  if(!fine)return
  for(let i=0;i<4;i++){
    let y=.098+i*.014,z=.121-i*.015
    m.rod([-.049,y,z],[.049,y+.005,z-.005],street?.004:.009,street?white:steel)
  }
  if(street){
    for(let j of sides)m.rod([j*.07,.057,.047],[j*.068,.11,-.059],.01,white)
    m.box(0,.071,-.119,.068,.036,.012,trim)
  }else{
    m.rod([-.079,.089,.13],[.079,.089,.13],.024,rubber)
    m.rod([-.087,.162,.047],[.087,.162,.047],.029,trim)
    for(let j of sides)m.box(j*.084,.13,.025,.019,.046,.076,steel,CHROME)
  }
}
function head(m,street,trim,fine){
  const detail=fine?20:10
  m.loft([[-.114,.049,.055,.047],[-.079,.086,.095,.019],[.022,.106,.117],[.087,.093,.104],[.129,.035,.047],[.132,0,0]],street?skin:ink,0,detail)
  if(street){
    m.oval(0,.039,-.047,.118,.129,.107,0x281713,CLOTH,detail)
    m.oval(0,-.004,.114,.021,.028,.03,skin)
    for(const j of sides){
      m.oval(j*.103,-.006,-.01,.017,.033,.021,skin)
      m.oval(j*.046,.018,.11,.013,.005,.004,0x291812)
      if(fine){
        m.rod([j*.02,.039,.117],[j*.076,.038,.089],.006,0x2b1511)
        for(let l=0;l<8;l++)m.oval(j*(.053+.052*cos(l*.9)),.017-l*.007,-.061-.041*sin(l*.9),.026,.043,.029,0x301b14,0,7,4)
      }
    }
    m.rod([-.025,-.057,.111],[.025,-.057,.111],.004,0x753d32)
    m.push(0,.041,0,0,.105)
    m.loft([[0,.122,.149],[.016,.123,.15],[.082,.116,.139],[.119,.086,.106],[.143,.04,.052],[.146,0,0]],0x192231,CLOTH,detail)
    m.oval(0,.004,.155,.126,.013,.095,ink,0,detail,4)
    m.oval(0,.146,0,.014,.008,.014,trim)
    m.box(0,.02,-.15,.089,.021,.009,trim)
    if(fine)for(const j of sides)m.rod([.118*j,.022,0],[.084*j,.113,0],.0025,steel)
    m.pop()
  }else{
    m.loft([[-.073,.112,.13,-.024],[-.041,.132,.152,-.015],[.061,.139,.162,-.011],[.109,.128,.145,-.013],[.152,.094,.117,-.019],[.176,.054,.065,-.012],[.183,0,0]],0xe4ecf0,GLASS,detail)
    m.loft([[-.014,.144,.164,-.016],[.034,.144,.17,-.016]],ink,0,detail)
    m.loft([[.002,.145,.17,-.016],[.014,.145,.17,-.016]],trim,0,detail)
    m.oval(0,.013,.126,.141,.072,.075,rubber,0,detail)
    m.oval(0,.014,.137,.136,.057,.077,0xff630e,GLASS,detail,9)
    for(const j of sides){
      m.oval(.109*j,-.052,-.03,.027,.064,.064,ink)
      if(fine)for(let k=0;k<3;k++)m.oval(.046*j,.157+k*.008,-.086+k*.048,.009,.012,.027,0x243446)
    }
    m.box(0,.019,-.184,.043,.059,.012,ink)
  }
}
function leg(m,hip,knee,ankle,street,n){
  const color=street?0x415576:0x202b3e,a=street?.091:.114
  let h=m.link(ankle,knee)
  m.loft([[-.02,.081],[.021,.083],[.044,a*1.06],[.064,a*1.1],[.079,a*.92],[.106,a*1.03],[h*.58,a],[h*.81,a*1.03],[h-.01,a*1.03],[h+.035,a*.89],[h+.062,a*.68]],color,CLOTH,n)
  m.pop()
  h=m.link(knee,hip)
  m.loft([[-.073,a*.49],[-.042,a*.91],[-.008,a*1.04],[.026,a*1.04],[.048,a*.94],[.072,a*1.01],[h*.61,a*1.13],[h-.055,a*1.01],[h+.02,a*.88],[h+.063,.043]],color,CLOTH,n)
  m.pop()
}
function arm(m,shoulder,elbow,wrist,street,main,trim,n,fine){
  let h=m.link(elbow,shoulder)
  if(street)m.rod([0,-.022,0],[0,.13,0],.054,skin,0,n,.06)
  m.loft([[street?.018:-.069,.064],[street?.028:-.024,.093],[.059,.096],[h*.54,.09],[h-.009,.106],[h+.045,.082],[h+.082,.045],[h+.089,0]],main,CLOTH,n)
  if(!street&&fine){
    m.loft([[h*.26,.096],[h*.289,.096]],ink,0,n)
    m.loft([[h*.705,.101],[h*.74,.101]],0xdcdcd5,0,n)
  }
  if(!street)m.loft([[h*.45,.094],[h*.53,.094]],trim,0,n)
  m.pop()
  h=m.link(wrist,elbow)
  if(street){
    m.loft([[-.012,.035],[.055,.041],[h*.74,.058],[h,.056],[h+.049,.015]],skin,0,n)
    m.loft([[.017,.047],[.049,.047]],ink,0,n)
    m.loft([[h*.62,.056],[h*.71,.06]],0x413a3a,0,n)
  }else{
    m.loft([[-.015,.059],[.05,.068],[.081,.088],[.104,.082],[h*.68,.092],[h,.088],[h+.058,.052]],main,CLOTH,n)
    m.loft([[-.015,.063],[.05,.073]],ink,0,n)
  }
  m.oval(0,-.058,0,street?.042:.064,.083,street?.034:.051,street?skin:rubber,0,n,5)
  m.oval(.041,-.039,.022,.019,.048,.019,street?skin:ink,0,7,4)
  if(fine&&street)for(let j=0;j<4;j++)m.oval(.018*j-.026,-.127,.006,.011,.042-j*.004,.014,skin,0,6,4)
  m.pop()
}

// Smoothly decelerate the detached deck, then catch it at the feet before
// straightening the knees. Carry no visual recovery state across a restart.
export function recovery(fall){
  const smooth=x=>{const v=clip(x);return v*v*(3-2*v)}
  const t=clip(1-fall/1.02)
  const body=smooth(t/.24)*(1-smooth((t-.48)/.49))
  const skate=(1-(1-clip(t/.62))**3)*(1-smooth((t-.57)/.33))
  const bounce=Math.sin(clip(t/.48)*Math.PI)**2
  return {body,skate,bounce,knees:smooth((t-.5)/.28)*(1-smooth((t-.81)/.19))}
}
export function looseDeck(m,b,suit,incline,bank){
  const [,main,,,trim]=suits[suit]
  m.push(b.x,b.y+.087,b.z,b.yaw,incline+b.pitch,bank+b.tilt)
  m.push(0,0,0,-PI/2)
  board(m,true,hex(main),hex(trim),b.wheel,true,suit)
  m.pop();m.pop()
}
export function athlete(m,s,suit,street,fine=true,pose=0){
  const [,primary,,dark,accent]=suits[suit]
  const main=hex(primary),trim=hex(accent),lo=hex(dark),n=fine?14:8
  const lean=s.lean||0,style=s.style||0,arc=abs(sin(style*.5)),cork=!street&&s.move==='Cork 360',rodeo=s.move==='Rodeo'
  const crash=s.dynamics?.spill,panic=reachForGround(s)
  const fall=crash?fallPose(crash):panic?{reach:.48*panic,drop:0,load:0,tuck:0,roll:0,scissor:0,bounce:0,side:s.turn.sign}:null
  const spill=street&&s.fall&&!crash?recovery(s.fall):null
  const falling=fall?m.rider?0:fall.drop:spill?spill.body:clip((s.fall||0)*3)*clip((1.05-(s.fall||0))*6)
  const grab=s.grabbing||(!street&&arc>.25),balance=!!(s.manual||s.rail)
  const f=s.flow
  const airTuck=f?f.tuck:s.air?clip(s.air*1.6)*.57+.08:0
  const gather=f?.36*f.grab+.28*f.pump+.16*abs(f.skid)+.14*f.guide/.68:(grab?.42:0)+(s.boosting?.35:0)
  const tuck=clip(airTuck+gather+abs(lean)*.27+pose*.67+falling*.7+(spill?.knees||0)*.79)
  // Keep the wheels along the travelling direction on the flat. Swing
  // the deck across the rail only when the player shifts to a boardslide.
  const turn=f?-PI/2+1.39*f.stance:street?(s.rail?(s.railStyle===1?-.18:-1.57):-1.247):s.rail?(s.railStyle?-1.28:-.28):-1.00
  const pitch=s.stall?(s.stallName==='Nose stall'?-.43:s.stallName==='Blunt stall'?.61:0):f?f.nose+.16*s.weight+(s.railStyle===2?.14*f.roll:0):s.manual?.16*(s.weight??1):s.railStyle===2?.14:s.railStyle===1&&!street?-.15:0
  const sway=balance?(s.sway||s.balance||0)*.19:0
  const foot=street?.232:.303,level=street?.106:.064
  // One push at drop-in, then a two-beat return stroke while accelerating.
  const phase=street?(s.push||0):0
  const stride=f?f.kick:sin(phase*PI)**2
  const hip=.817-tuck*.219+level+sin((s.t||0)*5)*.012-.063*stride
  const release=street?.21*arc**.76:0
  // Rotate about the rear truck in a manual. A loose deck escapes the rider
  // during a spill, then settles while the knees tuck for recovery.
  const pivot=street?.24*Math.abs(sin(pitch)):0
  const loose=spill&&spill.skate>0
  if(loose){
    m.push(.71*spill.skate,.087+spill.bounce*.174,1.21*spill.skate,-1.247+spill.skate*1.83,.39*spill.bounce)
    board(m,true,main,trim,s.wheel||0,fine,suit)
    m.pop()
  }
  const planted=street&&s.rail
  m.push(0,.75-falling*.35+pivot,0,(s.spin||0)*(1-panic)+(cork||rodeo?style:0),(s.flip||0)*(1-panic)+(rodeo?style:arc*.16),falling*1.47-(planted?0:lean*.14+sway))
  m.push(0,-.75,0,turn+(f||planted?0:lean*(street?.145:.29)),street?0:arc*.45,pitch)
  const shove=s.move==='Pop shove-it'||s.move==='360 shove-it'
  const varial=s.move==='Varial kickflip'||s.move==='Inward heel'
  m.push(0,street?.087:.008,0,street&&(shove||varial)?style*(s.move==='Pop shove-it'||varial?.5:1):0,street&&!shove?style:0)
  if(!loose&&!crash)board(m,street,main,trim,s.wheel??(s.z||0)*24,fine,suit)
  m.pop()
  if(street&&fine&&m.rider){
    skater(m,m.rider,s,main,trim,{turn,lean,tuck,arc,release,stride,phase,grab,balance,pitch,falling,fall})
    m.pop();m.pop()
    return
  }
  for(let j of sides){
    const push=j<0?stride:0
    const x=j*foot+push*(.16+sin(phase*PI*2)*.61)
    const y=level+release*(j>0?1:.78)+push*(phase<.64?-.101:.129)
    const z=-.03+push*.293
    m.push(x,y,z,j*.26+push*1.53,arc*(street?.23:0)-.23*push)
    shoe(m,street,trim,fine);m.pop()
    const knee=[j*(foot*.91+.052)+push*.152,.463+level+release*.53-tuck*.038-push*.04,.087+tuck*.186+push*.131]
    const top=[j*.092,hip-.041,-.032-tuck*.105]
    leg(m,top,knee,[x,y+(street?.126:.163),z-.027],street,n)
    if(fine&&!street){
      m.push(j*.301,hip-.193,.053,j*.32,-.43,j*.29)
      m.box(0,0,0,.047,.158,.153,rubber,CLOTH)
      m.box(.018*j,.055,0,.04,.038,.164,0x374859)
      m.pop()
    }
  }
  m.oval(0,hip,-.041-tuck*.109,.19,.123,.124,street?0x415576:ink,CLOTH,n)
  // Counter-rotate shoulders toward the line of travel. The pelvis stays over the bindings.
  m.push(0,hip,-.045-tuck*.11,.42-turn*.095,.16+tuck*.395,-pitch-lean*.15)
  const width=street?.236:.247
  m.loft([[-.073,width+.014,.208],[-.058,width+.018,.208],[-.018,width+.01,.181],[.016,width-.003,.169],[.039,width+.004,.168],[.077,width-.008,.15],[.206,width-.014,.147],[.328,width+.012,.16],[.422,width+.02,.143],[.477,width-.009,.116],[.509,.138,.105],[.528,.085,.081]],main,CLOTH,n+4)
  m.oval(0,-.078,0,width+.013,.011,.205,ink,0,n,4)
  m.loft([[-.079,width+.014,.209],[-.053,width+.018,.21]],street?white:ink,0,n+4)
  if(fine){
    // Screen-printed crest follows the curve of the jersey.
    const v0=m.n
    for(let k=0;k<=8;k++){
      const a=k*.174-.696,ax=sin(a),az=-cos(a)
      m.vertex((width-.008)*ax,.096,.171*az,ax,0,az,k/8,1,0x808080,BADGE|CUT)
      m.vertex((width+.026)*ax,.38,.177*az,ax,0,az,k/8,0,0x808080,BADGE|CUT)
      if(k){let i=v0+k*2;m.join(i-2,i,i+1,i-1)}
    }
  }
  if(!street){
    m.rod([0,-.057,.173],[0,.473,.164],.009,ink)
    m.oval(0,.438,-.127,.224,.115,.108,lo,CLOTH,n)
    m.oval(0,.474,-.119,.191,.093,.112,main,CLOTH,n)
    m.oval(0,.524,-.109,.151,.04,.099,ink)
    for(let j of sides){
      m.rod([.19*j,.197,.105],[.127*j,.068,.125],.009,ink)
      m.rod([.1*j,.494,.125],[.085*j,.314,.176],.004,white)
    }
  }
  m.rod([0,.464,0],[0,.65,.046],.079,street?skin:ink,0,n)
  m.push(0,.65,.058,-turn-.52,-.13-tuck*.16,lean*.12)
  head(m,street,trim,fine)
  m.pop()
  for(const j of sides){
    const open=balance?.177:s.air?.106:0
    const shoulder=[j*.217,.408,.008]
    const elbow=[j*(.345+open*.58),.164+open*.55-lean*j*.115,(j<0?-.096:.09)-j*stride*.16]
    let hand=[j*(.515+open),-.042+open*1.52-lean*j*.222+stride*.094,.137+j*.133-j*stride*.31]
    if(grab&&j<0){
      // Reach down towards the near edge on a compressed grab.
      elbow[0]=-.373;elbow[1]=.036;elbow[2]=.207
      hand=[-.281,-.32,.412]
    }
    arm(m,shoulder,elbow,hand,street,main,trim,n,fine)
  }
  m.pop();m.pop();m.pop()
}
