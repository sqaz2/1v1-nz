import {restorePaint,savePaint} from './contact.mjs'
import {RunLog,decode,tag} from './runlog.mjs'
import {Review,copyRun,download} from './review.mjs'
import {LandingAssist,request,roomFor} from './forgiving.mjs'
import {sidePop} from './ramps.mjs'
import {between,remember} from './presentation.mjs'
import {heightsID,stamps} from './heights.mjs'
import {races,canEnter,logPort,postRace} from './sailing.mjs'
import {sailingBoard,raceBrief,portList,portTracker,raceStatus,raceResult,drillList,drillResult} from './manifest.mjs'
import {districtID,spots,has,targetSpot} from './breakwater.mjs'
import {routes,postRoute,cups,beginSession,sessionOver,sign,postHeat} from './circuit.mjs'
import {paceText,routeResult,routeBrief,brief,spotResult,cupBoard,heatResult,sponsorBoard,routeList,trackerText} from './office.mjs'
import {dailyRival,dailyWin,dailyTarget,utcDay} from './daily.mjs'
import {mount} from './shell.mjs'
import {bankGoals, completed, goalCount, progress, requirement, tasks} from './career.mjs'
import {Tape, compare, replay, rule, resultLabel, snapshot, split, isBoard, rulesFor} from './duel.mjs'
import {key,readProfile,writeProfile} from './profile.mjs'
import {Gestures,Zones} from './gestures.mjs'
import {sports,moves,turnLabels,railStyles} from './sports.mjs'
import {skyFor} from './town.mjs'
import {tour,endRide,create,suits,advance,step,clock,clip,airtime,value,badges,ordinal} from './tour.mjs'
import {View} from './render.mjs'
import {mountain,panorama} from './scenery.mjs'
import {rider} from './rider.mjs'
import {audio,cue,play,reaction,quip,warmReel,reelVoice,endVoice} from './sound.mjs'
import {RareFall,demoInput,duration,headline,reelFrame} from './blooper.mjs'
import {canBrace} from './spills.mjs'
import {TrickAssist} from './assist.mjs'
import {TouchDeck} from './deck.mjs'
mount()
const $=id=>document.getElementById(id), all=s=>[...document.querySelectorAll(s)]
const glyphs={
 daily:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 2v6m10-6v6M3 11h18m-12 5 2 2 4-4"/>',
 duel:'<path d="M2 18 8 6l4 8 4-8 6 12H2ZM5 13h5m4 0h5"/>',
 infinity:'<path d="M12 12C9 7 7.5 6.5 6 6.5a5.5 5.5 0 1 0 0 11c3 0 4.5-3 6-5.5C15 7 16 6.5 18 6.5a5.5 5.5 0 1 1 0 11c-3 0-4.5-3-6-5.5"/>',
 style:'<path d="m12 2 3.1 6.4 7 .9-5 5 1.2 7-6.3-3.4-6.3 3.4 1.2-7-5-5 7-.9z"/>',
 help:'<circle cx="12" cy="12" r="9.6"/><path d="M9 9a3 3 0 1 1 4.4 2.6q-1.5.9-1.5 2.4M12 17h.01"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM15.5 9q2.6 3 0 6M18 5.7q6.3 6.3 0 12.6"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
 full:'<path d="M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4"/>',
 exit:'<path d="M4 8h4V4m8 0v4h4M4 16h4v4m12-4h-4v4"/>',
 play:'<path d="M6 3.8 20.2 12 6 20.2z" fill="currentColor"/>',
 map:'<path d="m2.5 5 6-2 7 2 6-2v16l-6 2-7-2-6 2zM8.5 3v16m7-14v16"/>',
 hanger:'<path d="M9.2 6a2.8 2.8 0 1 1 4.1 2.5q-1.3.6-1.3 2.5L2.8 17a1.2 1.2 0 0 0 .6 2.3h17.2a1.2 1.2 0 0 0 .6-2.3L12 11"/>',
 medal:'<path d="m9 11-5-9h5l3 5 3-5h5l-5 9"/><circle cx="12" cy="16" r="6"/><circle cx="12" cy="16" r="1.5" fill="currentColor"/>',
 flag:'<path d="M4 22V3m0 1c6-4 9 4 16 0v10c-7 4-10-4-16-1"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>',
 check:'<path d="m4 13 5 5L21 6"/>',
 pause:'<path d="M7.5 5h2v14h-2zm7 0h2v14h-2z" fill="currentColor"/>',
 x:'<path d="m6 6 12 12M18 6 6 18"/>',
 bolt:'<path d="M14 2 4 14h7l-1 8 10-12h-7z" fill="currentColor"/>',
 left:'<path stroke-width="3" d="m15 5-7 7 7 7"/>',
 right:'<path stroke-width="3" d="m9 5 7 7-7 7"/>',
 jump:'<path d="M3 20h18M12 16V4m-6 6 6-6 6 6"/>',
 rotate:'<path d="M4 10a8 8 0 1 1 1 7m-1-7V4m0 6h6"/>',
 ghost:'<path d="M4 21V10a8 8 0 0 1 16 0v11l-4-3-4 3-4-3zM9 10v1m6-1v1"/>'
}
for(let sport of sports)glyphs[sport.id]=sport.icon
const icon=(k,cls='')=>'<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+glyphs[k]+'</svg>'
all('[data-icon]').forEach(b=>b.innerHTML=icon(b.dataset.icon))
let storage
try{storage=window.localStorage}catch{}
let raw=null
try{raw=storage?.getItem(key)}catch{}
let save=readProfile(raw,matchMedia('(prefers-reduced-motion:reduce)').matches)
const query=new URLSearchParams(location.search)
const forcedSport=document.documentElement.dataset.sport||query.get('sport')
if(sports.some(s=>s.id===forcedSport)){
  save.course=save.lastCourse[forcedSport]??tour.find(c=>c.gear===forcedSport).id
}
const entryCourse=Number(query.get('course'))
if(query.has('course')&&Number.isInteger(entryCourse)&&tour[entryCourse]&&(!forcedSport||tour[entryCourse].gear===forcedSport))save.course=entryCourse
let storageAlert=''
function persist(){
  const status=writeProfile(storage,save)
  if(status!=='saved'&&status!==storageAlert)notify(status==='session'?'Progress will last for this session only.':'Progress saved. Ghosts need more storage.')
  storageAlert=status
}
let msgTimer
function notify(t){$('notice').textContent=t;clearTimeout(msgTimer);msgTimer=setTimeout(()=>$('notice').textContent='',2700)}
let view=new View($('slope')),state='home',under='home',s,selected=save.course,kit=save.suit
view.graphics=save.graphics;view.studio.rider=save.rider
view.studio.prepare(tour[selected].gear)
let time=0,delta=0,lag=0,prev=performance.now(),count=0,feedUntil=0,coachUntil=0,currentPad=null
let sceneAngle=.46,touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0
let pressed=new Set(),edge={},pad={},lastPad={},ghost=null
const glide=new Gestures(),zones=new Zones()
let controlsTouch=glide,opponent=null,tape=null,remote=false
let goalMask=0
let wasAir=false,wasRail=false,hintsActive=false,previousFrame
const assist=new TrickAssist()
const landings=new LandingAssist()
const rare=new RareFall()
let log,review,returnPage,autoPressed=false,slow=false
function layout(){
  return Number(touch&&save.buttons&&!currentPad)+2*Number(easy())+4*Number(save.landings)+8*Number(slow)
}
function beginLog(){
  log=s?.trucks&&save.replays?new RunLog(s,layout()):null
}
let cut=null,protectedUntil=0,protectedMove='',steeringAxis=0
function easy(){return !!(s?.trucks&&save.guided&&save.buttons)}
function ready(role){
  if(state!=='run'||cut||!s?.dynamics||s.fall)return false
  return !count||easy()&&['steer','boost','brake','manual'].includes(role)
}
const deck=new TouchDeck($('deckKeys'),ready,()=>{
  hintsActive=false;$('hints').hidden=true;coach('',0)
})
const total=()=>tour.filter(c=>save.records[c.id]?.medal).length
const sportOf=()=>sports.find(sp=>sp.id===tour[selected].gear)
const group=()=>tour.filter(c=>c.gear===tour[selected].gear)
let travelMemory=save.lastCourse||{}
function bindSports(){
  view.studio.prepare(tour[selected].gear)
  const sp=sportOf(),town=tour[selected].town
  $('stage').dataset.sport=sp.id
  $('hubLink').lastChild.textContent=town?'Breakwater':'Summit Cup'
  $('classic').hidden=sp.id!=='snow'||state!=='home'
  const path=sp.id==='snow'?'/frostline/':'/streetline/'
  if(location.pathname!==path)history.replaceState(null,'',path)
  $('art').style.backgroundImage='url('+sp.art+'.webp)'
  const title=document.querySelector('h1 img')
  title.src=(sp.id==='snow'?'title':sp.id)+'.svg';title.alt=sp.title
  for(let el of all('.sports:not(#crew)')){
    if(!el.children.length)el.innerHTML=sports.map((v,j)=>'<button data-do="sport" title="'+v.name+'" data-id="'+j+'">'+icon(v.id)+'<span>'+v.label+'</span></button>').join('')
    for(let button of el.children)button.setAttribute('aria-pressed',sp===sports[Number(button.dataset.id)])
  }
  const boards=isBoard(tour[selected])
  all('.freeride').forEach(b=>{
    b.hidden=!town&&!boards
    if(!b.hidden)b.lastChild.textContent=town?'Free ride':'Practice'
  })
  const won=save.daily[sp.id]===utcDay()
  $('dailyIcon').innerHTML=icon(won?'check':'daily')
  $('dailyIcon').parentElement.classList.toggle('won',won)
  $('taskCount').textContent=boards?goalCount(save,sp.id)+' / '+group().length*3+' goals':''
  $('stage').classList.toggle('boardSport',boards)
  document.title=sp.title+' · '+sp.name+' | 1v1.nz'
  all('#home .primary,#courses .primary').forEach(el=>el.childNodes[1].textContent=town?'Score run':'Drop in')
  $('courses').classList.toggle('nine',group().length>=9)
}
function selectSport(i){
  const gear=sports[i].id,id=travelMemory[gear]
  selected=save.course=tour[id]?.gear===gear?id:tour.findIndex(c=>c.gear===gear)
  persist();show(state)
}
function soundIcon(){
  $('sound').innerHTML=icon(save.sound?'sound':'muted')
  $('sound').setAttribute('aria-label',save.sound?'Mute sound':'Enable sound')
}
soundIcon()
if(!document.fullscreenEnabled)$('full').hidden=true
document.addEventListener('fullscreenchange',()=>{
  $('full').innerHTML=icon(document.fullscreenElement?'exit':'full')
  $('full').setAttribute('aria-label',document.fullscreenElement?'Exit full screen':'Full screen')
})
function reset(){
  if(log&&s)log.release(s.tick)
  deck.reset();assist.reset();landings.reset();steeringAxis=0;$('thumb').hidden=true
  pressed.clear();controlsTouch.reset();edge={}
  $('hints').hidden=true;hintsActive=false
}
function show(page){
  if(page!=='run'&&cut)clearCut()
  state=page;reset();document.activeElement?.blur()
  let run=page==='run'
  for(let p of ['home','courses','locker'])$(p).hidden=page!==p
  $('top').hidden=$('art').hidden=run
  $('slope').hidden=$('race').hidden=!run
  $('modal').hidden=true
  for(let e of [$('top'),$('home'),$('courses'),$('locker'),$('race')])e.inert=false
  if(!run){log=null;bindSports();opponent=null;remote=false;tape=null}
  if(page==='home'){
    $('trailName').innerHTML=tour[selected].name+'<span class="trailDiscipline"> <em>/</em> '+tour[selected].sport+'</span>'
    $('total').textContent=total()+' / '+tour.length
  }
  if(page==='courses'){cards();$('courses').scrollTop=0}
  if(page==='locker'){kit=save.suit;sceneAngle=.42;locker();$('locker').scrollTop=0}
}
function cardArt(){
  all('.card canvas').forEach(cv=>{
    let g=cv.getContext('2d'),i=+cv.parentElement.dataset.id,c=tour[i],pic=c.town?skyFor(c):panorama(i,true)
    if(c.town){
      const still=new Image()
      still.onload=()=>g.drawImage(still,0,0,cv.width,cv.height)
      still.src='parks/'+i+'.webp'
    }
    if(!pic)return
    let w=c.town?890:840,h=c.town?453:450,x=[0,987,515,1141,72,478,84,1021,241,552,122,866,440,17,967][i]??480
    const scale=c.town?1:pic.width/mountain.naturalWidth
    g.drawImage(pic,x*scale,(c.town?25:84)*scale,w*scale,h*scale,0,0,cv.width,cv.height)
  })
}
mountain.addEventListener('load',()=>{if(state==='courses')cardArt()})
function cards(){
  $('cards').innerHTML=group().map(c=>{
    let i=c.id
    let m=save.records[i]?.medal
    const goals=completed(save,c)
    const dots=goals.length?'<span class="dots" aria-label="'+goals.filter(g=>g.done).length+' of 3 goals">'+goals.map(g=>'<i class="'+(g.done?'done':'')+'"></i>').join('')+'</span>':''
    return '<button class="card" data-do="choose" data-id="'+i+'"><canvas width="512" height="260"></canvas><span class="tag">'+c.level+'</span>'+(m?'<span class="win" aria-label="'+badges[m]+'">'+icon('medal','m'+m)+'</span>':'')+'<strong>'+c.name+'</strong><small>'+c.sport+' · '+(c.town?c.limit+'s':c.len+'&nbsp;m')+'</small>'+dots+'</button>'
  }).join('')
  $('tourStatus').textContent=total()===tour.length?'Tour complete':total()+' / '+tour.length+' medals'
  cardArt();choose(selected)
}
function choose(i){
  selected=save.course=i;travelMemory[tour[i].gear]=i;save.lastCourse=travelMemory;persist()
  let c=tour[i],best=save.records[i]
  all('.card').forEach((b,j)=>b.setAttribute('aria-pressed',i===Number(b.dataset.id)))
  $('briefTitle').textContent=c.name+(best?'  /  Best '+(c.kind==='race'?clock(best.time):value(c,best.mark)):'')
  const touchTips={
    0:'Race three riders. Hold the right side to boost and ride the lime strips to refill.',
    2:'Ramps launch you. Swipe across the right side to spin or up to flip. Connect tricks and rails.',
    5:'Stack rotations on big kickers. Hold the right side in the air to grab. Finish before touchdown.',

  }
  $('tip').textContent=(touch&&!usingZones(c)&&touchTips[i])||c.tip
  $('targets').innerHTML=goalList(c)
  $('goals').innerHTML=c.goal.map((v,j)=>'<span title="'+badges[j+1]+'">'+icon('medal','m'+(j+1))+value(c,v)+'</span>').join('')
  $('ghost').hidden=!best?.trace
  $('ghost').classList.toggle('on',save.ghost)
  $('ghost').setAttribute('aria-pressed',save.ghost)
  $('ghost').innerHTML=icon('ghost')+'Ghost '+(save.ghost?'on':'off')
}
function locker(){
  $('crew').hidden=tour[selected].gear!=='skate'||save.graphics==='classic'
  for(let b of all('#crew button'))b.setAttribute('aria-pressed',+b.dataset.id===save.rider)
  $('rack').innerHTML=suits.map(([name,color],i)=>'<button class="swatch" data-do="kit" style="--jacket:'+color+'" aria-label="'+name+'" data-id="'+i+'">'+(!requirement(save,i).open?icon('lock'):i===save.suit?icon('check'):'')+'</button>').join('')
  selectKit(kit)
}
function selectKit(i){
  kit=i
  const {open:available,label}=requirement(save,i)
  all('.swatch').forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
  $('kit').textContent=suits[i][0]
  $('kitReq').textContent=available?'Drag the rider to rotate.':label
  $('equip').disabled=!available||i===save.suit
  $('equip').textContent=!available?'Locked':i===save.suit?'Equipped':'Equip'
}
let drag=null
$('model').onpointerdown=e=>{drag=e.clientX;e.target.setPointerCapture(e.pointerId)}
$('model').onpointermove=e=>{if(drag!==null){sceneAngle+=(e.clientX-drag)*.018;drag=e.clientX}}
$('model').onlostpointercapture=()=>drag=null
function drawLocker(){
  let cv=$('model'),g=cv.getContext('2d'),w=cv.clientWidth*1.6,h=cv.clientHeight*1.6
  if(!w||!h)return
  if(cv.width!==Math.floor(w)||cv.height!==Math.floor(h)){cv.width=w;cv.height=h}
  let scale=Math.min(w*.43,h*.45)
  g.clearRect(0,0,w,h);g.fillStyle='#0610208a';g.beginPath()
  g.ellipse(w/2,h/2+scale*.89,scale*.98,scale*.13,0,0,Math.PI*2);g.fill()
  if(!save.reduced&&drag===null)sceneAngle+=delta*.43
  if(save.graphics!=='classic'&&view.studio.model(g,w,h,tour[selected].gear,kit,sceneAngle))return
  rider(g,w/2,h/2+scale*.87,scale,{gear:tour[selected].gear},kit,time*.42,sceneAngle)
}
function dialog(page,html){
  if(page==='result'&&canWatch())html+=reviewButton()
  reset();state=page
  $('modal').hidden=false;$('box').innerHTML=html;$('box').scrollTop=0
  for(let e of [$('top'),$('home'),$('courses'),$('locker'),$('race')])e.inert=true
  $('box').querySelector('.primary')?.focus({preventScroll:true})
  play(null,false)
}
const button=(action,text,on=false)=>'<button class="btn '+(on?'primary':'')+'" data-do="'+action+'">'+text+'</button>'
const closeBtn='<button class="close" aria-label="Close" data-do="back">'+icon('x')+'</button>'
const touchGuide=guided=>`<div class="thumbGuide">
  <div class="comboTip"><b>Auto</b><span>Tap for a combo. Hold through a ramp for longer tricks. Steer to change the move.</span></div>
  <div class="swipeChart">
    <b>Right half</b><b>Ground</b><b>In air</b>
    <strong>Tap</strong><span>Jump</span><span>Style</span>
    <strong>↔ Swipe</strong><span>180°</span><span>Spin</span>
    <strong>↑ Up</strong><span>Boost</span><span>Flip</span>
    <strong>↓ Down</strong><span>Brake</span><span>Grab</span>
  </div>
  <p><b>Left half</b> · Drag to steer. ${guided?'Lift to go straight. Hold Manual to balance.':'Hold low to balance.'} Swipe above the buttons.</p>
</div>`
function guide(){
  under=state
  const c=under==='pause'?s.c:tour[selected],gear=c.gear,ms=moves[gear],manual=turnLabels[gear]
  const hold='grab'
  let rows=[
    ['Steer','Drag anywhere on the left half. The farther you drag, the sharper the turn. Lift to straighten.'],
    [manual,'Press and hold the lower left. Make small sideways corrections to centre the dot. Release to score or drag farther to steer.'],
    ['Jump','Tap the right half. Ramps launch you automatically.'],
    ['Speed','On the ground, hold on the right or swipe up and hold to boost. Swipe down and hold to brake.'],
    ['Style','Tap the right half in the air for '+ms[0][0]+'. Steer left for '+ms[1][0]+' or right for '+ms[2][0]+'.'],
    ['Air','Swipe sideways on the right to spin, swipe up to flip, or hold to '+hold+'. Finish before touchdown.']
  ]
  if(c.town)rows.push(['Town','Swipe sideways on the right while grounded to turn back. Find five gold stars. Orange marks rails and grey marks ramps.'],['Sessions','Score runs earn medals. Free ride has no timer and saves no results. End it from Pause.'])
  if(c.town&&!(under==='pause'&&!s?.flow))rows.push(
    ['Carve','Steer while braking to slide into a tight turn. Let go of the brake to roll out.'],
    ['Ollie','Tap jump near the top of a ramp for more lift. Tap just before landing to pop again. Steer as you jump off a rail to pick your exit.'],
    ['Revert','Turn back just after landing a trick to add a revert to the chain. Swipe sideways on the right or press R or Y.'],
    ['Double style','Tap twice during a big jump. Steer to choose a varial kickflip, inward heel or 360 shove-it. On keyboard use X twice.']
  )
  if(c.town&&(under!=='pause'||s?.contact))rows.push(
    ['Wall stamp','Ride into a wall at speed to paint Call Me Daddy. Steer to pick the exit. Jump into the wall to kick away. A new section adds 320 base points.'],
    ['Rail exit','Tap jump to pop off a grind. Ride off the end for a smaller hop. Line up with the rail or jump over it from the side.']
  )
  if(c.map>=10)rows.push(['Lip stall','Swipe down to brake just before you reach the upper edge of a bank. Jump to pop out, or let the board roll back in.'])
  if(c.map===14)rows.push(['Last Sailing','Open Breakwater to race five rivals. Earn two qualifying wins to open the finals. Pause a free ride or score run to pin a line.'])
  if(c.map===13)rows.push(['Breakwater','Gold diamonds mark line starts. Keep to the middle strip to avoid traffic. Pause to pin the next line. Finish a score run to keep cleared lines, or start at a spot from the main menu.'])
  if(c.map===10)rows.push(['Coping','Jump while climbing the pool wall for high air. Hold lower left or X on approach or descent to catch the rim. Tap jump to drop in. Boost up the wall to roll over the lip.'])
  if(c.kind==='park')rows.push(
    ['Rails','Line up a rail or log. Swipe on the right half toward the left for '+railStyles[gear][0]+' or right for '+railStyles[gear][1]+'. Ride 2 m to score or tap to jump off.'],
    ['Bonuses','Link two rails within 3.6 seconds for a transfer. Land all three style moves in one run for 1,000 extra points.']
  )
  rows.push(['Tour','Medals unlock rider kits. Beat your best run by following your ghost.'])
  const keys=['Keyboard','A / D to steer, S to brake and Shift to boost. Space to jump or spin, W to flip, hold Space to '+hold+'. Tap X for style or hold X to balance.'+(c.town?' R turns you around.':'')]
  if(usingZones(c)){
    rows.splice(0,6,['Steer','Drag on the lower left. Up boosts and down brakes.'],['Jump','Tap the bottom right. Slide up to flip or grab. Start steering in the air to spin.'],['Style','Switch off sliding zones below to use the full-screen gesture tricks and balance controls.'])
  }
  if(isBoard(c))rows.push(['1v1 duel','Pass the device or copy a challenge link after a run. The blue ghost replays the first rider. '+rule(c)],['Career','Finish solo runs to keep goals and earn special kits. Jump off after grinding 2 m and land a trick for a rail exit bonus.'])
  if(touch)rows.push(keys)
  else rows.unshift(keys)
  const modern=c.town&&(under!=='pause'||s?.dynamics)
  if(modern){
    rows.unshift(
      ['Auto tricks','Try Auto on the way up a ramp for a kickflip, varial kickflip and grab. You can also tap midair. A manual trick takes over. Use C on a keyboard or LB on a gamepad.'],
      ['Two thumbs','Drag the steering bar, or press either arrow. Hold Boost or Brake on the ground. Turn and Boost change to Spin and Flip in the air. Hold Manual to balance or catch the pool rim.'],
      ['Wall exit','Steer left or right as the stamp appears. Brake for a longer hold. Jump becomes Kick on the wall. Tap it to launch.'],
      ['Brace','The rider reaches out automatically. Tap Brace in the first half second of a fall to shorten the slide. On keyboard press Space, on a gamepad press A.'],
      ['Hard hit','A square hit against the side of a rail or ramp at 60 km/h can throw you. Brake early, jump over it or turn to skim along the side.'],
      ['Jump button','Jump on the ground, Pop on a rail and Style in the air. Tap just before landing to jump again. Hold Grab in the air or Rim above the pool to catch the edge.']
    )
  }
  const ramps=modern&&(under!=='pause'||s.trucks)
  const guided=ramps&&save.guided&&save.buttons
  if(guided){
    rows=rows.filter(([k])=>k!==manual&&k!=='Two thumbs')
    rows.unshift(['Turning','Hold Left or Right to carve, or drag on the left side. Tap 180° to turn around. Press Manual to balance.'])
  }
  if(ramps)rows.push(['Show a run','Pause and tap Watch my run. Touch circles show where you pressed. Tap 1× for half speed. Copy the link or attach the text file in chat. The last 20 seconds stay in memory until you leave or restart.'])
  if(ramps&&save.landings)rows.unshift(['Landing assist','You land automatically. Let the wheels touch down. Dimmed tricks may be skipped if you tap too late. Tap Jump just before contact to pop again.'])
  if(ramps){
    rows.unshift(['Ramp sides','Jump about 3–4 m before the side at cruising speed. Aim along the orange ridge to grind it. Hold Manual as you jump for a wider catch. Land on the concrete to ride the slope.'])
    const jump=rows.find(row=>row[0]==='Jump')
    if(jump)jump[1]='Tap the right half. Ride up from the low end for automatic air. On the slope, jump again or roll off the side.'
  }
  if(currentPad)rows.unshift(['Gamepad','Stick to steer, A to jump or spin, B to flip, X for style, Y to turn back, RT to boost, LT to brake.'])
  dialog('guide',closeBtn+'<small>'+sportOf().name+'</small><h2 id="dialogTitle">How to ride</h2>'+
    (ramps&&under!=='pause'?button('controls','Try controls at 70% speed',true)+button('ramps','Try ramp practice'):'')+
    (modern?touchGuide(guided):'')+'<div class="guide">'+rows.map(([a,b])=>'<div><b>'+a+'</b><span>'+b+'</span></div>').join('')+'</div>'+
    checks()+(modern&&under!=='pause'?button('blooper','Watch blooper'):'')+button('back','Got it',true))
}
function checks(){
  const options=[['music','Music during runs'],['reduced','Reduce motion']]
  if(tour[selected].town)options.unshift(['buttons','Large touch controls'],['swipes','Show gesture tips'],['voices','Skater voices'],['bloopers','Rare wipeout scenes'],['blood','Cuts and blood streaks'])
  if(tour[selected].town&&($('race').hidden||s?.trucks)){
    options.unshift(['guided','Easy steering'],['landings','Landing assist'],['replays','Keep last 20 seconds in memory'])
  }
  if(tour[selected].gear==='snow')options.push(['zones','Use Frostline sliding touch zones'])
  const graphics='<label class="check graphics">Graphics<select aria-label="Graphics" data-option="graphics">'+
    [['auto','Auto'],['detail','Detail'],['speed','Speed'],['classic','Classic 2D']].map(([v,t])=>'<option value="'+v+'" '+(save.graphics===v?'selected':'')+'>'+t+'</option>').join('')+'</select></label>'
  return graphics+options.map(([k,t])=>'<label class="check"><input data-option="'+k+'" type="checkbox" '+(save[k]?'checked':'')+'>'+t+'</label>').join('')
}
document.addEventListener('change',e=>{let k=e.target.dataset.option;if(k){
  if(k==='graphics'){
    save.graphics=view.graphics=e.target.value;persist()
    if(s&&state==='pause')view.draw(s,time,save.suit,ghost,save.reduced)
    return
  }
  save[k]=e.target.checked;persist()
  if(log&&['guided','buttons','landings'].includes(k))log.note(s.tick,({guided:'Easy steering',buttons:'Buttons',landings:'Landing assist'})[k]+(save[k]?' on':' off'))
  if(k==='replays'&&s?.trucks){
    if(!save.replays)log=null
    else if(!$('race').hidden&&!log)beginLog()
    if(state==='pause'){state='run';pause()}
  }
  if(k==='blood'&&s?.dynamics){
    s.dynamics.blood=save.blood
    if(!save.blood)s.dynamics.tracks.length=0
    if(state==='pause')view.draw(s,time,save.suit,ghost,save.reduced)
  }
  if(k==='zones'){
    if(state==='guide'){if(under==='pause')setLayout(s.c);state=under;guide()}
    else if(s)setLayout(s.c)
  }
}})
function usingZones(c){return save.zones&&c.gear==='snow'}
function setLayout(c){
  controlsTouch.reset()
  controlsTouch=usingZones(c)?zones:glide
  controlsTouch.reset()
  $('zones').hidden=!usingZones(c)||!touch
}
function goalList(c,run=null,fresh=[]){
  const saved=completed(save,c)
  if(!saved.length)return ''
  const current=run?progress(run):[]
  return '<div class="goalList" aria-label="Career goals">'+saved.map(({done,label},i)=>{
    const g=current[i]
    const info=fresh.some(v=>v.i===i)?'New':done?'Done':g?.target>1?g.value+' / '+g.target:''
    return '<div class="goalLine'+(done?' done':'')+'"><i class="ring">'+(done?icon('check'):'')+'</i>'+label+(info?'<span>'+info+'</span>':'')+'</div>'
  }).join('')+'</div>'
}
function canWatch(){return !!(log&&s?.trucks&&s.tick>log.start&&!cut)}
function reviewButton(){
  return '<button class="btn watchRun" data-do="watchRun">Watch my run</button>'+
    '<p class="clipHint">Last '+Math.min(20,Math.ceil((s.tick-log.start)/90))+'s with touches. Only you see it until you share.</p>'
}
function watch(logData,shared=false){
  returnPage=shared?'home':state
  reset();play(null,false)
  state='review'
  $('modal').hidden=$('top').hidden=$('home').hidden=$('art').hidden=$('race').hidden=true
  $('slope').hidden=false
  review=new Review(logData,view,save.suit,save.reduced,shared)
}
function closeReview(clearLink=true){
  review=null;$('review').hidden=true;$('reviewSeek').oninput=null
  $('reviewLink').hidden=true;$('reviewLink').value=''
  if(returnPage==='home'){
    if(clearLink)history.replaceState(null,'',location.pathname)
    show('home')
  }else{
    state=returnPage
    $('race').hidden=$('modal').hidden=false
    view.resize();view.course(s);view.draw(s,time,save.suit,ghost,save.reduced)
    $('box').querySelector('[data-do=watchRun]')?.focus({preventScroll:true})
  }
}
function pause(){
  if(state!=='run')return
  if(cut)return dialog('pause','<small>Rare wipeout</small><h2 id="dialogTitle">Paused</h2>'+
    button('resume','Resume',true)+button('skip',cut.preview?'End replay':'Get up')+button('home','Main menu')+
    soundCheck()+checks())
  const practice=s.practice?button('ramps','Choose another line'):s.session?'':s.free?(s.c.town?button('endFree','End free ride'):''):!s.duel&&s.c.town?button('free','Start free ride'):''
  const paint=s.contact?.marks.length?'<p>Wall stamps in this park · '+s.contact.marks.length+'</p>':''
  const goals=paint+(s.free||s.duel?'':goalList(s.c,s))
  const lineup=s.port&&!s.session&&!s.duel?portList(s,save.circuit.sailing):s.lines&&!s.session&&!s.duel?routeList(s,save.circuit):''
  dialog('pause','<small>'+s.c.name+' / '+s.c.sport+'</small><h2 id="dialogTitle">Paused</h2>'+button('resume','Resume',true)+(canWatch()?reviewButton():'')+
    (s.trucks&&s.free&&!s.session?button('slow',slow?'Speed · 70%   /   Go full speed':'Speed · 100%   /   Slow down'):'')+practice+(s.port&&!s.duel?button('sailing','Last Sailing'):'')+button('restart',s.session?.kind==='spot'?'Retry here':'Restart')+button('guide','How to ride')+button('home','Main menu')+goals+'<label class="check"><input data-option="sound" type="checkbox" '+(save.sound?'checked':'')+' >Sound</label>'+checks()+lineup)
}
function resume(){
  audio(save.sound);soundIcon();show('run')
  if(cut){prev=performance.now();if(!cut.preview&&!save.bloopers)finishCut()}
  else if(count<=0&&!(s.practice&&!s.tick))count=.98
  view.resize()
}
function back(){
  if(state==='review')closeReview()
  else if(state==='run')pause()
  else if(state==='duelSetup'||state==='handoff')doAction('home')
  else if(state==='pause')resume()
  else if(state==='ramps'&&s?.practice&&!$('race').hidden){state='run';pause()}
  else if(state==='brief')doAction('hub')
  else if(state==='raceBrief'||state==='drills')doAction('sailing')
  else if(state==='sailing')doAction('hub')
  else if(state==='guide'){
    if(under==='pause'){state='run';pause()}
    else show(under)
  }else if(state!=='home')show('home')
}
function coach(text,seconds=2.8){
  $('coach').textContent=text;coachUntil=s.t+seconds
}
const soundCheck=()=>'<label class="check"><input data-option="sound" type="checkbox" '+(save.sound?'checked':'')+'>Sound</label>'
function controlPractice(){
  const steer=currentPad?'Use the left stick to turn. Press X in the air.':!touch?'Hold A or D to turn. Tap C for an automatic trick.':
    !save.buttons?'Drag on the left to turn. Tap the right side to jump.':
    (save.guided?'Hold Left or Right to turn.':'Drag on the left to turn.')+' Tap Auto once for a trick.'
  dialog('controls',closeBtn+'<small>'+tour[selected].name+' / Free ride</small><h2 id="dialogTitle">Try the controls</h2>'+
    '<p>'+steer+' The board rolls forward on its own.</p>'+
    '<p><b>You land automatically.</b> Let the board come down before starting the next jump.</p>'+
    button('learnRide','Practice at 70% speed',true)+button('free','Ride at full speed')+
    (save.replays?'<p>Something feel off? Tap <b>Pause → Watch my run</b>. Only you can see the last 20 seconds unless you share them.</p>':'')+checks())
}
function rampPractice(){
  dialog('ramps',closeBtn+'<small>Ross Plaza / Free ride</small><h2 id="dialogTitle">Ramp practice</h2>'+
    '<p>Pick a line. You’re already lined up at speed. Jump when ready, then steer to pick your exit.</p>'+
    button('tryCoping','Grind the orange ridge',true)+button('tryBank','Ride across the slope')+
    button('tryDiagonal','Roll over the crest')+
    '<p>Use Pause to restart or switch lines. Your saved park stays selected.</p>')
}
function tryLine(line){
  start(9,true,false,null,false,null,null,line)
}
function invite(){
  dialog('invite',closeBtn+'<small>Streetline / Bloopers</small><h2 id="dialogTitle">The Nutcracker</h2>'+
    '<p>One bad flip. Sixty seconds of regret. Skip whenever you like.</p>'+
    soundCheck()+'<label class="check"><input data-option="voices" type="checkbox" '+(save.voices?'checked':'')+'>Skater voices</label>'+
    button('watch','Play blooper',true)+button('home','Back to Streetline'))
}
function beginCut(preview=false){
  reset();play(null,false)
  cut={preview,age:preview?-1:0}
  if(preview){
    log=null
    s=create(9,true)
    s.dynamics.blood=save.blood
    count=0;show('run');view.resize();view.course(s)
    if(save.sound&&save.voices)warmReel()
  }
  lag=0;previousFrame=undefined
  setText('quote','');setText('skip',preview?'Skip replay':'Get up')
  setText('headline',headline(0));setText('reelTime','1:00')
  $('race').classList.add('cutaway');$('reel').hidden=false
  if(save.sound&&!preview)cue('rip',s)
}
function clearCut(){
  endVoice(s.dynamics.spill);cut=null
  $('race').classList.remove('cutaway');$('reel').hidden=true
  setText('quote','');reset()
}
function finishCut(){
  if(!cut)return
  const preview=cut.preview
  clearCut()
  if(preview){
    if(query.has('reel'))history.replaceState(null,'',location.pathname)
    show('home')
  }else{
    if(state!=='run')show('run')
    feedUntil=0;coachUntil=0
    view.draw(s,time,save.suit,ghost,save.reduced)
    updateHUD()
  }
}
function playCut(elapsed){
  if(cut.age<0){
    lag+=delta
    while(lag>=step){
      advance(s,demoInput(s.tick));lag-=step
      if(save.sound)for(const e of s.events)cue(e.kind,s,e.force)
      s.events.length=0
      const f=s.dynamics.spill
      if(f?.hit&&!canBrace(f)){
        cut.age=0;lag=0
        if(save.sound)cue('rip',s)
        break
      }
      if(s.t>5)return finishCut()
    }
    view.draw({...s,cutaway:{zoom:0}},time,save.suit,null,save.reduced)
    return
  }
  cut.age+=elapsed
  if(cut.age>=duration)return finishCut()
  const left=Math.ceil(duration-cut.age)
  setText('reelTime',left===60?'1:00':'0:'+String(left).padStart(2,'0'))
  setText('headline',headline(cut.age))
  setText('quote',reelVoice(cut,save.sound&&save.voices))
  view.draw(reelFrame(s,cut.age,save.reduced),time,save.suit,null,save.reduced)
}
function start(i=selected,free=false,duel=false,vs=null,fromLink=false,session=null,scout,practice,slowRide=false){
  previousFrame=undefined
  const legacy=duel&&vs?.legacy||false
  if(!practice){
    selected=save.course=i;travelMemory[tour[i].gear]=i;save.lastCourse=travelMemory;persist()
  }
  log=null;protectedUntil=0;protectedMove=''
  s=create(i,free,legacy)
  slow=!!(s.trucks&&free&&!duel&&!session&&slowRide)
  if(practice){
    s.practice=practice
    s.x=-8.1;s.v=9.5;s.heading=Math.PI/2-(practice==='tryDiagonal'?.4:0)
    s.z=practice==='tryBank'?-73.3:practice==='tryDiagonal'?-77.36:-75
  }
  s.duel=duel;restorePaint(s,storage);s.day=session?.day??utcDay()
  if(s.dynamics)s.dynamics.blood=save.blood
  setText('quote','')
  if(session)beginSession(s,session)
  if(s.port&&free&&!session&&races[scout]){
    const r=races[scout]
    s.x=r.x;s.z=r.side?7:r.z;s.port.pin=r.side?r.order.at(-1):r.order[0];s.port.scout=scout;s.port.side=r.side
  }
  if(session?.kind==='route')s.pace=save.circuit.pace[session.id]
  if(s.lines&&!s.session&&!s.duel&&!s.free)s.priorLines=save.circuit.mask
  $('tracker').hidden=!(s.lines&&!duel||session)
  $('race').classList.toggle('contractRun',!!session)
  if(isBoard(s.c))s.free=free
  opponent=vs;remote=fromLink
  tape=isBoard(s.c)&&!s.free?new Tape(i,legacy):null
  ghost=s.port?.rival?.trace||opponent?.trace||(!duel&&!s.free&&save.ghost?save.records[i]?.trace:null)
  setLayout(s.c)
  goalMask=save.goals?.[s.id]||0
  $('split').hidden=!duel
  $('race').classList.toggle('duel',duel)
  audio(save.sound);show('run')
  if(s.dynamics&&save.sound&&save.voices)reaction(s,true)
  if(s.dynamics&&save.bloopers&&save.sound&&save.voices)warmReel()
  view.resize();view.course(s);count=session?.kind==='spot'||s.port?.order?1.12:2.35;lag=0;feedUntil=0;wasAir=null
  $('course').textContent=session?.kind==='drill'?stamps[session.id].name:s.port?.rival?'vs '+s.port.rival.name:session?.kind==='cup'?'Heat '+(session.round+1)+' / 3':s.c.name
  $('race').classList.toggle('town',!!s.c.town)
  hintsActive=touch&&!currentPad&&!usingZones(s.c)&&!(s.dynamics&&save.buttons)
  $('hints').hidden=!hintsActive
  $('slope').setAttribute('aria-label',sportOf().name+' at '+s.c.name)
  $('balance').hidden=$('chain').hidden=true
  $('race').classList.toggle('sailing',!!s.port?.rival)
  $('discipline').textContent=s.port?.rival?'On clock':{gate:'Gates',race:'Place',park:'Score'}[s.c.kind]
  $('feed').hidden=true;$('air').hidden=true
  setText('event','');setText('extra','');setText('airtext','')
  $('race').classList.toggle('touch',touch)
  setText('shout',practice?'':'3')
  if(practice){
    count=0;hintsActive=false;$('hints').hidden=true
    coach(launchHint())
  }else if(session||s.lines&&!duel){coach('',0);hintsActive=false;$('hints').hidden=true}
  else if(s.duel)coach(opponent?'Beat '+resultLabel(opponent):rule(s.c),3)
  else if(s.c.map===10&&s.contact)coach(touch&&save.buttons&&s.dynamics?'Tap Auto up the wall. Hold Rim to grind.':touch?'Jump up the pool wall. Hold lower left to grind the rim.':'Jump up the wall. Hold X to grind the rim.',4)
  else if(s.c.map===10)coach(touch?'Hold lower left at the pool edge to grind. Tap right to pop out.':'Hold X at the pool edge to grind. Jump to pop out.',4)
  else if(s.c.map===11)coach(touch?'Swipe down on the right near the top of a wall to stall.':'Brake near the top of a wall to stall.',4)
  else if(s.c.map===12)coach('Jump up the banks. Look for stars on the high decks.',3)
  else if(touch)coach('',0)
  else if(currentPad)coach('Stick to steer   ·   A to jump   ·   X for style',3.5)
  else coach(s.c.kind==='race'?'A / D to steer   ·   Hold Shift to boost':s.c.kind==='gate'?'Follow the dotted line between the flags.':s.c.town?'Steer with A / D. Hit a ramp and press X.':'Ramps launch you. Space to spin, W to flip.',3.5)
  beginLog()
  updateHUD();view.draw(s,time,save.suit,null,save.reduced);cue('tick')
}
function results(){
  let best=save.records[selected],c=s.c,m=s.medal
  if(s.duel){duelResult();return}
  if(s.session){
    const scene=s.session,data=save.circuit
    if(scene.kind==='drill'){dialog('result',drillResult(s,touch&&!currentPad,button));return}
    const before=suits.map((_,i)=>requirement(save,i).open)
    const race=scene.kind==='sailing'?postRace(data.sailing,s):null
    const oldBest=data.best[scene.id]
    const marks=scene.kind==='cup'?postHeat(data,s):null
    const routed=scene.kind==='route'&&postRoute(data,s)
    if(scene.kind==='spot')sign(data,s,s.day)
    persist()
    const kits=suits.filter((_,i)=>!before[i]&&requirement(save,i).open).map(row=>row[0])
    const reward=kits.length?kits.join(' + ')+' unlocked in your locker.':''
    if(scene.kind==='sailing'){dialog('result',race?raceResult(s,data.sailing,race,reward,touch&&!currentPad,button):sailingBoard(data.sailing,button));return}
    if(scene.kind==='route'){dialog('result',routeResult(s,data,routed,reward,button));return}
    dialog('result',marks?heatResult(s,marks,reward,button):spotResult(spots[scene.id],data,s,oldBest,reward,touch&&!currentPad,button))
    return
  }
  if(s.free&&!s.c.town){
    dialog('result','<small>'+c.name+'</small><h2 id="dialogTitle">Practice complete</h2><p>'+clock(s.t)+' · '+value(c,s.mark)+'. Practice does not change your records.</p>'+button('start','Ride for medals',true)+button('free','Practice again')+button('courses','Courses'))
    return
  }
  if(s.free){
    const facts='<div class="results"><div><small>Time</small><b>'+clock(s.t)+'</b></div><div><small>Score</small><b>'+value(c,s.score)+'</b></div><div><small>Stars</small><b>'+s.stars+' / 5</b></div></div>'
    dialog('result','<small>'+c.name+'</small><h2 id="dialogTitle">Free ride</h2>'+facts+'<p>Practice session complete. Score runs earn medals.</p>'+button('start','Score run',true)+button('free','Free ride again')+(s.port?button('sailing','Last Sailing'):'')+button('home','Main menu'))
    return
  }
  const record=!best||(c.kind==='race'?(s.place<best.mark||(s.place===best.mark&&s.t<best.time)):
    (s.mark>best.mark||(s.mark===best.mark&&s.t<best.time)))
  let oldTotal=total()
  const before=suits.map((_,i)=>requirement(save,i).open)
  const fresh=bankGoals(save,s)
  const lines=sign(save.circuit,s,s.day)
  logPort(save.circuit.sailing,s)
  if(record){
    save.records[selected]={medal:m,time:s.t,mark:s.mark,trace:s.trace}
  }
  if(record||fresh.length||s.lines)persist()
  const rewards=suits.filter((_,i)=>!before[i]&&requirement(save,i).open).map(row=>row[0])
  let next=group()[group().findIndex(x=>x.id===selected)+1]?.id,complete=total()===tour.length
  let title=m?(oldTotal<tour.length&&complete?'Tour complete':badges[m]+' medal'):'Run complete'
  let hint=!m?'For bronze, '+(c.kind==='race'?'finish in the top three.':c.kind==='park'?'land '+value(c,c.goal[0])+'.':'clear '+c.goal[0]+' gates.'):
    ''
  if(lines.length)hint+=' New lines · '+lines.map(o=>o.name).join(', ')+'.'
  if(rewards.length)hint+=' '+rewards.join(' + ')+' kit unlocked.'
  let stats=[['Time',clock(s.t)],[{race:'Place',gate:'Gates',park:'Score'}[c.kind],value(c,s.mark)],[c.kind==='park'?'Best chain':'Wipeouts',c.kind==='park'?'×'+(s.maxCombo?1+.25*(s.maxCombo-1):0):s.crashes]]
  let lead='<small>'+c.name+' / '+c.sport+'</small><h2 class="m'+m+'" id="dialogTitle">'+(m?icon('medal'):'')+title+'</h2>'
  let facts='<div class="results">'+stats.map(([k,v])=>'<div><small>'+k+'</small><b>'+v+'</b></div>').join('')+'</div>'
  let message='<p>'+(record?'Personal best. ':'')+hint+' '+(m?'Medals on '+total()+' of '+tour.length+' courses.':'')+'</p>'
  let honours='<div class="honours" aria-label="Tour medals">'+group().map(course=>{
    let i=course.id,rank=save.records[i]?.medal||0
    return '<span class="m'+rank+(i===selected?' current':'')+'" title="'+course.name+'">'+icon(rank?'medal':'flag')+'</span>'
  }).join('')+'</div>'
  dialog('result',lead+honours+facts+message+goalList(c,s,fresh)+(m&&tour[next]?.gear===s.c.gear?button('next','Next · '+tour[next].name,true)+button('start','Ride again'):button('start','Ride again',true))+(s.port?button('sailing','Last Sailing'):'')+(tape?button('challenge','Challenge a friend'):'')+button('courses','Course select')+button('home','Main menu'))
}
function dailySetup(){
  const rival=dailyRival(sportOf().id),c=tour[rival.id]
  opponent=rival
  const won=save.daily[c.gear]>=rival.day
  const reward=save.daily.wins>=dailyTarget?'Nightshift unlocked':save.daily.wins+' / '+dailyTarget+' wins for the Nightshift kit'
  dialog('handoff',closeBtn+'<small>'+c.name+' / '+c.sport+'</small><h2 id="dialogTitle">Daily rival</h2>'+
    '<div class="targetTime"><small>'+rival.name+' · CPU</small><b>'+resultLabel(rival)+'</b></div>'+
    '<p>'+rule(c)+' '+(won?'You’ve beaten this rider today.':'Beat the blue ghost to earn a win.')+'</p>'+
    '<p class="dailyReward">'+reward+'</p>'+button('takeDaily',won?'Race again':'Take the challenge',true)+
    button('home','Main menu')+'<p class="linkNote">One win per sport each day. New rivals at 00:00 UTC.</p>')
}
function duelSetup(){
  const c=tour[selected]
  const shift=(action,title,glyph)=>'<button data-do="'+action+'" aria-label="'+title+'">'+icon(glyph)+'</button>'
  const picker='<div class="matchCourse">'+shift('prevCourse','Previous course','left')+'<div><h3>'+c.name+'</h3><small>'+c.sport+'</small></div>'+shift('nextCourse','Next course','right')+'</div>'
  dialog('duelSetup',closeBtn+'<small>'+sportOf().title+'</small><h2 id="dialogTitle">'+icon('duel','duelIcon')+'1v1 duel</h2>'+picker+
    '<p>'+rule(c)+'</p><p>Set a run, then pass the device or copy a link. The second rider can chase your ghost. Duel runs leave solo records alone.</p>'+
    button('first','Rider 1 · Start',true)+button('home','Back'))
}
function shareButton(){
  if(!tape||!tape.encode())return ''
  return '<button class="btn copy" data-do="copy">'+icon('ghost')+'Copy challenge link</button>'+
    '<input id="shareLink" aria-label="Challenge URL" readonly hidden>'
}
async function copyLink(){
  const log=tape?.encode()
  if(!log)return
  const link=new URL(location.pathname,location.origin)
  link.pathname=s.c.gear==='snow'?'/frostline/':'/streetline/'
  link.hash=log
  const field=$('shareLink')
  try {
    await navigator.clipboard.writeText(link.href)
    notify('Run copied. Send the link to a rival.')
  } catch {
    if(!field?.isConnected)return
    field.hidden=false;field.value=link.href;field.focus();field.select()
    notify('Select and copy the full link below.')
  }
}
function handoff(first,fromLink=false){
  opponent=first
  remote=fromLink
  const c=tour[first.id]
  const title=fromLink?'Beat this run':'Pass it over'
  const sub=typeof first.legacy==='string'?'Previous handling · Friend’s ghost':first.legacy?'Original handling · Friend’s ghost':fromLink?'A friend’s ghost':'Rider 1'
  dialog('handoff','<small>'+c.name+' / '+c.sport+'</small><h2 id="dialogTitle">'+title+'</h2>'+
    '<div class="targetTime"><small>'+sub+'</small><b>'+resultLabel(first)+'</b></div>'+
    '<p>'+rule(c)+' Follow the blue ghost or find your own line.</p>'+
    button('second',fromLink?'Take the challenge':'Rider 2 · Start',true)+(fromLink?'':shareButton())+button('home','Main menu'))
}
function duelResult(){
  const run=snapshot(s)
  if(!opponent){handoff(run);return}
  const win=compare(run,opponent)
  const daily=opponent.day!==undefined
  const earned=daily&&dailyWin(save,run,opponent)
  if(earned)persist()
  const reward=!daily?'':earned&&save.daily.wins===dailyTarget?'Nightshift kit unlocked!':
    (earned?'Daily win! ':'')+(save.daily.wins>=dailyTarget?save.daily.wins+' daily wins':save.daily.wins+' / '+dailyTarget+' wins for the Nightshift kit')
  const names=remote?[daily?opponent.name:'Rival','You']:['Rider 1','Rider 2']
  const title=!win?'Dead heat':win>0?(remote?'You win':'Rider 2 wins'):(remote?'Rival wins':'Rider 1 wins')
  const scores=[opponent,run].map((r,i)=>'<div class="'+(win===(i?1:-1)?'win':'')+'"><small>'+names[i]+'</small><b>'+resultLabel(r)+'</b></div>').join('')
  const copy=shareButton()
  dialog('result','<small>'+s.c.name+(daily?' / Daily rival':' / 1v1')+'</small><h2 id="dialogTitle">'+title+'</h2><div class="duelScore">'+scores+
    '</div><p>'+rule(s.c)+'</p>'+(daily?'<p class="dailyReward">'+reward+'</p>':'')+
    (remote?button('second','Try again',true):button('first','Rematch',true))+copy+
    (copy?'<p class="linkNote">The link contains your latest run.</p>':'')+button('home','Main menu'))
}

function doAction(action,i){
  if(review){
    if(action==='closeReview')closeReview()
    else if(action==='playReview')review.toggle()
    else if(action==='reviewRate')review.speed()
    else if(action==='copyRun')copyRun(review.log,notify,$('reviewLink'))
    else if(action==='saveRun'){download(review.log);notify('Attach Streetline-run.txt in chat.')}
    return
  }
  if(action==='sound'){save.sound=!save.sound;persist();soundIcon()}
  audio(save.sound)
  if(save.sound&&action!=='start')cue('click')
  switch(action){
    case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Full screen unavailable in this browser.'));break
    case 'hub':
      dialog('hub',sportOf().id==='skate'?sponsorBoard(save.circuit,utcDay(),button):cupBoard(save.circuit,'snow',button));break
    case 'sailing':dialog('sailing',sailingBoard(save.circuit.sailing,button));break
    case 'drills':dialog('drills',drillList(save.circuit.sailing,button));break
    case 'drill':if(stamps[i])start(heightsID,true,false,null,false,{kind:'drill',id:i});break
    case 'practiseMiss':
      if(s.session?.kind==='sailing'&&stamps[i])start(heightsID,true,false,null,false,{kind:'drill',id:i,fromRace:s.session.id})
      break
    case 'portScore':start(heightsID);break
    case 'portFree':start(heightsID,true);break
    case 'raceBrief':
      if(canEnter(save.circuit.sailing,i))dialog('raceBrief',raceBrief(save.circuit.sailing,i,touch&&!currentPad,button))
      break
    case 'takeRace':
      if(canEnter(save.circuit.sailing,i))start(heightsID,true,false,null,false,{kind:'sailing',id:i})
      break
    case 'scout':start(heightsID,true,false,null,false,null,i);break
    case 'pinPort':if(stamps[i]){s.port.pin=i;delete s.port.side}resume();break
    case 'district':start(districtID);break
    case 'brief':dialog('brief',brief(spots[i],save.circuit,touch&&!currentPad,button));break
    case 'route':dialog('brief',routeBrief(i,save.circuit,button));break
    case 'takeRoute':start(districtID,true,false,null,false,{kind:'route',id:i});break
    case 'takeSpot':start(districtID,true,false,null,false,{kind:'spot',id:i,day:utcDay()});break
    case 'cup':dialog('cup',cupBoard(save.circuit,sportOf().id,button));break
    case 'takeHeat':{
      const gear=sportOf().id,round=save.circuit[gear].marks.length
      start(cups[gear].heats[round].id,true,false,null,false,{kind:'cup',round})
      break
    }
    case 'pin':s.target=i;resume();break
    case 'watchRun':if(canWatch())watch(log.clip(s));break
    case 'slow':if(s.trucks&&s.free&&!s.session){
      slow=!slow;log?.note(s.tick,slow?'Practice speed · 70%':'Full speed')
      resume();coach(slow?'Practice speed · 70%':'Full speed',2)
    }break
    case 'controls':controlPractice();break
    case 'learnRide':start(selected,true,false,null,false,null,null,null,true);break
    case 'start':start();break
    case 'ramps':rampPractice();break
    case 'tryCoping':case 'tryBank':case 'tryDiagonal':tryLine(action);break
    case 'blooper':invite();break
    case 'watch':beginCut(true);break
    case 'skip':finishCut();break
    case 'next':start(group()[group().findIndex(c=>c.id===selected)+1]?.id??selected);break
    case 'restart':start(s.practice?9:selected,s.free,s.duel,opponent,remote,s.session,s.port?.scout,s.practice,slow)
      break
    case 'duel':duelSetup();break
    case 'daily':dailySetup();break
    case 'takeDaily':start(opponent.id,false,true,opponent,true);break
    case 'prevCourse':case 'nextCourse':{
      const courses=group(),n=courses.findIndex(c=>c.id===selected)
      selected=courses[(n+courses.length+(action==='nextCourse'?1:-1))%courses.length].id
      show('home');duelSetup();break
    }
    case 'first':start(selected,false,true);break
    case 'challenge':handoff(snapshot(s));break
    case 'second':start(selected,false,true,opponent,remote);break
    case 'copy':copyLink();break
    case 'free':start(selected,true);break
    case 'endFree':endRide(s);results();break
    case 'sport':selectSport(i);break
    case 'home':case 'courses':case 'locker':
      if(location.hash||location.search)history.replaceState(null,'',location.pathname)
      show(action);break
    case 'pause':pause();break
    case 'resume':resume();break
    case 'guide':guide();break
    case 'back':back();break
    case 'choose':choose(i);break
    case 'ghost':save.ghost=!save.ghost;choose(selected);break
    case 'rider':view.studio.rider=save.rider=i;persist();locker();break
    case 'kit':selectKit(i);break
    case 'equip':save.suit=kit;persist();locker();notify(suits[kit][0]+' equipped');break
  }
}
document.addEventListener('click',e=>{
  let b=e.target.closest('button[data-do]')
  if(b&&!b.disabled)doAction(b.dataset.do,Number(b.dataset.id))
})
document.addEventListener('change',e=>{if(e.target.dataset.option==='sound'){audio(save.sound);soundIcon()}})
function event(e){
  if(e.kind==='stamp'&&!s.practice)savePaint(s,storage)
  if(save.sound)cue(e.kind,s,e.force)
  if(save.sound&&save.voices&&s.dynamics)quip(s,e.kind)
  if(e.kind==='end'){results();return}
  if(s.lines&&!s.session&&s.target!==undefined&&has(s.lines.mask,s.target))delete s.target
  if(e.kind==='land'||e.kind==='crash'||e.kind==='trick')view.burst(s,e.kind==='crash'?45:24)
  if(e.kind==='kicker'&&s.landed===0&&s.c.kind==='park'&&!touch){ $('feed').hidden=false;$('feed').classList.remove('bad');$('event').textContent=currentPad?'A, B or X':'Space, W or X';$('extra').textContent='Start a trick';feedUntil=s.t+.7 }
  if(e.label&&!(s.port?.rival&&e.kind==='power'&&e.label.startsWith('Star '))){
    let bad=['miss','crash'].includes(e.kind)
    // Re-catching a rail on the same tick must not hide the landed trick.
    if(e.kind==='rail'&&s.contact&&s.last===s.t&&s.landingTime===s.t&&!s.fall){
      $('extra').textContent+=' · '+e.label
      return
    }
    $('feed').hidden=false;$('event').textContent=e.label
    $('feed').classList.toggle('stamp',e.kind==='stamp')
    $('feed').classList.toggle('bad',bad)
    $('extra').textContent=e.detail;feedUntil=s.t+(bad?1.1:e.kind==='gate'?.62:1.14)
    if(s.dynamics&&e.kind==='stamp'){
      setText('extra','Steer to exit · Brake to hold'+(s.air?'':touch?' · Tap Kick':' · Jump to kick off'))
    }
    if(touch&&s.dynamics&&save.buttons&&e.kind==='kicker'&&s.flow.vert){
      setText('extra','Hold Rim to catch the edge')
    }
    if(touch&&navigator.vibrate&&!save.reduced)navigator.vibrate(bad?55:13)
  }
}
function setText(id,value){
  const el=$(id),next=String(value)
  if(el.textContent!==next)el.textContent=next
}
function launchHint(){
  return currentPad?'A or LB to start':touch?save.buttons?'Tap Jump or Auto to start':'Tap Jump to start':'Space or C to start'
}
function updateHUD(){
  const c=s.c
  if(s.duel)setText('split',opponent?(remote?'You · ':'P2 · ')+split(s,opponent):'P1 · Setting the mark')
  setText('velocity',Math.round(s.v*3.6))
  $('fuel').style.transform='scaleX('+s.boost/100+')'
  $('progress').style.width=100*(c.town?s.free?s.stars/5:clip(1-s.t/c.limit):s.z/c.len)+'%'
  setText('remaining',c.town?(slow?'70% speed · ':s.free?'Free ride · ':'')+s.stars+' / 5 stars':Math.ceil(c.len-s.z)+' m left')
  if(!$('tracker').hidden){
    const o=s.lines&&!s.port?targetSpot(s):null
    const [title,tip]=s.port?portTracker(s,touch&&!currentPad):trackerText(s,o,touch&&!currentPad)
    const a=$('tracker').children
    if(a[0].textContent!==title)a[0].textContent=title
    if(a[1].textContent!==tip)a[1].textContent=tip
  }
  if(s.stopTick){
    $('progress').style.width=100*clip(1-s.tick/(s.port?.rival?.tick||s.stopTick))+'%'
    setText('remaining',s.port?.rival?raceStatus(s):s.session.kind==='drill'?'Practice':s.session.kind==='route'?s.splits.length+' / '+routes[s.session.id].ids.length+(paceText(s,s.splits.length-1)||' lines'):s.session.kind==='spot'?'Sponsor line':'Harbour Open')
  }
  $('chain').hidden=!s.combo
  if(s.combo){
    $('chain').querySelector('b').textContent='Chain  ×'+(1+.25*(s.combo-1))
    $('chain').querySelector('i').style.transform='scaleX('+clip(s.link/(c.town?2.65:5.7))+')'
  }
  if(hintsActive&&s.t>2.45){$('hints').hidden=true;hintsActive=false}
  const railBalance=!!(s.rail?.curve||s.lines&&s.rail)
  $('balance').hidden=!s.manual&&!railBalance
  if(s.manual||railBalance){
    $('balance').querySelector('small').textContent=railBalance?(s.lines?'Rail balance':'Pool grind'):turnLabels[c.gear]
    const n=$('needle')
    n.setAttribute('cx',90+s.balance*80)
    n.setAttribute('cy',27.5-17.5*s.balance*s.balance)
    n.style.fill=Math.abs(s.balance)>.72?'#ff592c':Math.abs(s.balance)>.35?'#ffce34':'#dfff22'
  }
  setText('stat',s.port?.rival?s.t.toFixed(2):c.kind==='race'?ordinal(s.place)+' / 4':c.kind==='gate'?s.gates+' / '+c.count:s.score.toLocaleString('en-US'))
  setText('time',s.port?.rival?'vs '+(s.port.rival.tick/90).toFixed(2):clock(s.stopTick?Math.max(0,(s.stopTick-s.tick)/90):c.town&&!s.free?Math.max(0,c.limit-s.t):s.t))
  if(s.t>feedUntil&&!$('feed').hidden)$('feed').hidden=true
  if(s.t>coachUntil&&$('coach').textContent)$('coach').textContent=''
  if(s.practice&&!s.tick)setText('coach',launchHint())
  const air=s.air>0
  const spill=s.dynamics?.spill,brace=canBrace(spill)
  const panel=!!(touch&&s.dynamics&&save.buttons&&!currentPad)
  $('race').classList.toggle('withDeck',panel)
  deck.paint(s,panel&&!spill,assist.active,easy())
  const left=glide.left,thumb=$('thumb')
  thumb.hidden=!(panel&&left?.steerOnly&&!spill)
  if(!thumb.hidden){
    thumb.style.left=left.x+'px';thumb.style.top=left.y+'px'
    thumb.style.setProperty('--reach',2*left.range+32+'px')
    thumb.firstChild.style.transform='translateX('+left.dx+'px)'
  }
  const side=steeringAxis<-.025?'left':steeringAxis>.025?'right':''
  if(deck.stick.dataset.side!==side)deck.stick.dataset.side=side
  const safe=!!(s.trucks&&save.landings&&air&&!spill)
  const room=safe?airtime(s):0
  const settle=safe&&!latePop(s)&&!roomFor(s,request(s,{trick:true,dir:steeringAxis})[1],room)
  $('boostKey').classList.toggle('noRoom',safe&&!roomFor(s,.57,room))
  $('turnKey').classList.toggle('noRoom',safe&&!roomFor(s,.46,room))
  $('popKey').classList.toggle('settle',settle)
  const protectedTouch=protectedUntil>s.t&&!spill
  $('swipes').classList.toggle('saved',protectedTouch)
  $('swipes').hidden=!(s.dynamics&&touch&&!currentPad&&save.swipes&&!spill)
  if(!$('swipes').hidden){
    setText('swipes',protectedTouch?'Too late · '+protectedMove+' skipped':s.dynamics.wall?'Steer to exit   ·   Hold brake for time':s.rail?'Swipe sideways to switch   ·   Pop to exit':
      s.trucks?.grace?'Jump off the edge':settle?'Landing · No tap needed':air?'↔ Spin   ↑ Flip   ↓ Grab':s.manual?'Steer to balance    ·    Release to score':
      s.trucks?.face&&s.trucks.landed?'Carve the slope   ·   Jump to exit':
      s.trucks&&!s.trucks.face&&sidePop(s)?'Jump onto the ramp':
      easy()&&s.t<4?'Hold Left or Right · Tap Auto':s.t<3.5&&panel?'Tap Auto to chain tricks':'Swipe right side    ↑ Boost    ↓ Brake    ↔ Turn')
  }
  if(spill&&!spill.braced&&$('event').textContent==='Wipeout'){
    setText('extra',brace?(currentPad?'A to brace':touch?'Tap Brace now':'Space to brace'):spill.reason)
  }
  $('popKey').hidden=!(s.contact&&touch&&!currentPad&&count<=0&&(!spill||brace))
  if(!$('popKey').hidden){
    $('popKey').classList.toggle('brace',brace)
    if(brace)$('popKey').style.setProperty('--time',(100-spill.age/.46*100)+'%')
    setText('popLabel',brace?'Brace':settle?'Landing':air&&!latePop(s)?'Style':s.rail?'Pop':s.dynamics?.wall?'Kick':'Jump')
  }
  if(air!==wasAir||!!s.rail!==wasRail){
    wasRail=!!s.rail
    $('race').classList.toggle('inAir',air)
    wasAir=air
    const hints=currentPad?['Stick','Steer','LT','Brake','RT','Boost','A','Jump','B','Flip','X','Style']:['A D','Steer','S','Brake','Shift','Boost','Space','Jump','W','Flip','X','Style']
    hints[11]=air?'Style':s.rail?'Switch':turnLabels[c.gear]
    if(air)hints[7]='Spin'
    if(c.town)hints.push(currentPad?'Y':'R','Turn back')
    if(s.dynamics)hints.push(currentPad?'LB':'C','Auto')
    $('keyboard').innerHTML=hints.map((str,i)=>i%2?' '+str+'</span>':'<span><kbd>'+str+'</kbd>').join('')
  }
  $('air').hidden=!air
  if(air){
    let t=airtime(s),bar=$('air').querySelector('i')
    bar.style.transform='scaleX('+clip(t/1.72)+')'
    bar.style.background=t>.61?'#91ff49':'#ff7637'
    setText('airtext',(assist.active?'Auto · ':'')+(s.turn?s.move||s.turn.type:s.grabbing?'Grab':t<.59?'Landing':'Air')+'   '+t.toFixed(1)+'s')
  }
}

const controls={KeyX:'trick',KeyR:'reverse',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowDown:'brake',KeyS:'brake',Space:'jump',KeyJ:'jump',ArrowUp:'flip',KeyW:'flip',KeyK:'flip',ShiftLeft:'boost',ShiftRight:'boost'}
function cycle(which){
  const panel=!$('modal').hidden?'box':state
  const choices=all('#'+panel+' button:not([disabled]):not([hidden])').filter(el=>el.getClientRects().length)
  const index=choices.indexOf(document.activeElement)
  if(choices.length)choices[(Math.max(index,which===1?-1:0)+which+choices.length)%choices.length].focus()
}
window.addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey)return
  if(review){
    if(e.code==='Escape'){e.preventDefault();closeReview()}
    else if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)review.toggle()}
    return
  }
  if(e.code==='Escape'||e.code==='KeyP'&&['run','pause'].includes(state)){
    e.preventDefault();if(!e.repeat)back();return
  }
  if(e.code==='KeyM'&&!e.repeat&&state!=='pause'){doAction('sound');return}
  if(state==='run'){
    if(cut){
      if(e.code==='Space'||e.code==='Enter'){e.preventDefault();if(!e.repeat)finishCut()}
      return
    }
    let k=e.code==='KeyC'&&s.dynamics?'auto':controls[e.code]
    if(k){
      e.preventDefault()
      if(!e.repeat){edge[k]=true;pressed.add(e.code)}
    }
  }else if(['home','courses'].includes(state)&&['Digit1','Digit2'].includes(e.code)){
    if(sports[Number(e.key)-1])selectSport(Number(e.key)-1)
  }else if(['ArrowDown','ArrowUp','ArrowLeft','ArrowRight'].includes(e.code)){
    e.preventDefault();cycle(['ArrowDown','ArrowRight'].includes(e.code)?1:-1)
  }else if(!e.repeat&&(e.code==='Enter'||e.code==='Space')&&document.activeElement===document.body){
    e.preventDefault()
    if(state==='home'||state==='courses')start()
    else if(state==='pause')resume()
  else if(state==='brief')doAction('hub')
  }
})
window.addEventListener('keyup',e=>pressed.delete(e.code))
window.addEventListener('blur',()=>{reset();pause();if(review){review.running=false;review.draw()}})
document.addEventListener('visibilitychange',()=>{if(document.hidden){reset();pause()}})
window.addEventListener('resize',()=>{
  if(review){view.resize();review.draw();return}
  if(log&&s)log.release(s.tick)
  if(!$('slope').hidden){
    controlsTouch.reset();deck.reset()
    view.resize()
    if(s)view.draw(cut?.age>=0?reelFrame(s,cut.age,save.reduced):s,time,save.suit,cut?null:ghost,save.reduced)
  }
})
// The whole scene receives gestures. The pause button stays above it.
const scene=$('slope')
// Only pointers that start on the skating canvas or its action buttons.
// Keep each role fixed from press to release, even if a jump changes the HUD.
function traceTouch(e){
  if(!log||state!=='run'||cut)return
  const down=e.type==='pointerdown',id=e.pointerId
  if(!down&&!log.down.has(id))return
  let role
  if(down){
    if(e.button!==0)return
    const el=e.target.closest('[data-control],#popKey')
    if(e.target===scene)role=e.clientX<scene.clientWidth/2?'Drag':'Swipe'
    else if(el?.id==='steerKey'){
      const box=el.getBoundingClientRect(),x=(e.clientX-box.left)/box.width
      role=x<.45?'Left':x>.55?'Right':'Steer'
    }else if(el)role=el.querySelector('span')?.textContent
    else return
    if(role==='Turn')role='180°'
  }
  log.touch(s.tick,id,down?'down':e.type==='pointermove'?'move':'up',
    e.clientX/scene.clientWidth,e.clientY/scene.clientHeight,role)
}
for(const name of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture']){
  document.addEventListener(name,traceTouch,{capture:true,passive:true})
}
// A dedicated contact point can pop while the other thumb is boosting.
// It does not release either of the free-form gesture zones.
function latePop(s){
  return s.flow.autoExit&&s.flow.grace>0||s.trucks?.grace>0||airtime(s)<.128
}
function pressPop(){
  if(cut||state!=='run'||!s.contact||count>0||s.fall&&!canBrace(s.dynamics?.spill))return
  if(s.air&&!latePop(s))edge.trick=true
  else edge.jump=true
  hintsActive=false;$('hints').hidden=true;coach('',0)
}
$('popKey').addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  e.preventDefault()
  $('popKey').setPointerCapture(e.pointerId)
  pressPop()
})
$('popKey').addEventListener('click',e=>{if(e.detail===0)pressPop()})
scene.addEventListener('contextmenu',e=>e.preventDefault())
document.addEventListener('pointerdown',e=>{
  if(e.pointerType==='touch'||e.pointerType==='pen')touch=true
  if(cut||state!=='run'||e.target!==scene||e.button!==0)return
  e.preventDefault()
  if(!controlsTouch.begin(e.pointerId,e.clientX,e.clientY,scene.clientWidth,scene.clientHeight,performance.now(),s,easy()))return
  scene.setPointerCapture(e.pointerId)
  $('race').classList.add('touch')
  if(usingZones(s.c))$('zones').hidden=false
  hintsActive=false;$('hints').hidden=true;coach('',0)
})
scene.addEventListener('pointermove',e=>{
  if(state==='run')controlsTouch.move(e.pointerId,e.clientX,e.clientY,performance.now(),s)
})
function release(e){
  if(state!=='run')return
  const now=performance.now()
  if(e.type==='pointerup')controlsTouch.move(e.pointerId,e.clientX,e.clientY,now,s)
  controlsTouch.end(e.pointerId,now,s,e.type!=='pointerup')
}
for(let t of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(t,release)
function poll(){
  if(review)return
  try{currentPad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}
  catch{currentPad=null}
  if(!currentPad){pad=lastPad={};return}
  const b=i=>currentPad.buttons[i]?.pressed,x=currentPad.axes[0]||0,y=currentPad.axes[1]||0
  pad={left:b(14)||x<-.55,right:b(15)||x>.55,axis:Math.abs(x)>.16?x:0,jump:b(0),trick:b(2),reverse:b(3),boost:b(7)||b(5),brake:b(6),flip:b(1),pause:b(9),down:b(13)||y>.55,up:b(12)||y<-.55}
  pad.auto=b(4)
  let hit=k=>pad[k]&&!lastPad[k]
  if(state==='run'&&hit('auto'))edge.auto=true
  if(hit('pause')&&['run','pause'].includes(state))back()
  else if(state==='run'&&cut){if(hit('jump'))finishCut()}
  else if(state==='run'){if(hit('jump'))edge.jump=true;if(hit('flip'))edge.flip=true;if(hit('trick'))edge.trick=true;if(hit('reverse'))edge.reverse=true}
  else if(hit('flip'))back()
  else if(hit('jump')){
    if(document.activeElement?.tagName==='BUTTON')document.activeElement.click()
    else if(['home','courses'].includes(state))start()
    else document.querySelector('#box .primary')?.click()
  }else if(state==='home'&&(hit('left')||hit('right')))selectSport((sports.indexOf(sportOf())+(hit('right')?1:sports.length-1))%sports.length)
  else if(hit('down')||hit('right'))cycle(1)
  else if(hit('up')||hit('left'))cycle(-1)
  lastPad=pad
}
function input(){
  const keys=[...pressed].map(code=>controls[code])
  const both=keys.includes('left')&&keys.includes('right'),k=name=>keys.includes(name)||pad[name]
  const t=controlsTouch.read(performance.now(),s)
  let dir=both?0:t.active?t.dir:pad.axis||(Number(!!(k('right')||edge.right))-Number(!!(k('left')||edge.left)))
  const cmd={dir,manual:k('trick')||t.manual,trick:edge.trick||t.trick,reverse:edge.reverse||t.reverse,
    brake:both||k('brake')||t.brake,boost:k('boost')||edge.boost||t.boost,hold:k('jump')||t.hold,
    jump:edge.jump||t.jump,flip:edge.flip||t.flip,spinSign:t.spinSign,railSide:t.railSide}
  if(!s.dynamics)return cmd
  const d=deck.read()
  if(d.axis!==undefined)cmd.dir=d.axis
  for(const name of ['boost','brake','reverse','flip','manual','hold'])if(d[name])cmd[name]=true
  if(d.spin){cmd.jump=true;cmd.spinSign=cmd.dir<0?-1:1}
  if(d.slide||d.grind){cmd.trick=true;cmd.railSide=d.slide?-1:1}
  steeringAxis=cmd.dir||0
  autoPressed=!!(d.auto||edge.auto||d.held||pressed.has('KeyC')||pad.auto)
  const result=assist.read(s,cmd,d.auto||edge.auto,d.held||pressed.has('KeyC')||pad.auto)
  if(!save.landings||!s.trucks)return result
  return landings.read(s,result,(move,room)=>{
    protectedUntil=s.t+.84;protectedMove=move
    log?.note(s.tick,'Skipped '+move+' · '+room.toFixed(2)+'s to land')
  })
}
function frame(now){
  const elapsed=clip((now-prev)/1000,0,1)
  delta=Math.min(elapsed,.12);prev=now;time+=delta
  poll()
  if(review)review.frame(delta)
  if(state==='locker')drawLocker()
  if(state==='run'&&cut)playCut(elapsed)
  else if(state==='run'){
    if(count>0){
      let n=Math.ceil(count)
      count=Math.max(0,count-delta)
      if(Math.ceil(count)!==n&&save.sound)cue(count?'tick':'go')
      setText('shout',Math.ceil(count)||'Go!')
      edge={};controlsTouch.pending={};deck.edges={};deck.pulse=0
    }else{
      if(s.t>.52)setText('shout','')
      lag+=delta*(slow?.7:1)
      while(lag>=step&&!s.done){
        let k=input()
        if(s.practice&&!s.tick){
          if(!k.jump){edge={};lag=0;break}
          coach('',0)
        }
        if(s.flow&&lag<2*step)previousFrame=remember(s,previousFrame)
        if(tape)k=tape.sample(k)
        advance(s,k);edge={};lag-=step
        log?.frame(s,k,autoPressed)
        if(sessionOver(s))endRide(s)
        for(let e of s.events)event(e)
        s.events.length=0
        if(!s.done&&rare.try(s.dynamics?.spill,save.bloopers)){
          beginCut();playCut(0);requestAnimationFrame(frame);return
        }
      }
    }
    if(state==='run'&&!s.free&&!s.duel&&isBoard(s.c)&&s.tick%9<3){
      for(const g of progress(s)){
        if(g.done&&!(goalMask & (1<<g.i))){
          goalMask|=1<<g.i
          coach('Goal · '+g.label,1.9)
        }
      }
    }
    view.draw(between(s,previousFrame,lag),time,save.suit,ghost,save.reduced)
    updateHUD()
    play(save.sound&&state==='run'&&!count?s:null,save.music)
    setText('quote',reaction(s,save.sound&&save.voices&&state==='run'&&!count))
  }
  requestAnimationFrame(frame)
}
async function openChallenge(){
  if(review)closeReview(false)
  if(location.hash.startsWith('#'+tag)&&sportOf().id==='skate'&&state==='home'){
    const hash=location.hash.slice(1)
    try{
      const replay=await decode(hash)
      if(state==='home'&&location.hash==='#'+hash)watch(replay,true)
    }catch{notify('Incomplete replay. Try the original link or the text file.')}
    return
  }
  if(!location.hash.startsWith('#ride'))return
  try{
    const run=replay(location.hash.slice(1))
    if(tour[run.id].town)run.legacy=rulesFor(location.hash.slice(1))
    selected=run.id;show('home')
    handoff(run,true)
  }catch{notify('That run link is incomplete or from a different game version.')}
}
show('home')
if(query.get('practice')==='controls'&&sportOf().id==='skate'&&!location.hash)controlPractice()
if(query.get('practice')==='ramps'&&sportOf().id==='skate'&&!location.hash)rampPractice()
if(query.get('reel')==='nutcracker'&&sportOf().id==='skate'&&!location.hash)invite()
if(query.get('event')==='sailing'&&sportOf().id==='skate'&&!location.hash)dialog('sailing',sailingBoard(save.circuit.sailing,button))
openChallenge()
window.addEventListener('hashchange',openChallenge)
requestAnimationFrame(frame)
