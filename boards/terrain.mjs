import {groundY} from './lines.mjs'
import {bank,centre,height,rand,clip,mix} from './tour.mjs'
import {SNOW,PAVING,GRIT,OAK,PINE,NEEDLES,SIGN,STATIC,EMIT,CHROME,GLASS,CUT,hex,tint} from './mesh.mjs'
const {PI,sin,cos,abs,floor,ceil,hypot,max,min}=Math
const ink=0x202f43,white=0xf7fbff,metal=0x98a6b5,sides=[-1,1],orange=0xfe5718
export function label(m,x,y,z,w,h,id){
  let l=x-w/2,r=x+w/2
  m.quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z],0x858585,SIGN|EMIT,1,.121,[0,0,-1],0,id/8+.002)
}
export function approach(s,x=s.x,z=s.z){
  for(let o of s.obs)if(o.type==='ramp'){
    const dx=x-o.x,dz=z-o.z
    let d=s.c.town?-abs(dx*o.sin+dz*o.cos):dz,side=s.c.town?dx*o.cos-dz*o.sin:dx
    if(d<=0&&abs(side)<=o.r&&d>-(o.length||18)/2)return 1.27*(1+d*2/(o.length||18))**1.55
  }
  return 0
}
function ramp(m,o,street){
  let d=street?o.length/2:9,w=o.r
  const Y=z=>(street?0:height(o.z+z)-height(o.z))+1.27*(1-abs(z)/d)**1.55+.018
  const mat=street?PAVING:SNOW,paint=street?0xc1b6aa:0xe1edff
  for(const dir of street?sides:[-1]){
    for(let k=0;k<6;k++){
      let a=d*dir*k/6,b=d*dir*(k+1)/6,y=Y(a),v=Y(b),slope=(y-v)/(b-a)
      const h=street?1:d/6
      m.quad([-w,y,a],[w,y,a],[w,v,b],[-w,v,b],paint,mat,w*.42,h/4,[0,.96,slope],0,-k*h/4)
      for(let j of sides){
        let x=j*w,r=x-j*.14
        m.quad([x,-.27,a],[x,-.27,b],[x,v,b],[x,y,a],street?0x525d70:0x75a5d1,street?GRIT:SNOW,.43,.51,[j,0,0])
        m.quad([x,y+.009,a],[r,y+.009,a],[r,v+.009,b],[x,v+.009,b],k%2?white:street?orange:0x1c92d5,EMIT)
      }
    }
    for(let j of sides){
      let x=j*w*.78,z=dir*d*.76
      m.quad([x,Y(z)+.018,z],[x-j*.36,Y(z)+.018,z],[x-j*1.06,Y(z*.65)+.02,z*.65],[x-j*.7,Y(z*.65)+.02,z*.65],street?ink:0x2391ea)
    }
  }
  if(!street)m.box(0,.62,0,w*2,1.28,.043,0x84c1ed)
  m.box(0,1.29,0,w*2,.052,.135,street?0xee5316:0x36caf4,EMIT)
  if(street)m.box(0,1.255,0,w*2,.074,.25,metal,CHROME)
}
function rail(m,o,street){
  if(o.ledge){
    m.box(0,.306,0,1.2,.612,o.length,0x81796c,GRIT,1.5)
    m.box(0,.624,0,1.25,.104,o.length,0xc1bbb0,PAVING,1.8)
    m.box(0,.67,0,.12,.048,o.length,metal,CHROME)
    for(const j of sides)m.box(j*.62,.61,0,.047,.118,o.length,orange)
    return
  }
  const start=street?-o.length/2:0,end=street?o.length/2:17,steps=ceil((end-start)/3.75)
  for(let i=0;i<=steps;i++){
    const z=mix(start,end,i/steps),h=street?0:height(z+o.z)-height(o.z)
    m.box(0,h+.319,z,.108,.64,.129,ink)
    m.box(0,h+.037,z,.36,.074,.33,metal)
    if(i<steps){
      let next=mix(start,end,(i+1)/steps),y=street?0:height(next+o.z)-height(o.z)
      m.rod([0,h+.614,z],[0,y+.614,next],.085,0xff721f,0,9)
      m.rod([0,h+.683,z],[0,y+.683,next],.032,metal,CHROME)
    }
  }
}
function star(m,t){
  m.push(0,2.15+sin(t*3)*.22,0,t*2.3)
  for(let j=0;j<10;j++){
    const a=j*PI/5,b=a+PI/5,r=j%2?.62:1.24,l=j%2?1.24:.62
    for(let dir of sides){
      const i=m.n
      m.vertex(0,0,.32*dir,0,.45,dir,0,0,0xffdf4a,EMIT)
      m.vertex(r*sin(a),r*cos(a),0,0,1,0,0,0,j%2?0xf59a11:0xfffb95,EMIT)
      m.vertex(l*sin(b),l*cos(b),0,0,1,0,0,0,j%2?0xf58e04:0xfffdda,EMIT)
      m.tri(i,i+1,i+2)
    }
  }
  m.pop()
}
function rock(m,x,y,z,r){
  m.push(x,y,z,r*3,.06,sin(x)*.25)
  m.loft([[-.24,.94*r,.78*r],[.37*r,r,.79*r],[.82*r,.66*r,.48*r,.13],[.94*r,.25*r,.28*r],[.96*r,0]],0x4e5667,GRIT,7)
  m.loft([[.69*r,.83*r,.62*r],[.866*r,.682*r,.53*r],[.98*r,.26*r,.27*r],[1.017*r,0]],0xcedff4,SNOW,7)
  m.pop()
}
function pad(m,o,street){
  const w=o.r,d=street?2.8:3.75
  function band(a,b,z,shift,k,col){
    const y=u=>.035+(street?0:height(o.z+u)-height(o.z))
    const point=(x,z)=>[x,y(z),z]
    m.quad(point(a,z),point(b,z+shift),point(b,z+shift+k),point(a,z+k),col,EMIT|STATIC)
  }
  for(let j of sides){
    band(j*w,j*(w+.11),-d,0,2*d,ink)
    for(let i=0;i<4;i++)band(j*w*.92,0,-d+.03+1.53*i,1,.8,0xd1ff21)
  }
}
function flags(m,o){
  const w=o.r,col=o.i%2?0xff3c19:0x1476df
  for(let j of sides){
    m.rod([j*w,0,0],[j*w,3,0],.069,col)
    m.box(j*(w+.71),2.34,0,1.39,1.09,.04,col)
    m.box(j*(w+.71),2.02,-.03,1.39,.125,.028,white)
  }
  m.box(0,.028,0,w*2,.028,.32,col,STATIC)
}
export function features(m,s,visible,t){
  const street=!!s.c.town
  m.venue(s.id)
  for(let o of s.obs){
    if(o.cleared||!visible(o.x,o.z,Math.max(o.r+3,o.length||20)))continue
    m.push(o.x,street?groundY(s.c,o.x,o.z):height(o.z),o.z,o.a||0)
    switch(o.type){
      case 'ramp':if(street)m.fixed(o.id,()=>ramp(m,o,true));else ramp(m,o,false);break
      case 'star':star(m,t);break
      case 'pad':pad(m,o,street);break
      case 'rail':if(street)m.fixed(o.id,()=>rail(m,o,true));else rail(m,o,false);break
      case 'rock':rock(m,0,0,0,o.r);break
      case 'fir':fir(m,0,-.08,0,6.7,o.z);break
      case 'gate':flags(m,o);break
      case 'finish':
        for(let j of sides)m.box(j*o.r,3,0,.49,6,.49,ink)
        m.box(0,5.45,0,o.r*2,1.72,.32,ink)
        label(m,0,4.68,-.17,11,1.59,4)
        for(let k=-16;k<16;k++)m.box((k+.5)*o.r/16,.041,0,o.r/16,.04,.74,k%2?white:ink,STATIC)
        break
    }
    m.pop()
  }
}
function fir(m,x,y,z,h,key){
  const w=h*(.265+.052*sin(key)),col=key%3?0x929499:0x74828b
  m.push(x,y,z,sin(key)*.28)
  const id=key%5>=2?PINE:NEEDLES
  m.quad([-w,0,0],[w,0,0],[w,h,0],[-w,h,0],col,id|CUT,1,1,[0,.76,-.47])
  m.quad([0,0,-w],[0,0,w],[0,h,w],[0,h,-w],tint(col,.84),id|CUT,1,1,[-.7,.45,0])
  m.pop()
}
function chalet(m,x,y,z,angle){
  m.push(x,y,z,angle)
  m.box(0,1.63,0,8.4,4.5,6.4,0x925936,OAK,2.2)
  for(let j of sides){
    for(let i=0;i<3;i++){
      const a=j*(1+1.18*i)
      m.box(a,2.24,-3.23,1.08,1.57,.08,0x412e22)
      m.box(a,2.24,-3.29,.93,1.4,.06,0xffd37f,EMIT)
      m.box(a,2.25,-3.35,.083,1.42,.1,0x73472f)
      m.box(a,2.46,-3.35,.95,.078,.1,0x73472f)
      m.box(a,1.49,-3.39,1.12,.095,.21,white)
    }
    m.box(j*3.98,1.82,-3.24,.21,4.1,.24,0x492e25)
    m.box(j*2,1.17,-3.59,4,.125,.82,0x623c2a)
    m.push(j*2.31,4.68,0,0,0,-j*.47)
    m.box(0,0,0,5.3,.29,7.85,ink);m.box(0,.27,0,5.37,.39,7.93,white,SNOW,3)
    m.pop()
  }
  m.box(0,4.01,0,7.8,2.52,6.27,0x74482c,OAK)
  m.box(0,3.64,-3.26,8.1,.16,.24,0x422f25)
  m.box(0,1.34,-3.4,1,2.74,.14,0x4c3328,OAK)
  m.box(0,2.13,-3.49,.66,.69,.08,0xfbb74d,EMIT)
  m.box(0,4.22,-3.18,1.33,.76,.13,0x301d13)
  m.box(0,4.22,-3.26,1.2,.65,.04,0xf8c471,EMIT)
  m.box(1.75,5.56,1,.71,2.61,.76,0x5d4f48,GRIT)
  m.pop()
}
function lift(m,z0,t,visible){
  function X(z){return -17+sin(z*.015)*7}
  for(let i=floor((z0-15)/36);i*36<z0+145;i++){
    const z=i*36,x=X(z),next=X(z+36)
    m.rod([x,0,z],[x,13,z],.28,metal,CHROME,7,.194)
    m.box(x,12.82,z,4.45,.32,.38,ink)
    for(let j of sides){
      const p=j*1.91
      m.rod([x+p,13,z],[next+p,13,z+36],.042,ink,0,4)
      const u=(.5+j*t*.095%1+1)%1,px=mix(x,next,u)+p,pz=z+36*u
      if(!visible(px,pz,4))continue
      m.push(px,11,pz,Math.atan2(next-x,36),0,sin(i+t)*.04)
      m.box(0,1.39,0,.12,1.24,.12,ink)
      m.box(0,.014,0,1.93,1.63,2.49,0xde3920)
      m.box(0,.21,0,1.975,.91,2.51,0x27445b,GLASS)
      m.box(0,.86,0,2,.13,2.6,white)
      for(let j of sides){
        m.box(.88*j,.21,-1.28,.095,.96,.085,ink)
        m.box(0,.21,1.28*j,.063,.96,.085,ink)
        m.box(.986*j,.07,0,.063,1.53,.077,ink)
      }
      m.box(0,-.829,0,1.74,.12,2.13,ink)
      m.pop()
    }
  }
}
function guide(m,s){
  let a={x:0,z:0}
  for(let b of s.obs){
    if(b.type!=='gate')continue
    if(a.z>s.z+80)break
    if(b.z>s.z){
      for(let z=a.z;z<b.z;z+=3.6){
        if(z<s.z-4)continue
        let x=mix(a.x,b.x,(z-a.z)/(b.z-a.z)),d=(b.x-a.x)*1.8/(b.z-a.z)
        let y=height(z)+.034,h=height(z+1.8)+.034
        m.quad([x-.092,y,z],[x+.092,y,z],[x+d+.092,h,z+1.8],[x+d-.092,h,z+1.8],b.i%2?0xf84121:0x1473ea,STATIC|EMIT)
      }
    }
    a=b
  }
}
export function alpine(m,s,visible,t,fast){
  const {c}=s,edge=hex(c.edge),base=floor(s.z/4)*4-12,far=s.z+166
  const snow=s.id===8?0x819dc4:s.id===5?0xc6b6dd:s.id===4?0xb7cfde:s.id===1||s.id===6?0xeadede:0xd2e1ed

  for(let z=base;z<far;z+=4){
    const u=centre(c,z),v=centre(c,z+4)
    const left=[-34,-9,-3,0,0,3,9,34].map((x,i)=>x+(i<4?-c.w:c.w))
    function pt(x,z){return [x,height(z)+bank(c,x,z),z]}
    for(let i=1;i<left.length;i++){
      const l=left[i-1],r=left[i],inside=i===4,col=inside?snow:tint(snow,i>4?.91:.98)
      let dx=inside?0:i<4?.34:-.34
      m.quad(pt(u+l,z),pt(u+r,z),pt(v+r,z+4),pt(v+l,z+4),col,SNOW|STATIC,(r-l)/5,4/5,[dx,.96,.022],l/5,-(z+4)/5)
    }
    for(let j of sides){
      const x=u+c.w*j,b=v+c.w*j,y=height(z),h=height(z+4),k=floor(z/4)
      if(visible(x,z,8)){
        m.box(x,y+.64,z,.083,1.34,.093,ink)
        m.box(x,y+1.38,z,.126,.18,.125,orange,EMIT)
        m.quad([x,y+.32,z],[b,h+.32,z+4],[b,h+1,z+4],[x,y+1,z],k%3?edge:ink,0,1,1,[-j,.32,0])
        m.quad([x,y+1,z],[b,h+1,z+4],[b,h+1.068,z+4],[x,y+1.068,z],white)
        if((k+j*3)%8===2){
          m.rod([x,y,z],[x,y+4.19,z],.047,ink)
          m.box(x+j*.47,y+2.78,z,.86,2.79,.04,edge)
          m.box(x+j*.47,y+3.69,z-.026,.873,.17,.029,white)
          m.box(x+j*.47,y+3.4,z-.026,.873,.075,.029,white)
        }
      }
      let rng=rand(c.seed*38549+k*7919+j*2183)
      for(let n=0;n<(fast?3:5);n++){
        const px=x+j*(1.8+rng()*4+n*3.47),pz=z+rng()*5,ph=height(pz)+bank(c,px,pz)
        const size=(n?7:4)+rng()*(n?12:6)
        if(!visible(px,pz,6)||n>=2&&pz>s.z+85||n>2&&pz<s.z+16)continue
        if(n===0&&(k+j*2)%4===1)rock(m,px,ph-.39,pz,size*.27)
        else if(n===0&&(k+j*5)%25===9)chalet(m,x+j*6,ph,pz,.46*j)
        else fir(m,px,ph-.6,pz,size,k+n*71)
      }
    }
  }
  if(s.session?.kind==='cup')for(let i=0;i<4;i++){
    const z=32+i*(c.len-48)/4
    if(z>s.z+4&&z<far)summitArch(m,s,z,i+1)
  }
  if(c.kind==='gate')guide(m,s)
  if(s.id!==4&&s.id!==8)lift(m,s.z,t,visible)
  // Pressed tracks have a shaded lip and a sun-facing lip.
  for(let i=1;i<s.track.length;i++){
    const [x,z,up]=s.track[i-1],[u,v,air]=s.track[i]
    if(up||air||z<s.z-7)continue
    for(let j of sides){
      const a=height(z)+.018,b=height(v)+.018
      m.quad([x,a,z],[x+j*.13,a,z],[u+j*.13,b,v],[u,b,v],j<0?tint(snow,.86):tint(snow,1.036),SNOW|STATIC,.055,.147)
    }
  }
}

// Summit Cup split arches sit beyond the rideable boundaries. The mountain
// spline, bots and gate locations remain the same as the ranked events.
function summitArch(m,s,z,split){
  const w=s.c.w+1,paint=[0x096bc5,0xd33e24,0x15529a][s.session.round]
  m.push(centre(s.c,z),height(z),z,Math.atan((centre(s.c,z+4)-centre(s.c,z-4))/8))
  for(const j of sides){
    m.box(j*w,5.2,0,.6,10.4,.52,paint)
    m.box(j*w,1.38,0,1,2.76,1,ink)
    for(let i=0;i<4;i++)m.box(j*w,3.25+i*.53,0,.68,.22,.58,white)
    for(let i=0;i<split;i++)m.box(j*(w-1.09-i*.58),10.09,-.29,.3,1.02,.08,white,EMIT)
    m.rod([w*j,8,0],[(w-2)*j,9.5,0],.125,metal,CHROME)
  }
  m.box(0,10.09,0,2*w+1,1.52,.48,paint)
  m.box(0,9.24,0,2*w+1,.19,.62,ink)
  label(m,0,9.42,-.29,10.5,1.32,3)
  m.pop()
}

// The ray from the rear truck to the chase camera may pass through a
// ramp or a solid coping block even when the road itself is clear.
export function chaseLift(s,sn,cs,distance,ground,alt){
  let lift=0
  const nearby=s.port?s.obs.filter(o=>(o.type==='ramp'||o.ledge)&&
    abs(o.x-s.x)<o.length/2+10&&abs(o.z-s.z)<o.length/2+10):[]
  for(const f of [1,.94,.84,.74,.64,.54,.44,.34,.24]){
    const x=s.x-sn*distance*f,z=s.z-cs*distance*f
    let extra=0
    for(const o of nearby){
      const a=(x-o.x)*o.cos-(z-o.z)*o.sin,d=abs((x-o.x)*o.sin+(z-o.z)*o.cos)
      if(d>=o.length*.5||abs(a)>(o.ledge?.67:o.r))continue
      extra=max(extra,o.ledge?.694:1.32*(1-d*2/o.length)**1.55)
    }
    const behind=groundY(s.c,x,z)
    lift=max(lift,min(4.8,(behind-ground+.12)/f-1.29-alt*.84/f))
    if(extra)lift=max(lift,min(3.4,(behind+extra-ground-.29-alt*.86)/f-1.34))
  }
  return lift
}
