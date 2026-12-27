import {portLink} from './manifest.mjs'
// Menus share local career data with both sports. All titles and directions
// come from the district definition, never from URL or profile strings.
import {spots,has,howMany} from './breakwater.mjs'
import {routes,completedContract,contracts,cups,featured,trophy} from './circuit.mjs'

const chip=(label,value)=>'<div><small>'+label+'</small><b>'+value+'</b></div>'
const stats=(...pairs)=>'<div class="results">'+pairs.map(([k,v])=>chip(k,v)).join('')+'</div>'
const headline=(small,big)=>'<small>'+small+'</small><h2 id="dialogTitle">'+big+'</h2>'
const choice=(action,n,label,detail,done=false)=>'<button class="spotRow'+(done?' checked':'')+'" data-do="'+action+'" data-id="'+n+'"><b>'+label+'</b><span>'+detail+'</span></button>'
const seconds=tick=>(tick/90).toFixed(2)+' s'
const spotButton=(id,label,primary=true)=>'<button data-do="takeSpot" data-id="'+id+'" class="btn'+(primary?' primary':'')+'">'+label+'</button>'

export const directions=[
  ['Take the ramp. Tap right in the air.','Take the ramp. Press X in the air.'],
  ['Swipe sideways on the right as you grind. Ride 6 m.','Tap X on the rail. Ride 6 m.'],
  ['In the air, swipe right to spin. Then tap right.','In the air, spin, then press X.'],
  ['Hold lower left through both stripes. Let go.','Hold X through both stripes. Release.'],
  ['Ride both rails. Swipe sideways on the second.','Ride both rails. Tap X on the second.'],
  ['Ride 4 m. Tap right to jump, tap again to flip.','Ride 4 m. Jump, then press X.'],
  ['Tap right twice in the air.','Tap X twice in the air.'],
  ['Ride 18 m. Steer gently against the drift.','Ride 18 m. Steer against the drift.'],
  ['Swipe up on the right in the air. Lift, then hold right.','Flip, then hold jump to grab.'],
  ['Spin with a sideways swipe, then tap right.','Spin, then press X.']
]
const cue=(o,touch)=>directions[o.id][touch?0:1]
export function sponsorBoard(data,day,button){
  const count=howMany(data.mask),today=featured(day),won=data.spotDay===day
  const next=spots.find(o=>!has(data.mask,o.id))?.id??today
  const rows=contracts.map(c=>{
    const done=completedContract(data,c)
    return '<div class="contract"><strong>'+c.name+'</strong><small>'+c.kit+(done?' ✓':' kit')+'</small></div>'+
      spots.filter(o=>has(c.mask,o.id)).map(o=>{
        const secret=o.id===9&&!data.found&&!has(data.mask,o.id)
        const time=data.best[o.id],landed=has(data.mask,o.id)
        return choice('brief',o.id,(landed?'✓ ':'')+(secret?'Hidden line':o.name),
          secret?'East of the sheds':(time?seconds(time):o.area)+'   ›',landed)
      }).join('')
  }).join('')
  return '<div class="poster">'+headline('Streetline   /   '+count+' of 10 lines','Breakwater')+'</div>'+
    portLink(data.sailing)+'<p>Pick a line for a 15-second sponsor run. Complete a sponsor’s set to earn their kit. Score runs also count.</p>'+
    '<button class="btn primary" data-do="brief" data-id="'+next+'">'+(count===10?'Replay':'Next')+' · '+spots[next].name+'</button>'+
    button('district','Full district · 2 min 30')+button('cup','Harbour Open · 3 heats')+
    '<div class="contract"><strong>Featured today</strong><small>'+Math.min(3,data.days)+' / 3 days · Daybreak</small></div>'+
    choice('brief',today,spots[today].name,won?'Cleared ✓':'Ride today ›',won)+
    '<div class="contract"><strong>Continuous routes</strong><small>Courier kit</small></div>'+
    routes.map((r,id)=>choice('route',id,r.name,data.routes[id]?seconds(data.routes[id]):r.ids.length+' lines · '+r.limit+' s ›',!!data.routes[id])).join('')+
    rows+button('home','Main menu')
}
export function brief(o,data,touch,button){
  if(o.id===9&&!data.found&&!has(data.mask,9)){
    return headline('Low Tide Crew   /   Hidden line','Behind the sheds')+
      '<p>Find the sunken channel east of Kiln Lane. Head north past the warehouses until you see the gold star.</p>'+
      '<p class="directions">Finish Dock Patrol or visit the channel in a full score run and finish the session. This unlocks a direct start here.</p>'+
      '<button class="btn primary" data-do="route" data-id="2">Dock patrol</button>'+button('district','Full district')+button('hub','All lines')
  }
  const best=data.best[o.id]
  return headline(o.area+' / Sponsor line '+(o.id+1),o.name)+'<p>'+o.hint+'</p><p class="directions">'+cue(o,touch)+'</p>'+
    stats(['Limit','15 s'],['Best',best?seconds(best):'—'],['Kit',contracts.find(c=>has(c.mask,o.id)).kit])+
    spotButton(o.id,'Start at the spot')+button('hub','All lines')
}
export function spotResult(o,data,s,oldBest,unlock,touch,button){
  const won=has(s.lines.mask,o.id)
  const next=spots.find(v=>!has(data.mask,v.id))
  const pb=won&&(!oldBest||oldBest>s.tick)
  return headline(o.name+' / '+o.area,won?'Line landed':s.crashes?'Wipeout':'Time’s up')+
    stats(['Time',seconds(s.tick)],['Best',data.best[o.id]?seconds(data.best[o.id]):'—'],['Lines',howMany(data.mask)+' / 10'])+
    '<p>'+(won?(pb?'Personal best. ':'')+unlock:cue(o,touch))+'</p>'+
    (won&&next?'<button class="btn primary" data-do="brief" data-id="'+next.id+'">Next · '+next.name+'</button>':'')+
    (won&&!next?button('cup','Harbour Open',true):'')+
    spotButton(o.id,'Retry here',!won)+button('hub','All lines')+button('home','Main menu')
}
export function cupBoard(data,gear,button){
  const cup=cups[gear],{marks,best}=data[gear],heat=cup.heats[marks.length]
  return headline('Competition   /   '+(gear==='skate'?'3 × 45 seconds':'Three mountain events'),cup.name)+
    '<p>Earn up to 100 points per heat. Bronze takes 135, silver 193 and gold 247. Silver unlocks '+cup.kit+'.</p>'+
    cup.heats.map((h,i)=>'<div class="heat '+(i===marks.length?'activeHeat':'')+'"><b>0'+(i+1)+'   '+h.name+'</b><span>'+(marks[i]!==undefined?marks[i]+' pts':h.label)+'</span></div>').join('')+
    '<p class="directions">'+heat.tip+'</p>'+
    button('takeHeat','Ride heat '+(marks.length+1),true)+
    '<div class="contract"><strong>Best · '+(best?trophy(best):'—')+'</strong><small>'+best+' / 300</small></div>'+
    (gear==='skate'?button('hub','Sponsor lines'):'')+button('home','Main menu')
}
export function heatResult(s,result,unlock,button){
  const {total,final,record,marks:m}=result,gear=s.c.gear,cup=cups[gear]
  return headline(cup.name+' / Heat '+(s.session.round+1),final?trophy(total)+' · '+total+' pts':m.total+' / 100 pts')+
    stats([m.subject,m.base],['Technique',m.style],['Clean',m.clean])+
    '<p>'+(final?(record?'New cup best. ':'')+'Total '+total+' / 300. '+unlock:'Cup total '+total+' / 300. This heat is saved.')+'</p>'+
    button('cup',final?'Enter again':'Next heat',true)+(gear==='skate'?button('hub','Sponsor lines'):'')+button('home','Main menu')
}
export function routeList(s,data){
  return '<div class="contract"><strong>Line tracker</strong><small>Tap to pin</small></div>'+spots.map(o=>{
    const col=has(s.lines.mask,o.id)
    return choice('pin',o.id,o.name,col?'Landed':has(data.mask,o.id)?'Saved':'Pin ›',col)
  }).join('')
}
export function trackerText(s,o,touch){
  if(s.session?.kind==='cup'){
    const heat=cups[s.c.gear].heats[s.session.round]
    return [heat.name,heat.tip]
  }
  if(!o)return ['All ten landed','Chain tricks to beat your best.']
  const distance=Math.hypot(o.x-s.x,o.z-s.z)
  const delta=Math.atan2(o.x-s.x,o.z-s.z)-s.heading
  const angle=Math.atan2(Math.sin(delta),Math.cos(delta))
  const arrow=Math.abs(angle)>2.38?'↶':angle>.3?'→':angle<-.3?'←':'↑'
  if(s.session?.kind==='route'&&o.id===9&&s.x<108&&s.z<64)
    return ['Low tide   →   East gate','Turn right at the crossing, then left down the bank.']
  const working=s.session?.kind==='spot'||s.takeoff?.spot===o.id&&s.air||s.rail?.spot===o.id||distance<9
  return [o.name+(working?'':'  '+arrow+' '+Math.round(distance)+' m'),cue(o,touch)]
}

export function paceText(s,i){
  const previous=s.pace?.[i],tick=s.splits[i]
  if(!previous||!tick)return ''
  const d=tick-previous
  return ' · '+(d===0?'Even':seconds(Math.abs(d))+(d<0?' ahead':' behind'))
}
export function routeBrief(id,data,button){
  const r=routes[id],labels=r.ids.map(i=>spots[i].name).join('  →  ')
  return headline('Continuous route   /   '+r.limit+' seconds',r.name)+'<p>'+r.tip+'</p>'+
    '<p class="directions">'+labels+'</p><p>Finish in order on one clock. Clear all three routes for the Courier kit.</p>'+
    '<button class="btn primary" data-do="takeRoute" data-id="'+id+'">Start route</button>'+button('hub','All lines')
}
export function routeResult(s,data,won,unlock,button){
  const id=s.session.id,r=routes[id]
  return headline(r.name+' / '+s.splits.length+' of '+r.ids.length,won?'Route complete':'Time’s up')+
    r.ids.map((q,i)=>'<div class="heat"><b>'+spots[q].name+'</b><span>'+(s.splits[i]?seconds(s.splits[i])+paceText(s,i):'Missed')+'</span></div>').join('')+
    '<p class="directions">'+(won?'Best · '+seconds(data.routes[id])+' '+unlock:r.tip)+'</p>'+
    '<button class="btn primary" data-do="takeRoute" data-id="'+id+'">Retry route</button>'+button('hub','All lines')
}
