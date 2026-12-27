import {readSailing,sailingLock,enterRace,enterDrill,raceOver} from './sailing.mjs'
// The sponsor and cup ledgers are separate from medals, tours and ghost tapes.
// Completed heats survive closing the tab. Never persist a half-finished attempt.
import {districtID,dropAt,spots,has,howMany} from './breakwater.mjs'

export const contracts=[
  {name:'Breakwater Supply',kit:'Foam',mask:7},
  {name:'Riptide',kit:'Sunset',mask:56},
  {name:'Low Tide Crew',kit:'Kingfisher',mask:960}
]
export const cups={
  skate:{name:'Harbour Open',kit:'Podium',heats:[
    {id:districtID,spot:0,name:'Market Street',label:'Named lines',tip:'Land two different named lines for the full line bonus.'},
    {id:districtID,spot:4,name:'West Arcade',label:'Rail switches',tip:'Change stance on three grinds. Stay on for 2 m after each switch.'},
    {id:districtID,spot:6,name:'Kiln Lane',label:'Double styles',tip:'Land three double styles. Link them to your next trick.'}
  ]},
  snow:{name:'Summit Cup',kit:'Bluebird',heats:[
    {id:0,name:'Pine Ridge',label:'Race',tip:'Fight for first place. Cross four boost strips and avoid crashes.'},
    {id:1,name:'Copper Pass',label:'Slalom',tip:'Clear every gate. Keep a streak of eight for full rhythm points.'},
    {id:6,name:'Crown Falls',label:'Slopestyle',tip:'Aim for 15,000 points and three tricks out of rail grinds.'}
  ]}
}
export const trophy=n=>n>=247?'Gold':n>=193?'Silver':n>=135?'Bronze':'Unplaced'
const valid=(n,max=9999999)=>Number.isSafeInteger(n)&&n>=0&&n<=max
export function readCircuit(raw){
  const data={v:1,sailing:readSailing(raw?.v===1?raw.sailing:null),routes:{},pace:{},mask:0,found:false,best:{},spotDay:-1,days:0}
  for(const gear of ['snow','skate']){
    const cup=raw?.v===1?raw[gear]:null
    data[gear]={best:valid(cup?.best,300)?cup.best:0,
      marks:Array.isArray(cup?.marks)&&cup.marks.length<3&&cup.marks.every(n=>valid(n,100))?cup.marks.slice():[]}
  }
  if(raw?.v!==1)return data
  routes.forEach((r,i)=>{
    const t=raw.routes?.[i]
    if(!valid(t,r.limit*90)||!t)return
    data.routes[i]=t
    const splits=raw.pace?.[i]
    if(Array.isArray(splits)&&splits.length===r.ids.length&&splits.at(-1)===t&&
      splits.every((n,j)=>valid(n,t)&&n>(splits[j-1]||0)))data.pace[i]=splits.slice()
  })
  data.found=raw.found===true
  if(valid(raw.mask,1023))data.mask=raw.mask
  for(const {id} of spots){
    if(has(data.mask,id)&&valid(raw.best?.[id],1350)&&raw.best[id]>0)data.best[id]=raw.best[id]
  }
  if(valid(raw.spotDay)&&valid(raw.days)){data.spotDay=raw.spotDay;data.days=raw.days}
  return data
}
export const completedContract=(data,c)=>(data.mask&c.mask)===c.mask
export function lock(data,kit){
  const port=sailingLock(data.sailing||readSailing(),kit)
  if(port)return port
  const contract=contracts.find(c=>c.kit===kit)
  if(contract)return {open:completedContract(data,contract),label:contract.name+' · '+howMany(data.mask&contract.mask)+' / '+howMany(contract.mask)+' sponsor lines in Breakwater.'}
  for(const [id,c] of Object.entries(cups))if(c.kit===kit){
    return {open:data[id].best>=193,label:'Win silver in the '+c.name+' · '+data[id].best+' / 193 pts.'}
  }
  if(kit==='Courier'){
    const n=routes.filter((_,i)=>data.routes[i]).length
    return {open:n===routes.length,label:'Finish the three continuous routes in Breakwater · '+n+' / 3.'}
  }
  if(kit==='Daybreak')return {open:data.days>=3,label:'Clear the featured Breakwater line on 3 different days · '+data.days+' / 3.'}
}
export const featured=day=>day%9
export function beginSession(s,session){
  s.session=session
  s.free=true
  if(session.kind==='sailing')return enterRace(s,session.id)
  if(session.kind==='drill')return enterDrill(s,session.id)
  if(session.kind==='route'){
    const r=routes[session.id]
    dropAt(s,r.ids[0])
    s.splits=[];s.stopTick=r.limit*90
  }else if(session.kind==='spot'){
    dropAt(s,session.id)
    s.stopTick=1350
  }else{
    const heat=cups[s.c.gear].heats[session.round]
    if(s.c.town){dropAt(s,heat.spot);delete s.target;s.stopTick=45*90}
  }
}
export function sessionOver(s){
  if(!s.session||s.done)return false
  if(s.session.kind==='sailing'||s.session.kind==='drill')return raceOver(s)
  if(s.session.kind==='route'){
    if(s.target!==undefined&&has(s.lines.mask,s.target))nextCheckpoint(s,s.target)
    if(s.target===undefined)return true
  }
  if(s.session.kind==='spot'&&(s.crashes||has(s.lines.mask,s.session.id)))return true
  return s.tick>=s.stopTick
}
export function sign(data,s,day){
  if(!s.lines||!s.done||s.duel||s.free&&s.session?.kind!=='spot')return []
  const spot=s.session?.id
  if(spot!==undefined&&!has(s.lines.mask,spot))return []
  const prev=data.mask
  data.found ||= s.lines.found
  if(spot===undefined)data.mask|=s.lines.mask
  else{
    data.mask|=1<<spot
    data.best[spot]=Math.min(data.best[spot]||1350,s.tick)
  }
  if((spot===undefined||spot===featured(day))&&has(s.lines.mask,featured(day))&&day>data.spotDay){
    data.spotDay=day;data.days++
  }
  return spots.filter(o=>has(data.mask&~prev,o.id))
}
export function judge(s,round){
  const ratio=(v,n,cap)=>Math.round(cap*Math.min(1,v/n))
  let base,style,subject
  if(s.c.town){
    base=ratio(s.score,24000,50)
    style=ratio([s.skills.gaps,s.skills.switches,s.skills.doubles||0][round],round?3:2,35)
    subject='Score'
  }else if(s.c.kind==='race'){
    base=[0,65,45,30,10][s.place];style=ratio(s.skills.pads,4,20);subject='Place'
  }else if(s.c.kind==='gate'){
    base=ratio(s.gates,s.c.count,65);style=ratio(s.skills.bestGates,8,20);subject='Gates'
  }else{
    base=ratio(s.score,15000,60);style=ratio(s.skills.exits,3,25);subject='Score'
  }
  const clean=base+style>0?Math.max(0,15-5*s.crashes):0
  return {subject,base,style,clean,total:base+style+clean}
}
export function postHeat(data,s){
  const {round,kind}=s.session||{}
  const cup=data[s.c.gear]
  if(kind!=='cup'||!s.done||s.duel||s.posted||round!==cup.marks.length||
    cups[s.c.gear].heats[round]?.id!==s.id)return null
  s.posted=true
  const marks=judge(s,round)
  cup.marks.push(marks.total)
  const total=cup.marks.reduce((a,b)=>a+b,0),final=cup.marks.length===3
  const record=final&&total>cup.best
  if(final){cup.best=Math.max(cup.best,total);cup.marks=[]}
  return {marks,total,final,record}
}

// Continuous lines. Each clock runs through the travel between spots. A rider
// must clear the current checkpoint first and can loop back for a missed trick.
export const routes=[
  {name:'Closing time',ids:[0,1,2,8],limit:44,tip:'Follow the centre strip from the shop to North Wharf. Save your flip and grab for the last ramp.'},
  {name:'Freight express',ids:[3,4,7],limit:36,tip:'Manual through the stripes, change stance on the second rail, then balance through the bend.'},
  {name:'Dock patrol',ids:[5,6,9],limit:52,tip:'Pop a trick off the ferry rail, land the double and turn right at the next crossing. Head north through the sunken dock.'}
]
export function nextCheckpoint(s,id){
  if(s.session?.kind!=='route'||s.target!==id)return
  s.splits.push(s.tick)
  const r=routes[s.session.id]
  s.target=r.ids[s.splits.length]
}
export function postRoute(data,s){
  const i=s.session.id,r=routes[i]
  if(!s.done||s.session.kind!=='route'||s.duel||s.tick>s.stopTick||s.splits.length!==r.ids.length)return false
  data.found ||= s.lines.found
  if(!data.routes[i]||s.tick<data.routes[i]||s.tick===data.routes[i]&&!data.pace[i]){
    data.routes[i]=s.tick
    data.pace[i]=s.splits.slice()
  }
  return true
}
