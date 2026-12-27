import {lock,readCircuit} from "./circuit.mjs"
// Each task is earned in one completed solo run. Slots are permanent per course.
// The progression keys are independent of display name and menu order.
import {dailyTarget} from './daily.mjs'
import {tour, suits} from './tour.mjs'
const goal = (id,label,target=1) => ({id,label,target})
const medal = (n=1) => goal('medal','Earn '+['','bronze','silver','gold'][n]+' or better',n)
const clean = goal('clean','Medal without a wipeout')
const podium = goal('medal','Finish first',3)
const pads = n => goal('pads','Ride '+n+' boost strips',n)
const chain = n => goal('maxCombo','Link '+n+' tricks',n)
const air = n => goal('airMoves','Land '+n+' aerial tricks',n)
const variety = goal('styles','Land all 3 styles',3)
const stars = goal('stars','Collect all 5 stars',5)
const rail = n => goal('grinds','Finish '+n+' grinds',n)
const switchRail = goal('switches','Change a grind for 2 m')
const exit = goal('exits','Jump from a grind into a trick')
const streak = n => goal('bestGates','Clear '+n+' gates in a row',n)
const transfer = goal('transfers','Link 2 different rails')
const speed = n => goal('speed','Reach '+n+' km/h',n)
const snow = [
  [medal(),pads(4),clean],
  [streak(4),medal(2),streak(14)],
  [air(3),chain(4),variety],
  [pads(5),speed(137),podium],
  [streak(7),clean,streak(16)],
  [goal('flips','Land 4 flips',4),goal('mix','Land a flip and spin together'),chain(8)],
  [rail(5),switchRail,exit],
  [speed(140),pads(10),podium],
  [streak(10),medal(2),streak(23)]
]
const skate = {
  1:[goal('kickflips','Land a kickflip'),goal('manual','Hold a manual for 1 second'),stars],
  2:[rail(2),switchRail,variety],
  3:[rail(3),transfer,exit],
  7:[chain(4),variety,stars],
  8:[transfer,switchRail,goal('exits','Land 2 tricks out of grinds',2)],
  9:[air(6),goal('mix','Land a flip and spin together'),chain(8)],
  10:[goal('coping','Grind 8 m around a pool',8),goal('doubles','Land a double style'),chain(5)],
  11:[rail(3),goal('stalls','Hold a stall at the lip'),exit],
  14:[goal('stamps','Land 3 ferry lines',3),goal('doubles','Land 2 double styles',2),chain(6)],
  13:[goal('gaps','Land 2 named lines',2),goal('switches','Change stance on 2 rails',2),chain(7)],
  12:[air(9),goal('doubles','Land 3 double styles',3),chain(8)]
}
export function tasks(c) {
  return c.gear==='snow' ? snow[c.id] : c.gear==='skate' ? skate[c.map] : null
}
export function progress(s) {
  const stats = {...s.skills, stars:s.stars, styles:s.unique.size, maxCombo:s.maxCombo,
    speed:Math.round(s.topSpeed*3.6), medal:s.medal||0, clean:+!!(s.medal&&!s.crashes)}
  return (tasks(s.c)||[]).map(({id,label,target},i)=>{
    const value = Math.min(target, stats[id]||0)
    return {i,label,target,value,done:value===target}
  })
}
export function completed(save, c) {
  const mask = save.goals?.[c.id] || 0
  return (tasks(c)||[]).map((task,i)=>({...task,done:!!(mask & (1<<i))}))
}
export function bankGoals(save,s) {
  if (!s.done || s.free || s.duel || !tasks(s.c)) return []
  save.goals ||= {}
  let mask = save.goals[s.id] || 0
  const fresh = progress(s).filter(g=>g.done && !(mask & (1<<g.i)))
  for (const g of fresh) mask |= 1<<g.i
  save.goals[s.id] = mask
  return fresh
}
export const goalCount = (save,gear) => tour.filter(c=>!gear||c.gear===gear)
  .reduce((n,c)=>n+completed(save,c).filter(g=>g.done).length,0)
export const rewards = [
  {gear:'snow',name:'Glacier',at:6}, {gear:'skate',name:'Sunburn',at:5},
  {gear:'snow',name:'Alpenglow',at:18}, {gear:'skate',name:'Neon',at:12},
  {name:'Headliner',at:45}
]
export function requirement(save, i) {
  const sponsor=lock(save.circuit||readCircuit(),suits[i][0])
  if(sponsor)return sponsor
  if (suits[i][0]==='Nightshift'){
    const wins=save.daily?.wins||0
    return {open:wins>=dailyTarget,label:wins+' / '+dailyTarget+' daily rival wins across both sports.'}
  }
  const r = rewards.find(a=>a.name===suits[i][0])
  if (!r) {
    const medals = tour.filter(c=>save.records[c.id]?.medal).length
    return {open:medals>=i,label:'Earn medals on '+i+(i===1?' course.':' courses.')}
  }
  const n = goalCount(save,r.gear)
  const type = r.gear==='snow'?'snow':r.gear==='skate'?'skate':'career'
  return {open:n>=r.at,label:n+' / '+r.at+' '+type+' goals to unlock this kit.'}
}
