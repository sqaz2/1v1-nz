// Ferry Heights opens a second configuration of Breakwater. Keep course 18
// immutable for existing personal ghosts and ride1 links.
import {harbour,harbourY,lots,objects,has} from './breakwater.mjs'

export const heightsID=19
export const heights={...harbour,name:'Ferry Heights',sport:'Sunset session',level:'Medium',
  map:14,limit:120,goal:[10500,24500,42000],edge:'#f88839',
  tip:'Ride through the ferry hall or follow the west roof down to the sea. Open Breakwater for the Last Sailing qualifiers.'}
export function heightLots(add){
  lots((x,z,w,d,h,kind)=>{
    if(z===-94&&Math.abs(x)===32)add(x,z,w,d,15,'terminal')
    else add(x,z,w,d,h,kind)
  })
  // Solid edge of the west parking structure. Both ends are open.
  add(-105.25,-93,1.2,60,12,'parapet')
}
export const roofStops=[-156,-152,-148,-144,-140,-136,-132,-128,-124,-106,-88,-70,-64,-60,-56,-52,-48,-44,-40,-36,-32,-29]
const smooth=u=>u<0?0:u>1?1:u*u*(3-2*u)
export function roofLift(z){
  return 10.25*smooth((-29-z)/35)*smooth((z+156)/32)
}
export function heightsY(x,z){
  // The western service yard is level with the sea rail. Keep the end
  // banks while opening the view towards the ferry and the lighthouse.
  const base=x< -123?harbourY(-123,z):harbourY(x,z)
  return base+(x< -104&&z> -156&&z< -29?roofLift(z)*smooth((-104-x)/2.5):0)
}

// The same data marks the start, the scene, the inset and the trick gates.
// A port line is paid only after the corresponding trick has been banked.
export const stamps=[
  {name:'Shop drop',x:0,z:-136,source:0,task:'kick'},
  {name:'Kingfisher',x:0,z:-89,source:1,task:'switch',length:25},
  {name:'Clock out',x:0,z:-34,source:2,task:'spin'},
  {name:'Sky deck',x:-116,z:-108,task:'grab'},
  {name:'Lifeline',x:-116,z:-76,task:'exit',length:18},
  {name:'Sea wall',x:-116,z:-17,task:'double'},
  {name:'Slipway',x:116,z:-112,task:'switch',length:22},
  {name:'Deep end',x:116,z:-71,task:'spin'},
  {name:'Whitecap',x:116,z:-17,task:'flip'},
  {name:'Skybridge',x:0,z:56,task:'styleGrab'},
  {name:'Seabird',x:-116,z:76,task:'switch',length:29},
  {name:'Low tide',x:116,z:93,source:9,task:'spin'}
].map((o,id)=>({...o,id}))

export function heightObjects({ramp,rail,pad,star}){
  objects({
    ramp(x,z,a,b,id){
      if(Math.abs(x)===116&&z<0)return
      if(x===0&&z===56)return
      ramp(x,z,a,b,id)
    },
    rail(x,z,a,n,id,second,ledge){
      if(Math.abs(x)===116&&(z<0||z===76))return
      rail(x,z,a,n,id,second,ledge)
    },
    pad,star
  })
  // Two parallel entries let a rider skip a transfer or cross over the
  // centre line from either side. All elevated features sit on flat decks.
  for(const sign of [-1,1]){
    rail(6.7*sign,-91,0,18,1,false,true)
    ramp(6.7*sign,-35,0,true,2)
  }
  for(const o of stamps.slice(3,11)){
    if(o.length)rail(o.x,o.z,0,o.length,10+o.id,false,o.id===4)
    else ramp(o.x,o.z,0,o.id!==9,10+o.id)
  }
  rail(-123,-96,0,28,undefined,false,true)
  rail(122,-42,0,16)
  pad(-116,-120)
  pad(116,-139)
}

export function initHeights(s){
  s.port={mask:0,splits:[]}
  s.skills.stamps=0
}
export function currentStamp(s){
  if(!s.port)return
  const p=s.port
  if(p.order)return stamps[p.order[p.splits.length]]
  if(p.pin!==undefined)return stamps[p.pin]
  let nearest,best=Infinity
  for(const o of stamps){
    if(has(p.mask,o.id))continue
    const d=Math.hypot(s.x-o.x,s.z-o.z)
    if(d<best){best=d;nearest=o}
  }
  return nearest
}
function stamp(s,id){
  const p=s.port
  if(p.pin===id)delete p.pin
  if(has(p.mask,id)||p.order&&p.order[p.splits.length]!==id)return
  p.mask|=1<<id
  s.skills.stamps++
  if(p.order)p.splits.push(s.tick)
  // Shared stamps already pay out as named Breakwater lines.
  if(stamps[id].source===undefined){
    s.score+=1000
    s.events.push({kind:'power',label:stamps[id].name,detail:'+1,000 pts'})
  }
}
export function portLanding(s,spins,flips,grab,moves,exit){
  if(exit&&s.lastRail?.spot===14&&s.railDist-s.railEntry>=4)stamp(s,4)
  const o=s.takeoff
  if(o?.type!=='ramp'||!(o.spot>=10))return
  if(Math.abs(s.x-o.x)>8||(s.z-o.z)*s.launchDir<8)return
  const id=o.spot-10
  if(id===3&&grab||id===5&&moves.length>=2||id===7&&spins&&moves.length||id===8&&flips&&grab||id===9&&grab&&moves.length)stamp(s,id)
}
export function portRail(s,o,changed){
  if((o.spot===16||o.spot===20)&&changed&&s.railDist-s.railStyleStart>=6)stamp(s,o.spot-10)
}
export function portTick(s){
  for(let i=0;i<3;i++)if(has(s.lines.mask,i))stamp(s,i)
  if(has(s.lines.mask,9))stamp(s,11)
}

// Track the two bends as well as the final obstacle. A north-up route avoids
// cutting through a building on the inset or pointing a rider at a wall.
export function crossingGuide(s){
  const p=s.port,j=p?.side
  if(!j||p.order&&p.splits.length!==3||!p.order&&p.pin===undefined)return
  const across=s.x*j,west=j<0
  if(across<7&&s.z<46){
    return {x:0,z:47,label:west?'←  West crossing':'East crossing  →',
      tip:s.z<32?'Go past the bridge. Turn at the wide crossing.':west?'Turn left now. Aim for the orange rail.':'Turn right now. Aim for the ramp.'}
  }
  if(across<111){
    return {x:j*116,z:47,label:west?'Promenade  →':'←  Dry dock',
      tip:across<86?'Follow the cross street to the far bank.':west?'Turn right as you leave the ledge.':'Turn left as you leave the ledge.'}
  }
}

// Free-ride pins can start anywhere in the district. Connect the open
// intersections once per destination. Recheck the visible first leg as
// the rider moves so turning early or taking a different street still works.
const crossings=[-143,-47,47,143].flatMap(z=>[-116,-66,0,66,116].map(x=>({x,z})))
// The roof parapet closes the normal west crossing. Pass its south end
// on the service road to reach the upper deck without circling the block.
crossings.push({x:-94,z:-158},{x:-116,z:-158})
const paths=new Map()
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z)
function clear(a,b,blocks){
  const dx=b.x-a.x,dz=b.z-a.z
  for(const o of blocks){
    const x=o.x-a.x,z=o.z-a.z,w=o.hw+1.5,h=o.hl+1.5
    // A segment misses a rectangle if separated on either world axis
    // or on the normal of the segment.
    if(x<Math.min(0,dx)-w||x>Math.max(0,dx)+w||
       z<Math.min(0,dz)-h||z>Math.max(0,dz)+h)continue
    if(Math.abs(x*dz-z*dx)<=w*Math.abs(dz)+h*Math.abs(dx))return false
  }
  return true
}
function approaches(o,blocks){
  const open=crossings.map(({x,z})=>({x,z,cost:Infinity})),nodes=[]
  for(let to={x:o.x,z:o.z,cost:0};to;){
    nodes.push(to)
    let best=Infinity,k=-1
    for(const [i,q] of open.entries()){
      const cost=to.cost+distance(q,to)
      if(cost<q.cost&&clear(q,to,blocks)){q.cost=cost;q.next=to}
      if(q.cost<best){k=i;best=q.cost}
    }
    to=k<0?null:open.splice(k,1)[0]
  }
  return nodes
}
export function pinRoute(s){
  const p=s.port,o=stamps[p?.pin]
  if(!o||p.side||p.order||clear(s,o,s.blocks))return
  if(!paths.has(o))paths.set(o,approaches(o,s.blocks))
  let via,best=Infinity
  for(const q of paths.get(o)){
    const cost=q.cost+distance(s,q)
    if(cost<best&&clear(s,q,s.blocks)){best=cost;via=q}
  }
  return via
}
