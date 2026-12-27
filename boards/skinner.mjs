// Local-space skeletal animation for skateboarding. The rest rig, UVs and four
// joint influences per vertex come from tools/boards/pack-rider.py.
import {clip,mix} from './tour.mjs'
import {CLOTH,CHROME} from './mesh.mjs'
const {sin,cos,abs,max,sqrt,hypot,PI}=Math
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const unit=a=>mul(a,1/(hypot(...a)||1))
const vec=(r,p)=>[dot(r[0],p),dot(r[1],p),dot(r[2],p)]
const mat=(a,b)=>a.map(row=>[0,1,2].map(j=>row[0]*b[0][j]+row[1]*b[1][j]+row[2]*b[2][j]))
const yaw=a=>[[cos(a),0,sin(a)],[0,1,0],[-sin(a),0,cos(a)]]
const pitch=a=>[[1,0,0],[0,cos(a),-sin(a)],[0,sin(a),cos(a)]]
const roll=a=>[[cos(a),-sin(a),0],[sin(a),cos(a),0],[0,0,1]]
function align(from,to){
  const a=unit(from),b=unit(to),[x,y,z]=cross(a,b),k=1/max(.00001,1+dot(a,b))
  return [[1-k*(y*y+z*z),x*y*k-z,x*z*k+y],[x*y*k+z,1-k*(x*x+z*z),y*z*k-x],[x*z*k-y,y*z*k+x,1-k*(x*x+y*y)]]
}
// Solve the knee or elbow position from both segment lengths and a bend pole.
function joint(a,b,pole,r,s){
  const axis=unit(sub(b,a)),d=max(.001,hypot(...sub(b,a)))
  const u=(r*r-s*s+d*d)/(2*d)
  const side=unit(sub(pole,mul(axis,dot(axis,pole))))
  return add(add(a,mul(axis,u)),mul(side,sqrt(max(.0008,r*r-u*u))))
}
export function decodeSkin(buffer,id){
  const head=new Uint32Array(buffer,0,4),[,n,count,bones]=head
  if(head[0]!==0x31304b53||bones!==24||n>24000||count%3||buffer.byteLength!==304+22*n+count*2)throw Error('Invalid rider')
  const rest=Array.from({length:24},(_,j)=>Array.from(new Float32Array(buffer,16+12*j,3)))
  const data=new DataView(buffer,304),points=new Float32Array(n*8),weights=new Uint8Array(n*8),dye=new Uint8Array(n)
  for(let i=0;i<n;i++){
    const o=i*22,j=i*8
    for(let k=0;k<3;k++){
      points[j+k]=data.getInt16(o+2*k,true)/16000
      points[j+3+k]=data.getInt8(o+6+k)/127
    }
    dye[i]=data.getUint8(o+9)
    points[j+6]=data.getUint16(o+10,true)/65535;points[j+7]=data.getUint16(o+12,true)/65535
    for(let k=0;k<8;k++)weights[j+k]=data.getUint8(o+14+k)
  }
  return {id,n,rest,points,weights,dye,indices:new Uint16Array(buffer,304+n*22,count),transforms:new Float32Array(24*12)}
}
export async function loadRider(id,upload){
  const name=id===14?'man':'hoodie',url=ext=>new URL('./crew/'+name+'.'+ext,import.meta.url)
  const [buffer,img]=await Promise.all([
    fetch(url('bin')).then(r=>r.arrayBuffer()),
    new Promise((resolve,reject)=>{
      const img=new Image()
      img.onload=()=>resolve(img);img.onerror=reject;img.src=url('webp').href
    })
  ])
  const rig=decodeSkin(buffer,id)
  upload(id,g=>g.drawImage(img,0,0,512,512))
  return rig
}

function deform(m,rig,tone){
  const {points:p,weights:w,dye,n,transforms:b,indices,id}=rig
  const base=m.n
  for(let i=0,j=0;i<n;i++,j+=8){
    const x=p[j],y=p[j+1],z=p[j+2],nx=p[j+3],ny=p[j+4],nz=p[j+5]
    let X=0,Y=0,Z=0,A=0,B=0,C=0
    for(let k=j;k<j+4&&w[k+4];k++){
      const o=12*w[k],a=w[k+4]/255
      X+=(x*b[o]+y*b[o+1]+z*b[o+2]+b[o+3])*a
      Y+=(x*b[o+4]+y*b[o+5]+z*b[o+6]+b[o+7])*a
      Z+=(x*b[o+8]+y*b[o+9]+z*b[o+10]+b[o+11])*a
      A+=(nx*b[o]+ny*b[o+1]+nz*b[o+2])*a
      B+=(nx*b[o+4]+ny*b[o+5]+nz*b[o+6])*a
      C+=(nx*b[o+8]+ny*b[o+9]+nz*b[o+10])*a
    }
    m.vertex(X,Y,Z,A,B,C,p[j+6],p[j+7],dye[i]?tone:0x989594,id)
  }
  for(let i=0;i<indices.length;i++)m.i[m.count++]=base+indices[i]
}

// Narrow abrasions on the outside of the leading forearm and knee. Anchor
// both ends in joint space so they follow elbow flexion and the push up.
function scuff(m,a,b,side,radius,size){
  const axis=unit(sub(b,a)),out=unit(sub([0,0,-side],mul(axis,-side*axis[2])))
  const t=unit(cross(out,axis))
  for(let i=0;i<3;i++){
    const center=add(add(a,mul(sub(b,a),.11+i*.085)),mul(out,radius))
    const cut=mul(add(t,mul(axis,.38)),(.053-i*.009)*size)
    m.rod(sub(center,cut),add(center,cut),(.012-i*.002)*size,i===1?0xde2930:0x811123,0,5)
  }
}
export function skater(m,rig,s,main,trim,pose){
  const {rest:R,transforms:T,id}=rig,hood=id===15,t=s.t||0
  const {turn,lean,tuck,arc,release,stride,phase,grab,balance,pitch:tilt,falling=0,fall:q}=pose
  const reel=q?.reel,start=m.n,flat=reel?.weight||0,curl=reel?.curl||0
  const hip=[.035+stride*.081-.138*tilt-.06*balance*(s.balance||0),.106+R[0][1]-.113-.247*tuck-.056*stride+.011*sin(t*5),-.077-.161*tuck+.046*stride]
  const wound=s.dynamics?.blood&&s.dynamics.tracks.at(-1)
  const abrasion=wound?clip((8+wound.time-t)/2)*(.56+.5*wound.strength):0
  if(q){
    hip[0]=mix(hip[0],-.03,q.drop)
    hip[1]=mix(hip[1],.445,q.drop)-q.load*.238+abs(q.roll)*.061+q.bounce-.11*q.tuck
    hip[2]=mix(hip[2],-.11*q.roll,q.reach)
  }
  if(reel){
    // Roll about the long axis through the pelvis, including accessories.
    m.push(hip[0],hip[1],hip[2]+reel.shift,0,reel.theta)
    m.push(-hip[0],-hip[1],-hip[2])
  }
  const delta=(a,b)=>sub(R[b],R[a]),span=(a,b)=>hypot(...delta(a,b))
  const place=(i,rot,p)=>{
    const move=sub(p,vec(rot,R[i]))
    for(let k=0;k<3;k++)T.set([...rot[k],move[k]],i*12+k*4)
  }
  function limb(i,j,a,b){
    const r=align(delta(i,j),sub(b,a));place(i,r,a);return r
  }
  const twist=.51+.24*stride-.14*lean+.19*arc-.35*falling+(s.flow?.14+.11*s.flow.bend-.17*s.flow.skid:0)
  const leanFwd=.235+tuck*.54+.18*stride
  // Board-local +X points forward. Turn shoulders into the slide, tuck
  // chin and roll about the spine after the arms absorb the first impact.
  const spine=f=>{
    const bend=leanFwd*(.55+.45*f)
    if(q){
      const aim=mix(twist*f,PI/2-q.side*.12*(1-flat),q.reach)
      const flex=mix(bend,1.29,q.drop)+.29*q.load+q.tuck*.16+curl*(.21+.29*f)
      return mat(yaw(aim),mat(pitch(flex),yaw(q.roll*(.6+.4*f))))
    }
    return mat(roll(-tilt*.75-lean*.153-.057*stride-(s.rail?.22*(s.balance||0):0)),mat(yaw(twist*f),pitch(bend)))
  }
  const waist=spine(.33),chest=spine(1)
  place(0,waist,hip)
  for(let [i,f] of [[9,.53],[10,.79],[11,1]]){
    place(i,spine(f),add(hip,vec(spine((.38+f)*.65),delta(0,i))))
  }
  const body=i=>add(hip,vec(spine(.78),delta(0,i)))
  const neck=body(16),pan=mix(-turn-.115+(q?q.side*.52*q.drop:0),PI/2+(q?.side||0)*.3,flat)
  const nod=mix(.156+tuck*.129+(q?.72*q.drop+.14*q.tuck:0),1.37,flat)+curl*.99
  const look=mat(yaw(pan),pitch(nod))
  place(16,chest,neck)
  const head=add(neck,vec(chest,delta(16,17)))
  for(let i=17;i<20;i++)place(i,look,add(head,vec(look,delta(17,i))))
  for(let j of [1,-1]){
    const thigh=j===1?1:5,shin=thigh+1,foot=thigh+2
    const push=j<0?stride:0
    const footDir=yaw(j*.18+push*1.49+(j>0?.35*stride:.09*arc)+(q?1.14*q.drop:0))
    const footRot=mat(footDir,pitch(arc*.23+push*(phase-.46)*1.1+(q?.94*q.drop:0)))
    const recovery=clip((phase-.54)/.24)
    const plant=clip((phase-.11)/.22)*clip((.65-phase)/.12)
    const ankle=[j*(s.rail?.24:.232)+push*(.21+.53*cos(phase*PI))+j*.046*arc,
      (s.rail?.105:.108)+R[foot][1]+release*(j>0?1:.81)-.103*plant+.19*push*recovery+.042*stride*(1-plant),
      -.035+push*.333+(j>0?.061*arc:0)]
    const top=add(hip,vec(waist,delta(0,thigh)))
    if(q){
      const trail=j*q.side<0
      // One leg folds under as the trailing leg kicks up. The feet trail
      // behind the hips on the slide, then recover under the body in turn.
      const kick=max(0,-q.scissor*j*q.side)
      ankle[0]=mix(ankle[0],(trail?-.735:-.598)+kick*.23+.17*q.tuck,q.drop)
      ankle[1]=mix(ankle[1],.142+(trail?.057:.024)*abs(q.roll)+kick*.4,q.drop)
      ankle[2]=mix(ankle[2],-j*(trail?.115:.24)-q.roll*.105,q.drop)
      if(reel){
        ankle[0]=mix(ankle[0],-.786+.48*curl+.082*j*reel.kick,flat)
        ankle[1]=mix(ankle[1],.155-.25*curl+.138*j*reel.kick,flat)
        ankle[2]=mix(ankle[2],-j*(.102+.05*curl),flat)
      }
      const reach=sub(ankle,top),len=hypot(...reach)
      const maxReach=span(thigh,shin)+span(shin,foot)-.002
      if(len>maxReach)ankle.splice(0,3,...add(top,mul(reach,maxReach/len)))
    }
    const kneePole=[j*.36+twist*.52,.01,1]
    if(q){
      kneePole[0]=mix(kneePole[0],.22,q.reach)
      kneePole[1]+=q.load*.08-q.drop*.13
      kneePole[2]=mix(1,-j*.75,q.reach)
      if(reel){
        kneePole[1]=mix(kneePole[1],-1,reel.guard)
        kneePole[2]=mix(kneePole[2],-j*.17,reel.guard)
      }
    }
    const knee=joint(top,ankle,kneePole,span(thigh,shin),span(shin,foot))
    limb(thigh,shin,top,knee);limb(shin,foot,knee,ankle)
    if(abrasion&&j===wound.side)scuff(m,knee,ankle,j,.066,abrasion)
    place(foot,footRot,ankle);place(foot+1,footRot,add(ankle,vec(footRot,delta(foot,foot+1))))
    const clav=j>0?12:20,arm=clav+1,fore=arm+1,hand=arm+2
    place(clav,chest,body(clav))
    const shoulder=body(arm),spread=balance?.142+abs(s.balance||0)*.104:s.air?.104:falling*.22
    const offset=vec(yaw(twist),[j*(.273+spread),-.37+spread*1.42-lean*j*.13+.13*j*(s.balance||0),.074+j*.156-j*stride*.22+.038*sin(t*4+j)])
    let wrist=add(shoulder,offset)
    if(q){
      // Stagger the palm contacts. Keep them forward until both elbows
      // have bent, then pull the lower hand under the chest to press up.
      const plant=[shoulder[0]+.205+.093*q.side*j-.11*q.load,.079+.04*(1-q.drop),
        shoulder[2]-j*(.134+.133*q.load)]
      wrist=add(wrist,mul(sub(plant,wrist),q.reach))
      if(reel){
        const lap=[hip[0]-.05+j*.022,hip[1]-.205-.043*curl,-j*.046]
        wrist=add(wrist,mul(sub(lap,wrist),reel.guard))
      }
    }
    if(falling)wrist=add(shoulder,[j*.29,-.32,.29*falling])
    if(j<0&&s.flow)wrist=add(wrist,mul(sub([-.168,.234+release,.086],wrist),s.flow.grab))
    else if(grab&&j<0)wrist=[-.168,.234+release,.086]
    const reach=sub(wrist,shoulder)
    wrist=add(shoulder,mul(unit(reach),Math.min(hypot(...reach),(span(arm,fore)+span(fore,hand))*.995)))
    const pole=q?[mix(j*.64,-.49,q.reach),.04*q.load,mix(-.8,-j*.72,q.reach)]:[j*.64,0,-.8]
    if(reel){pole[0]+=reel.guard*.46;pole[1]-=reel.guard*.51}
    const elbow=joint(shoulder,wrist,pole,span(arm,fore),span(fore,hand))
    if(abrasion&&j===wound.side)scuff(m,elbow,wrist,j,hood?.062:.047,abrasion)
    limb(arm,fore,shoulder,elbow)
    const rot=limb(fore,hand,elbow,wrist)
    place(hand,rot,wrist)
    if(j<0&&!hood){
      const center=add(wrist,mul(unit(sub(elbow,wrist)),.04))
      m.rod(center,add(center,mul(unit(sub(elbow,wrist)),.031)),.045,0x161922,CHROME,10)
    }
  }
  // The albedo supplies fabric folds and worn seams. Only the garment mask
  // receives the selected team colour.
  const tone=((48+(main>>16)*.81)<<16)|((40+((main>>8)&255)*.8)<<8)|(36+(main&255)*.82)
  deform(m,rig,tone)
  if(!hood){
    m.push(...head,pan,nod)
    m.push(0,.192,.024,0,.055)
    m.loft([[-.027,.112,.126],[.001,.115,.132],[.064,.105,.121],[.096,.073,.087],[.108,.033,.051],[.114,0,0]],0x192433,CLOTH,22)
    m.oval(0,-.015,-.123,.111,.011,.102,0x152131,0,19,4)
    m.oval(0,.11,0,.013,.007,.013,trim)
    m.box(0,.012,.131,.068,.014,.008,trim)
    m.pop();m.pop()
  }
  if(reel){
    m.pop();m.pop()
    // Find the new support point as weight transfers from cheek to arm
    // to back. Only move this rider, never the loose board or street.
    let bottom=Infinity
    for(let i=start*10+1;i<m.n*10;i+=10)bottom=Math.min(bottom,m.v[i])
    const lift=(m.m[10]+.008-bottom)*flat
    for(let i=start*10+1;i<m.n*10;i+=10)m.v[i]+=lift
  }
}

// Pedestrian LOD uses the same bind skeleton and clothes as the locker.
// Feet alternate support and swing. Hands counterbalance the opposite leg.
export function pedestrian(m,rig,phase,tone,watch=0,walk=1){
  const R=rig.rest,T=rig.transforms
  const shift=[.022*cos(phase)*walk,.008-.024*cos(phase*2)*walk,0]
  const put=(i,p,r)=>{
    const t=sub(p,vec(r,R[i]))
    for(let k=0;k<3;k++)T.set([...r[k],t[k]],12*i+k*4)
  }
  const chain=(i,b,c)=>put(i,b,align(sub(R[i+1],R[i]),sub(c,b)))
  const chest=yaw(.11*sin(phase)),head=yaw(watch)
  for(const i of [0,9,10,11,12,16,17,18,19,20])put(i,add(R[i],shift),i>=17&&i<=19?head:chest)
  for(const j of [-1,1]){
    const thigh=j===1?1:5,arm=j===1?13:21,f=thigh+2
    const travel=sin(phase)*j*walk,lift=max(0,j*cos(phase))*walk
    const ankle=[j*.103,R[f][1]+.129*lift,R[f][2]+.301*travel]
    const pivot=add(R[thigh],shift)
    const length=i=>hypot(...sub(R[i+1],R[i]))
    const knee=joint(pivot,ankle,[0,0,1],length(thigh),length(thigh+1))
    chain(thigh,pivot,knee);chain(thigh+1,knee,ankle)
    const foot=pitch(.28*lift)
    put(f,ankle,foot);put(f+1,add(ankle,vec(foot,sub(R[f+1],R[f]))),foot)
    const shoulder=add(R[arm],shift)
    const wrist=add(shoulder,[j*.093,-.513+.062*travel**2,.048-.22*travel])
    const elbow=joint(shoulder,wrist,[.3*j,0,-1],length(arm),length(arm+1))
    chain(arm,shoulder,elbow);chain(arm+1,elbow,wrist)
    put(arm+2,wrist,align(sub(R[arm+2],R[arm+1]),sub(wrist,elbow)))
  }
  deform(m,rig,tone)
}
