// Breakwater's streets, contest starts and spot definitions use the same metres
// as the rail solver and both renderers. Keep spot IDs stable in saved careers.
export const harbour={
  name:'Breakwater',sport:'District jam',level:'Hard',map:13,limit:150,base:11,
  width:264,length:328,goal:[12500,27750,48500],edge:'#17c2af',
  tip:'Ride from the board shop to the docks. Land the marked lines. Open Breakwater from the main menu for short sponsor runs and the cup.'
}
const {abs,sin,hypot,PI}=Math
const cross=PI/2
export const spots=[
  {name:'Shop drop',area:'Market St',x:0,z:-136,type:'ramp',test:'kick',hint:'Take the first ramp straight. Tap style in the air for a kickflip.'},
  {name:'Kingfisher',area:'Market St',x:0,z:-89,type:'rail',length:25,test:'switch',hint:'Change the grind on the mural rail. Keep the new stance for 6 m.'},
  {name:'Clock out',area:'Clock Square',x:0,z:-34,type:'ramp',test:'spin',hint:'Spin a full 360 and land a style trick on the same jump.'},
  {name:'Two wheels',area:'West Arcade',x:-66,z:-115,type:'manual',test:'manual',hint:'Hold a manual across both gold lines, then release to bank it.'},
  {name:'Split ticket',area:'West Arcade',x:-66,z:-72,type:'rail',length:15,test:'link',hint:'Stay on the first rail. Change stance on the second rail and finish the transfer.'},
  {name:'Last ferry',area:'Customs',x:66,z:-97,type:'rail',length:28,test:'exit',hint:'Grind for 4 m, jump off and land a trick before touching down.'},
  {name:'Double shift',area:'Kiln Lane',x:66,z:2,type:'ramp',test:'double',hint:'Use the big kicker. Tap style twice in the air for a double.'},
  {name:'Snake run',area:'Freight Yard',x:-66,z:85,type:'bend',test:'bend',hint:'Ride the curved rail for 18 m. Countersteer to keep your balance.'},
  {name:'Sky hook',area:'North Wharf',x:0,z:120,type:'ramp',test:'grab',hint:'Flip and hold a grab on the same jump off the wharf ramp.'},
  {name:'Low tide',area:'Dry Dock',x:116,z:93,type:'ramp',test:'secret',hint:'Find the sunken lane east of the sheds. Spin and land a style trick off the hidden ramp.'}
].map((s,id)=>({...s,id,start:s.z-(s.length?29:s.type==='bend'?34:19)}))
export const districtID=18
export const has=(mask,id)=>!!(mask&(1<<id))
export const howMany=mask=>spots.filter(o=>has(mask,o.id)).length
export function lots(add){
  for(let j of [-1,1]){
    for(let i of [-1,0,1]){
      const z=i*94
      // Open cross streets at the market, tram viaduct and waterfront.
      add(32*j,z,19,i?30:28,i===0&&j===1?18:10+3*((j+i+3)%3),i===0&&j===1?'clock':i===1?'warehouse':'shop')
      add(92*j,z,12,i?30:28,7+(i===0?5:0),i===1?'warehouse':'depot')
    }
  }
}
export function objects({ramp,rail,pad,star}){
  for(const o of spots){
    if(o.type==='rail')rail(o.x,o.z,0,o.length,o.id)
    if(o.type==='ramp')ramp(o.x,o.z,0,o.id!==0,o.id)
  }
  rail(-66,-47,0,17,4,true)
  rail(0,14,0,21)
  ramp(0,56);rail(0,88,0,19)
  ramp(-66,1);rail(-66,33,0,17)
  ramp(66,-49);rail(60,45,0,20);ramp(66,83);rail(66,117,0,19)
  for(const j of [-1,1]){
    for(const z of [-143,-47,47,143]){
      const x=j*33
      if((z>0)===(j>0))ramp(x,z,cross,true)
      else rail(x,z,cross,24)
      if(abs(z)>100)pad(91*j,z,cross)
      else rail(92*j,z,cross,18,undefined,false,true)
    }
    for(const z of [-112,-17,17,121]){
      const x=116*j
      if(z===-112||z===17)rail(x,z,0,22)
      else ramp(x,z)
    }
    pad(66*j,139);pad(5*j,-66)
  }
  ramp(-116,-71,0,true);rail(-116,76,0,29)
  pad(116,53);pad(-116,45);pad(66,-142)
  for(const [x,z] of [[0,-136],[-66,85],[66,2],[116,93],[0,120]])star(x,z)
}
export function harbourY(x,z){
  // A raised promenade to the west and the tidal basin to the east.
  const side=Math.min(1,Math.max(0,(abs(x)-104)/9))
  const height=(x<0?4.25:-3.65)*side*side*(3-2*side)
  const edge=Math.max(abs(x)-123,abs(z)-158,0)
  return height+Math.min(1,edge/6)**2*3.9
}
export const bendPoints=Array.from({length:37},(_,i)=>{
  const t=i/36
  return [-66+4*sin(PI*t)**2*sin(2*PI*t),67+36*t]
})
export function initDistrict(s){
  s.lines={mask:0,manual:0,firstRail:null,found:false}
  s.skills.gaps=0
  return s
}
export function dropAt(s,id){
  const spot=spots[id]
  s.x=spot.x;s.z=spot.start;s.heading=0
  s.target=id
}
export function targetSpot(s,mask=0){
  if(s.target!==undefined)return spots[s.target]
  let nearest,dist=Infinity
  if(s.priorLines&&howMany(s.priorLines|s.lines.mask)<spots.length)mask|=s.priorLines
  for(const o of spots){
    if(has(s.lines.mask|mask,o.id))continue
    const d=hypot(s.x-o.x,s.z-o.z)
    if(d<dist){nearest=o;dist=d}
  }
  return nearest
}
export function clearSpot(s,id){
  if(s.splits&&s.target!==id)return
  if(has(s.lines.mask,id))return
  s.lines.mask|=1<<id
  s.skills.gaps++
  const bonus=750+250*Math.min(5,s.combo)
  s.score+=bonus
  s.events.push({kind:'power',label:spots[id].name,detail:'Line landed  +'+bonus.toLocaleString('en-US')})
}
export function landedLine(s,spins,flips,grab,moves,exit){
  const id=s.takeoff?.spot
  if(exit&&s.lastRail?.spot===5&&s.railDist-s.railEntry>=4)clearSpot(s,5)
  if(!spots[id]||s.takeoff.type!=='ramp')return
  const o=s.port?s.takeoff:spots[id]
  // Clear the painted landing stripe in the direction of takeoff. Riding
  // over the ramp, popping from flat or bailing mid-trick never counts.
  if((s.z-o.z)*s.launchDir<8||abs(s.x-o.x)>8)return
  if(id===0&&moves.includes('Kickflip')||
     (id===2||id===9)&&spins&&moves.length||
     id===6&&moves.length>=2||
     id===8&&flips&&grab)clearSpot(s,id)
}
export function railLine(s,rail,distance,changed){
  if(rail.spot===1&&changed&&s.railDist-s.railStyleStart>=6)clearSpot(s,1)
  if(rail.spot===4){
    if(!rail.second&&distance>=6)s.lines.firstRail=s.t
    if(rail.second&&changed&&s.lines.firstRail!==null&&s.t-s.lines.firstRail<3.6&&s.transfer)clearSpot(s,4)
  }
  if(rail.spot===7&&distance>=18&&s.railCorrected)clearSpot(s,7)
}
export function streetTick(s){
  const {x,z,lines}=s
  if(!lines.found&&x>110&&z>61&&z<125){
    lines.found=true
    s.events.push({kind:'power',label:'Dry Dock',detail:'Secret spot · Low tide'})
  }
  if(s.fall){lines.manual=0;lines.firstRail=null}
  if(s.manual&&abs(x+66)<4){
    if(abs(z+121)<.3)lines.manual|=1
    if(abs(z+109)<.3)lines.manual|=2
  }else{
    if(lines.manual===3&&!s.fall&&!s.rail&&!s.air)clearSpot(s,3)
    lines.manual=0
  }
}

// Left-hand traffic. The drawing and collision paths share this exact clock.
// The turnaround is outside the banks. Shop frontage lanes stay clear.
export function traffic(t,visit){
  for(let j of [-1,1])for(let i=0;i<5;i++){
    const z=j*((t*10.5+i*72+(j>0?136:177))%360-180)
    if(abs(z)<153)visit(-8.6*j,z,j,(i+(j+1))%3)
  }
}
