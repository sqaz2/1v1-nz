// Ferry Heights. Original terminal sign atlas, ribbed glass canopy, port,
// parking deck and ferry. One shared texture layer for both rasterizers.
import {PORT,STATIC,EMIT,GLASS,WINDOWS,WALL,PAVING,WEAR,OAK,SHUTTER} from './mesh.mjs'
import {stamps,heightsY,roofLift,roofStops,currentStamp,crossingGuide} from './heights.mjs'
import {has} from './breakwater.mjs'
const {PI,sin,cos,abs}=Math
const navy=0x102337,verdigris=0x156364,brass=0xd2954b,bone=0xf2e6c9,orange=0xf56733
const gold=0xffbf38,light=0xffefb1,green=0x39edbd
const sides=[-1,1]
export function portSigns(g){
  const rows=['FERRY  TERMINAL','01    DEPARTURES','02    ARRIVALS','WEST  PROMENADE','TICKET  HALL','DRY  DOCK','ROOF  PARKING','LAST  SAILING']
  for(const [i,title] of rows.entries()){
    g.save();g.translate(0,i*64)
    const ink=i===7?'#ffbb41':'#ffedc7'
    g.fillStyle=['#0a383c','#0e2838','#0c514e','#ba4826','#135251','#34404d','#af3523','#162237'][i]
    g.fillRect(0,0,512,64)
    g.fillStyle=ink
    g.fillRect(6,4,500,1.5);g.fillRect(6,58.5,500,1.5)
    g.font='900 41px sans-serif';g.textAlign='center'
    g.fillText(title,277,47,419)
    g.fillStyle='#ffc345'
    if(i===0||i===7){
      g.beginPath();g.moveTo(10,36);g.lineTo(36,29);g.lineTo(60,36);g.lineTo(53,48);g.lineTo(36,43);g.lineTo(19,48);g.fill()
      for(const x of [17,46])g.fillRect(x,18,6,12)
      g.fillRect(17,16,35,5);g.fillRect(30,11,9,6)
      g.fillRect(18,51,35,2)
    }else{
      g.lineWidth=6;g.strokeStyle='#ffc345'
      g.beginPath();g.moveTo(36,51);g.lineTo(36,15);g.moveTo(19,32);g.lineTo(36,15);g.lineTo(53,32);g.stroke()
    }
    g.restore()
  }
}
function sign(m,x,y,z,w,h,id){
  m.box(x,y,z,w+.22,h+.22,.16,brass)
  const f=z-.083,a=x-w/2,b=x+w/2,l=y-h/2,r=y+h/2
  m.quad([a,l,f],[b,l,f],[b,r,f],[a,r,f],0x858585,PORT|EMIT,.99,.121,[0,0,-1],.005,id/8+.002)
}
function arch(m,z,front){
  const point=(k,h)=>[12.9*sin(k*PI/20),8.8+h+5.7*cos(k*PI/20),z]
  for(let k=-10;k<10;k++){
    m.rod(point(k,0),point(k+1,0),front?.22:.125,front?brass:verdigris,0,6)
    m.rod(point(k,.87),point(k+1,.87),.125,navy,0,5)
    m.rod(point(k,k%2?.87:0),point(k+1,k%2?0:.87),.062,bone,0,4)
    if(k%2===0)m.rod(point(k,0),point(k,.87),.052,brass,0,4)
    if(front){
      const a=point(k,0),b=point(k+1,0)
      m.quad([a[0],8.65,z],[b[0],8.65,z],b,a,0x499292,GLASS,1,1,[0,0,-1])
      m.rod([a[0],8.65,z-.14],[a[0],a[1],z-.14],.055,brass,0,5)
    }
  }
  m.box(0,9.22,z,26,.25,.38,verdigris)
  if(front){
    m.box(0,9.055,z,26,.08,.34,light,EMIT)
    for(const j of sides){
      m.push(0,0,z,j<0?0:PI)
      sign(m,0,10.51,-.32,14.8,2,0)
      m.pop()
    }
  }
}
function terminal(m,s,visible,ex,ez,obscures){
  if(!visible(0,-94,39))return
  // The entry kicker reaches the doors at around 8 m. Keep the whole
  // centre span and clock clear of the highest boosted launch.
  const profile=k=>[12.9*sin(k*PI/20),9.78+5.7*cos(k*PI/20)]
  for(let k=-10;k<10;k++){
    const [x,y]=profile(k),[u,v]=profile(k+1)
    if(abs(k+.5)>2.5||k%2===0){
      m.quad([x,y,-124],[u,v,-124],[u,v,-64],[x,y,-64],k%3===0?0x76afba:0x3c737e,GLASS|STATIC,1,1,[0,-1,0])
    }
    m.rod([x,y,-124],[x,y,-64],.056,navy,0,4)
  }
  for(let i=0;i<=6;i++){
    const z=-124+10*i
    if(!visible(0,z,16))continue
    m.fixed('arch'+i,()=>arch(m,z,i===0||i===6))
    for(let j of sides){
      const x=12.24*j
      if(abs(ex-x)<1.3&&abs(ez-z)<1.8||obscures({x,z,hw:.39,hl:.43},s.x,s.z,ex,ez))continue
      m.box(x,4.38,z,.67,8.76,.85,verdigris)
      for(const [y,w,h] of [[.54,1.18,1.08],[1.24,1,.17],[7.8,1,.18],[8.33,1.4,.8]])m.box(x,y,z,w,h,w,y>1&&y<8?brass:navy)
      m.rod([x,6.3,z],[x*.74,8.82,z],.12,brass,0,5)
    }
    if((i===2||i===4)&&abs(z-ez)>1.4){
      for(const j of sides)m.rod([j*3.2,7.96,z],[j*3.2,8.85,z],.03,navy)
      sign(m,0,7.3,z,8.8,1.17,i===2?1:2)
    }
  }
  for(const j of sides){
    // Warm ticket windows, ribbed brass kiosks and overhead strip lighting.
    for(let i=0;i<6;i++){
      const x=j*12.76,z=-119+i*10
      if(!visible(x,z,9)||obscures({x,z,hw:.7,hl:4.8},s.x,s.z,ex,ez))continue
      m.push(x,0,z,j*PI*.5)
      m.box(0,4.36,0,9.85,8.72,.33,0x205758,WALL,3)
      m.box(0,1.83,-.27,8.35,2.84,.22,navy)
      m.box(0,1.82,-.39,7.85,2.38,.09,0xe0ad79,WINDOWS,1.8)
      for(let k=-3;k<=3;k++)m.box(k*1.18,1.86,-.46,.065,2.6,.053,brass)
      m.box(0,.51,-.64,8.23,1,.71,0x82583c,OAK,2)
      m.box(0,1.06,-.7,8.53,.12,.83,bone)
      m.box(0,3.42,-.64,8.82,.33,1.26,navy)
      m.box(0,3.41,-1.282,8.36,.083,.05,light,EMIT)
      sign(m,0,4.41,-.27,7.64,1.03,i%3===0?4:i%3===1?7:j===1?2:1)
      m.box(0,6.69,-.28,8.74,2.21,.13,0x8ca9b8,WINDOWS,2.2)
      m.pop()
    }
    for(let k=0;k<6;k++){
      m.box(7.5*j,8.65,-119+k*10,.32,.23,7.2,navy)
      m.box(7.5*j,8.52,-119+k*10,.25,.04,6.94,light,EMIT)
    }
    // Inlaid floor stripes are flush with the rail and ramp approaches.
    for(const x of [3.9,4.12,9.9]){
      m.box(j*x,.032,-94,x===4.12?.215:.063,.013,59.4,x===4.12?brass:bone,STATIC)
    }
  }
}
function promenade(m,s,visible,t,ex,ez,obscures){
  // The deck is the actual rideable height field. The narrow service wall
  // shields the steep seam, with openings to both streets at ground level.
  for(let i=1;i<roofStops.length;i++){
    const a=roofStops[i-1],b=roofStops[i],z=(a+b)/2
    if(!visible(-106,z,13))continue
    const x=-106.5,u=4.25+roofLift(a)+1,v=4.25+roofLift(b)+1
    if(!obscures({x,z,hw:.16,hl:(b-a)/2},s.x,s.z,ex,ez)){
      for(const j of [0,2.35]){
        m.quad([x+j,0,a],[x+j,0,b],[x+j,v,b],[x+j,u,a],0x8d8b87,WALL,(b-a)/3,4,[j?1:-1,0,0])
      }
      m.quad([x,u,a],[x+2.35,u,a],[x+2.35,v,b],[x,v,b],bone,PAVING,.8,(b-a)/3)
      m.rod([x,u,a],[x,v,b],.081,orange,0,5)
      if(i===1||i===roofStops.length-1){
        const end=i===1?a:b
        m.box(x+1.16,2.55,end,2.32,5.1,.18,navy,SHUTTER,2)
      }
    }
    for(let k of [-128.7,-127.9,-109.13]){
      const y=heightsY(k,a)+.028,h=heightsY(k,b)+.028,w=k===-128.7?.36:.13
      m.quad([k,y,a],[k+w,y,a],[k+w,h,b],[k,h,b],k===-127.9?bone:gold,WEAR|STATIC)
    }
  }
  for(let z=-152;z<160;z+=8){
    if(!visible(-131,z,9))continue
    const y=heightsY(-130,z)
    for(const j of [0,.61,1.06]){
      const start=heightsY(-130,z-4)+j,end=heightsY(-130,z+4)+j
      m.rod([-130,start,z-4],[-130,end,z+4],.069,j?bone:navy,0,5)
    }
    m.box(-130,y+.57,z,.21,1.21,.21,navy)
    if(z%24===0)m.box(-130,y+1.24,z,.33,.19,.33,light,EMIT)
  }
  // Landmark signs stand on the solid cap, outside the riding lane.
  for(const z of [-122,-68,-33]){
    if(!visible(-106,z,10))continue
    const y=heightsY(-116,z)
    for(let j of sides)m.rod([-105.55,y+.45,z+3*j],[-105.55,y+3.82,z+3*j],.113,navy)
    m.push(-105.8,y+3.1,z,PI/2)
    sign(m,0,0,0,8.8,1.4,z===-33?3:6);m.pop()
  }
}
function ferry(m,x,z,t){
  m.push(x,.68+.14*sin(t*1.72),z,0,0,.019*sin(t*1.2))
  m.loft([[-2.6,3.8,15],[-.3,5.4,19],[.1,5.62,19.4],[2.52,5.9,21],[2.55,0,0]],navy,0,24)
  m.loft([[1.94,5.96,21],[2.32,5.96,21]],orange,0,24)
  for(let i=0;i<2;i++){
    const y=4.21+3.19*i,d=27-6*i
    m.box(0,y,0,9.71,3.38,d,bone)
    m.box(0,y+.24,0,9.82,1.51,d+.12,0x5884a3,WINDOWS,5.2)
    m.box(0,y+1.68,0,10.68,.27,d+2,0xe4c5a2)
  }
  for(let j of sides){
    m.box(j*2.37,10.33,-5,2.29,3.1,3.2,orange)
    m.box(j*2.37,11.94,-5,2.51,.49,3.41,navy)
    m.box(j*5.01,4.32,8,.25,.44,.75,j<0?0xf46544:green,EMIT)
    for(let k=0;k<2;k++)m.rod([j*4,.021,-13],[j*(9+k*5),.026,-37-k*13],.16,bone,STATIC,4,.012)
  }
  m.rod([0,8,6],[0,15,6],.19,navy,0,6,.083)
  m.rod([-2.27,13.2,6],[2.27,13.2,6],.13,bone)
  m.oval(0,15.2,6,.22,.23,.22,light,EMIT,8,4)
  m.pop()
}
function sea(m,s,t,visible){
  if(!visible(-177,0,175)&&s.x> -30)return
  m.quad([-296,0,-212],[-131,0,-212],[-131,0,212],[-296,0,212],0x236376,GLASS|STATIC)
  const z=(t*3+144)%430-215
  if(visible(-162,z,38))ferry(m,-162,z,t)
  for(let i=0;i<240;i++){
    const x=-135-(i*13.371)%113,z=i*21.421%370-185
    if(!visible(x,z,7))continue
    const w=2.7+1.5*sin(t*.83+i),d=.07+.11*(1+cos(t+i)),y=.1+.04*sin(t+z)
    m.quad([x-w,y,z],[x+w,y,z],[x+w-.7,y,z+d],[x-w-.7,y,z+d],i%5?0x539698:0xffce91,STATIC)
  }
  for(let z of [-95,-32,61,130]){
    if(!visible(-190,z,30))continue
    m.push(-190,0,z)
    m.rod([0,-.5,0],[0,2.72,0],1.31,orange,0,8,.72)
    m.rod([0,2.72,0],[0,4.4,0],.123,navy,0,6)
    m.oval(0,4.45,0,.24,.28,.24,light,EMIT)
    m.pop()
  }
  // Red and ivory lighthouse with a rotating lantern.
  m.push(-156,0,28)
  m.loft([[0,11],[2.4,8],[3.12,6],[3.12,0]],0x63584f,WALL,15)
  for(let i=0;i<5;i++)m.loft([[3+i*4,4-i*.35],[7+i*4,4-(i+1)*.35]],i%2?0xb33e28:bone,0,20)
  m.loft([[22.86,3.27],[23.43,3.27],[23.5,1.76],[26.33,1.76]],navy,0,18)
  m.loft([[23.86,1.82],[25.86,1.82]],0xffda8c,EMIT,14)
  m.loft([[26.25,2.63],[28.76,0]],orange,0,16)
  m.push(0,24.89,0,t*.6)
  for(let j of sides)m.box(j*1.89,0,0,.24,2.13,1.13,brass)
  m.pop();m.pop()
}
function marks(m,s,visible){
  const target=currentStamp(s),guide=crossingGuide(s)
  if(guide){
    const j=s.port.side
    for(const [x,z,a] of [[0,39,j],[2*j,43,j],[8*j,47,j],[57*j,47,j],[65*j,47,j],[72*j,47,j],[105*j,47,j],[111*j,50,0],[116*j,55,0]]){
      if(!visible(x,z,4))continue
      m.push(x,heightsY(x,z)+.056,z,a*PI/2)
      for(const side of sides)m.quad([0,0,1],[1.56*side,0,.2],[1.56*side,0,-.38],[0,0,.42],gold,EMIT|STATIC)
      m.pop()
    }
  }
  for(const o of stamps){
    if(!visible(o.x,o.z,23))continue
    const selected=target===o,done=has(s.port.mask,o.id)
    const color=done?green:selected?gold:bone
    const z=o.z-(o.length?o.length/2:6),y=heightsY(o.x,z)
    // Slender paired pennants, aligned with the start of the actual object.
    for(const j of sides){
      const x=o.x+j*(o.length?2.4:5.44)
      m.box(x,y+1.15,z,.055,2.3,.055,navy)
      m.box(x,y+1.86,z,.38,.93,.064,color,EMIT)
      m.box(x,y+1.71,z,.39,.083,.071,navy)
    }
    if(selected)for(let i=0;i<3;i++){
      const v=z-2-i*2.4,h=heightsY(o.x,v)+.048
      for(let j of sides)m.quad([o.x,h,v+.57],[o.x+1.65*j,h,v-.14],[o.x+1.65*j,h,v-.49],[o.x,h,v+.19],gold,STATIC|EMIT)
    }
  }
}
export function quay(m,s,visible,t,x,z,obscures){
  terminal(m,s,visible,x,z,obscures)
  promenade(m,s,visible,t,x,z,obscures)
  sea(m,s,t,visible)
  marks(m,s,visible)
}
