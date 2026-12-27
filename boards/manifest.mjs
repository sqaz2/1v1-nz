// Ferry Heights menus and the live trick coach. All words come from the
// course definitions. No user or challenge strings go into the markup.
import {stamps,currentStamp,crossingGuide,pinRoute} from './heights.mjs'
import {has} from './breakwater.mjs'
import {races,lanes,canEnter,rivalRun,wonCount,countBits} from './sailing.mjs'

const actions={
  kick:['Tap right in the air for a kickflip.','Press X in the air for a kickflip.'],
  switch:['Swipe right on the rail. Stay on for 6 m.','Press X on the rail. Stay on for 6 m.'],
  spin:['Swipe sideways in the air, then tap right.','Spin, then press X in the air.'],
  grab:['Hold right in the air for a grab.','Hold jump in the air for a grab.'],
  exit:['Grind 4 m. Tap right to jump, tap again for style.','Grind 4 m. Jump off, then press X.'],
  double:['Tap right twice in the air.','Press X twice in the air.'],
  flip:['Swipe up in the air. Lift and hold right.','Flip, then hold jump for a grab.'],
  styleGrab:['Tap right in the air, then hold right.','Press X in the air, then hold jump.']
}
const cue=(o,touch)=>actions[o.task][touch?0:1]
const sec=n=>(n/90).toFixed(2)+' s'
const split=(n,t)=>n===t?'Level':sec(Math.abs(n-t))+(n<t?' ahead':' behind')
const row=(label,value,style='')=>'<div class="heat '+style+'"><b>'+label+'</b><span>'+value+'</span></div>'
const header=(k,t)=>'<small>'+k+'</small><h2 id="dialogTitle">'+t+'</h2>'
const action=(name,i,label,primary=false)=>'<button data-do="'+name+'" data-id="'+i+'" class="btn'+(primary?' primary':'')+'">'+label+'</button>'
const option=(name,i,title,detail,check=false)=>'<button class="spotRow'+(check?' checked':'')+'" data-do="'+name+'" data-id="'+i+'"><b>'+title+'</b><span>'+detail+'</span></button>'
const band=(name,detail)=>'<div class="contract"><strong>'+name+'</strong><small>'+detail+'</small></div>'
const next=data=>races.find(r=>r.final&&canEnter(data,r.id)&&!data.wins[r.id])||races.find(r=>canEnter(data,r.id)&&!data.wins[r.id])
export function portLink(data){
  const q=wonCount(data),f=wonCount(data,true)
  return '<button class="portLink" data-do="sailing"><b>Last Sailing</b><span>Ferry Heights · '+(f||q===3?f+' / 3 finals':q+' / 3 qualifiers')+'  ›</span></button>'
}
export function sailingBoard(data,button){
  const n=next(data),q=wonCount(data),f=wonCount(data,true)
  return '<div class="poster portPoster">'+header('Ferry Heights   /   Sponsor series','Last Sailing')+'</div>'+
    '<p>Beat the blue rider through two lines to qualify. Win on two routes to open their four-line finals. Each victory is saved.</p>'+
    (n?action('raceBrief',n.id,(n.side?'Cross-town':n.final?'Final':'Qualify')+' · '+n.name,true):button('portScore','Ride Ferry Heights',true))+
    '<div class="portPair">'+button('portScore','Score run')+button('portFree','Explore')+'</div>'+
    [false,true].map(final=>band((final?'Finals':'Qualifiers')+' · '+(final?f:q)+' / 3',final?'Afterdeck + Skipper':'Pilot kit')+
      races.filter(r=>!r.side&&r.final===final).map(r=>{
        const win=data.wins[r.id]
        return canEnter(data,r.id)?option('raceBrief',r.id,(win?'✓ ':'')+r.name,win?sec(win.at(-1)):'vs '+r.rival+'  ›',!!win):
          row(r.name,q<2?'Win two qualifiers':'Qualify here')
      }).join('')).join('')+
    band('Cross-town races','Beacon kit')+
    races.filter(r=>r.side).map(r=>{
      const win=data.wins[r.id]
      return canEnter(data,r.id)?option('raceBrief',r.id,(win?'✓ ':'')+r.name,win?sec(win.at(-1)):'vs '+r.rival+'  ›',!!win):row(r.name,'Win a final')
    }).join('')+
    band('Ferry lines · '+countBits(data.mask)+' / 12','Signal kit')+
    '<p>Keep new lines by winning a race or finishing a score run. Explore gives you unlimited time. Pause to pin a line.</p>'+
    lanes.map(l=>row(l.name,l.order.filter(i=>has(data.mask,i)).length+' / 4')).join('')+
    button('drills','Practise a single line')+
    button('hub','Breakwater')+button('home','Main menu')
}
export function drillList(data,button){
  return header('Ferry Heights  /  Practice','Pick a line')+
    '<p>Start just before the obstacle. Try as often as you like. Only victories and score runs count towards the Signal kit.</p>'+
    lanes.map(l=>band(l.name,'')+l.order.map(i=>option('drill',i,stamps[i].name,has(data.mask,i)?'Saved · Ride ›':'Ride ›')).join('')).join('')+
    button('sailing','Last Sailing')
}
export function drillResult(s,touch,button){
  const {id,fromRace}=s.session,o=stamps[id],ok=s.port.splits.length===1&&!s.crashes
  const race=races[fromRace],lane=race||lanes.find(l=>l.order.includes(id))
  const nextID=lane.order[lane.order.indexOf(id)+1]
  return header('Practice  /  '+o.name,ok?'Line landed':s.crashes?'Wipeout':'Line missed')+
    '<p>'+(ok?'Clean landing in '+sec(s.tick)+'. Take it into a race or score run.':cue(o,touch))+'</p>'+
    (!ok?button('restart','Try again',true):'')+
    (race?action('takeRace',race.id,'Race '+race.rival+' again',ok):'')+
    (ok&&!race&&nextID!==undefined?action('drill',nextID,'Next · '+stamps[nextID].name,true):'')+
    (ok?button('restart','Ride it again',!race&&nextID===undefined):'')+
    button('drills','Pick a line')+button('sailing','Last Sailing')
}
export function raceBrief(data,id,touch,button){
  const r=races[id],pace=rivalRun(id),best=data.wins[id]
  return header((r.side?'Cross-town':r.final?'Final':'Qualifier')+' / Beat '+r.rival+' · '+sec(pace.tick),r.name)+
    '<p>'+r.tip+' '+(r.final||r.side?(touch?'Swipe up and hold on the right before the first obstacle to boost.':'Boost on the approach to get ahead.'):'Let the ramp launch you. A wipeout or a missed line ends the run.')+'</p>'+
    '<div class="raceCard">'+r.order.map((i,j)=>'<div><i>0'+(j+1)+'</i><span><b>'+stamps[i].name+'</b>'+cue(stamps[i],touch)+'</span></div>').join('')+'</div>'+
    (best?row('Your best',sec(best.at(-1))):'')+
    action('takeRace',id,'Race '+r.rival,true)+action('scout',id,r.side?'Practise the turn':'Practise this route')+button('sailing','Last Sailing')
}
export function portList(s,data){
  return band('Ferry lines','Tap to pin')+lanes.map(l=>band(l.name,'')+l.order.map(i=>
    option('pinPort',i,stamps[i].name,has(s.port.mask,i)?'Landed':has(data.mask,i)?'Saved · Pin':'Pin ›',has(s.port.mask,i))
  ).join('')).join('')
}
export function portTracker(s,touch){
  const p=s.port,o=currentStamp(s)
  if(!o)return ['All lines landed','Keep the chain going.']
  const target=pinRoute(s)||o
  const d=Math.hypot(target.x-s.x,target.z-s.z),a=Math.atan2(target.x-s.x,target.z-s.z)-s.heading
  const angle=Math.atan2(Math.sin(a),Math.cos(a))
  const arrow=Math.abs(angle)>2.35?'↶':angle>.32?'→':angle<-.32?'←':'↑'
  const turn=crossingGuide(s)
  if(turn)return [turn.label+'  '+Math.round(Math.hypot(turn.x-s.x,turn.z-s.z))+' m',turn.tip]
  if(target!==o)return [o.name+'  '+arrow+' '+Math.round(d+target.cost)+' m','Follow the dotted line. Next turn in '+Math.round(d)+' m.']
  let title=o.name+'  '+arrow+' '+Math.round(d)+' m',tip=cue(o,touch)
  if(s.rail&&s.rail.spot===10+o.id&&o.task==='exit'){
    title=s.railDist-s.railEntry<4?'Hold the grind':'Jump now'
    tip=touch?'Tap right, then tap again in the air.':'Jump off, then press X.'
  }else if(s.rail&&o.task==='switch'&&(s.rail.spot===10+o.id||o.source!==undefined&&s.rail.spot===o.source)){
    const remain=s.railStyle?6-s.railDist+s.railStyleStart:6
    title=!s.railStyle?'Switch now':remain>0?'Hold '+Math.ceil(remain)+' m':'Ride it out'
    if(s.railStyle)tip='Keep the dot centred until the rail ends.'
  }else if(s.air&&(s.takeoff?.spot===(o.source??10+o.id)||s.exitTrick&&o.task==='exit')){
    title=o.name
    if(o.task==='spin'&&(s.turn?.type==='spin'||s.tricks.includes('spin')))tip=touch?'Tap right as the spin finishes.':'Press X as the spin finishes.'
  }
  return [title,tip]
}
export function raceStatus(s){
  const {order,splits,rival}=s.port,j=splits.length-1
  const last=j<0?'Beat '+sec(rival.tick):split(splits[j],rival.splits[j])
  return splits.length+' / '+order.length+' · '+last
}
export function raceResult(s,data,result,reward,touch,button){
  const {order,splits,rival}=s.port,r=races[s.session.id],n=next(data)
  const {won,complete,record}=result,missed=currentStamp(s)
  const title=won?r.side?'Race won':r.final?'Final won':'Qualified':s.crashes?'Wipeout':complete?s.tick===rival.tick?'Dead heat':'Edged out':'Line missed'
  const tip=won?(record?'New best · '+sec(s.tick)+'. ':'')+(reward||'Race another line or improve your time.'):
    missed?(crossingGuide(s)?.tip||missed.name+' · '+cue(missed,touch)):touch?'Swipe up and hold on the right to boost between tricks.':'Use boost between tricks to beat '+r.rival+'.'
  return header(r.name+' / '+r.rival+' · '+sec(rival.tick),title)+
    order.map((q,i)=>row(stamps[q].name,splits[i]?split(splits[i],rival.splits[i]):'—')).join('')+
    '<p class="directions">'+tip+'</p>'+
    (won&&n?action('raceBrief',n.id,(n.side?'Cross-town':n.final?'Final':'Next')+' · '+n.name,true):'')+
    action('takeRace',r.id,'Retry here',!won||!n)+(missed?action('practiseMiss',missed.id,'Practise '+missed.name):'')+
    (!won?action('scout',r.id,r.side?'Practise the turn':'Practise this route'):'')+
    button('sailing','Last Sailing')+button('home','Main menu')
}
