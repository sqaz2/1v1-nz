import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {create,advance,tour,step,altitude} from '../boards/tour.mjs'
import {between,remember,boardYaw,chaseYaw} from '../boards/presentation.mjs'
import {canBrace,fallPose,reachForGround} from '../boards/spills.mjs'
import {skidMesh} from '../boards/skids.mjs'
import {decodeSkin} from '../boards/skinner.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {athlete,looseDeck} from '../boards/athlete.mjs'
import {readProfile} from '../boards/profile.mjs'
import {Gestures} from '../boards/gestures.mjs'
import {Reactions} from '../boards/banter.mjs'
import {Tape,snapshot,replay} from '../boards/duel.mjs'
const {PI,sin,cos,abs,atan2,hypot}=Math
const wrap=a=>atan2(sin(a),cos(a))
const asset=name=>new URL('../boards/'+name,import.meta.url)
function steps(s,n,k={}){for(let i=0;i<n;i++)advance(s,k)}
function wall(id=9,dir=0,face=1){
  const s=create(id,true)
  s.blocks=[];s.obs=[];s.v=10
  s.heading=face*PI/2
  s.x=sin(s.heading)*(s.c.w-3.04)
  s.z=cos(s.heading)*(s.c.length/2-3.04)
  advance(s,{dir})
  return s
}
test('all four boundaries in each park hold a readable stamp, respect late steering and roll out smoothly',()=>{
  for(const c of tour.filter(c=>c.town))for(const face of [0,1,2,3])for(const side of [-1,1]){
    const s=wall(c.id,-side,face),start=face*PI/2
    const {x,z}=s
    assert.equal(s.contact.marks.length,1,c.name)
    assert.equal(s.score,320)
    let yaw=start
    for(let i=0;i<108;i++){
      const last=boardYaw(s)
      advance(s,{dir:i===24?side:0})
      const next=chaseYaw(yaw,s,step,false)
      assert(abs(wrap(boardYaw(s)-last))<.084)
      assert(abs(next-yaw)<.09)
      if(i<30){
        assert(abs(wrap(next-start))<.01)
        assert(hypot(s.x-x,s.z-z)<.04)
        assert(s.v<.1)
      }
      yaw=next
    }
    assert(!s.dynamics.wall&&!s.fall)
    assert((cos(start)*(s.x-x)-sin(start)*(s.z-z))*side>2.4,c.name)
    assert(s.v>6)
    assert.equal(s.contact.marks.length,1)
  }
})
test('braking extends a plant, a kick launches and a repeated section grants no duplicate credit',()=>{
  const slow=wall(),kick=wall(),plain=wall()
  steps(slow,54,{brake:true});steps(plain,54)
  assert(slow.dynamics.wall.age<plain.dynamics.wall.age&&slow.v<plain.v)
  advance(kick,{jump:true});steps(kick,38)
  assert(kick.air>1.85&&kick.dynamics.wall.age>plain.dynamics.wall.age)
  steps(plain,100)
  plain.heading=PI/2;plain.x=plain.c.w-3.04;plain.z=0
  advance(plain)
  assert(plain.dynamics.wall)
  assert.equal(plain.score,320)
  assert.equal(plain.contact.painted.size,1)
})
function miss(v=14,blood=true,side=1){
  const s=create(9,true)
  s.dynamics.blood=blood
  s.z=0;s.blocks=[];s.obs=[];s.v=v
  advance(s,{jump:true})
  let reach=0
  for(let i=0;i<75&&!s.fall;i++){
    advance(s,{flip:i===34,dir:i===34?side:0})
    reach=Math.max(reach,reachForGround(s))
  }
  assert(reach>.7)
  assert.equal(s.dynamics.spill.cause,'rotation')
  assert.equal(s.crashes,1)
  assert.equal(s.score,0)
  return s
}
function finish(s,tap=-1){
  let n=0,roll=0,gap=0,peak=0
  const f=s.dynamics.spill,start=s.z
  while(s.fall&&n<250){
    advance(s,{jump:n++===tap})
    const b=f.deck
    roll=Math.max(roll,abs(f.roll));gap=Math.max(gap,hypot(b.x-s.x,b.z-s.z));peak=Math.max(peak,b.y)
    assert(Number.isFinite(f.roll+b.x+b.y+b.z+b.yaw+b.pitch+b.tilt+altitude(s)+s.x+s.z))
    assert(b.y>=0)
  }
  assert(!s.dynamics.spill&&!s.fall&&s.v>0)
  assert.equal(s.crashes,1)
  assert(hypot(f.deck.x-s.x,f.deck.z-s.z)<.02)
  return {n,roll,gap,peak,dist:s.z-start,bounces:f.deck.bounces}
}
test('faster crashes carry the rider farther, throw the board higher, and time separate impacts',()=>{
  const a=miss(4),b=miss(19),soft=finish(a),hard=finish(b)
  assert(hard.n>soft.n+50&&hard.dist>soft.dist*5&&hard.roll>soft.roll*2)
  assert(hard.gap>2&&hard.peak>soft.peak*2&&hard.bounces>=2)
  const events=b.events.map(e=>e.kind)
  assert(events.includes('clatter')&&events.indexOf('slap')<events.indexOf('thud'))
  assert.equal(a.dynamics.tracks.length,0)
  assert(b.dynamics.tracks[0].points.length>=20)
  steps(b,1351)
  assert.equal(b.dynamics.tracks.length,0)
})
test('both fall directions brace automatically and a single timed press absorbs energy',()=>{
  for(const side of [-1,1]){
    const a=miss(14,true,side),b=miss(14,true,side),c=miss(14,true,side)
    const f=a.dynamics.spill
    assert.equal(f.side,side)
    steps(a,17)
    const pose=fallPose(f)
    assert(pose.reach>.95&&pose.drop>.84&&pose.load<.3&&canBrace(f))
    const full=finish(b),guard=finish(c,25)
    assert(guard.n<full.n-20&&guard.dist<full.dist*.8&&guard.roll<full.roll)
    assert.equal(c.dynamics.tracks.length,0)
    assert.equal(c.events.filter(e=>e.kind==='brace').length,1)
    assert.equal(c.score,0)
    steps(a,27)
    assert(!canBrace(f))
    advance(a,{jump:true})
    assert(!f.braced)
    assert.equal(Math.sign(f.roll),side)
  }
})
test('right-thumb brace and keyboard input work while a late jump cannot be banked into a trick',()=>{
  const s=miss(10),g=new Gestures()
  g.begin(1,355,470,412,867,20,s)
  g.end(1,82,s)
  advance(s,g.read(85,s))
  assert(s.dynamics.spill.braced)
  while(s.fall)advance(s,{jump:true,trick:true})
  advance(s)
  assert(!s.air&&!s.turn&&!s.combo)
  assert.equal(s.events.filter(e=>e.kind==='brace').length,1)
  advance(s,{jump:true})
  assert(s.air)
})
test('blood settings migrate independently and have no effect on physics or score',()=>{
  const profile=readProfile('{"rider":1,"sound":false,"music":false,"goals":{"9":7}}')
  assert(profile.voices&&profile.blood&&!profile.sound&&!profile.music)
  assert.equal(profile.goals[9],7)
  profile.blood=profile.voices=false
  assert.deepEqual(readProfile(JSON.stringify(profile)),profile)
  const a=miss(19,true),b=miss(19,false)
  assert.deepEqual(finish(a),finish(b))
  assert.deepEqual(a.events,b.events)
  assert.equal(a.dynamics.tracks.length,1)
  assert.equal(b.dynamics.tracks.length,0)
})
test('a lost manual, a grind and a traffic collision start with their own height and velocity',()=>{
  const a=create(9,true)
  steps(a,46,{manual:true,dir:1})
  assert.equal(a.dynamics.spill.cause,'manual')
  const b=create(18,true)
  for(let n=0;n<600&&!b.rail;n++)advance(b)
  assert(b.rail)
  steps(b,12)
  b.balance=.999
  advance(b,{dir:1})
  assert.equal(b.dynamics.spill.cause,'grind')
  assert(altitude(b)>.6)
  steps(b,10)
  assert(altitude(b)>.2)
  const c=create(18,true)
  c.x=8.6;c.obs=[];c.blocks=[]
  for(let n=0;n<1600&&!c.fall;n++)advance(c)
  assert.equal(c.dynamics.spill?.cause,'traffic')
  assert(c.dynamics.spill.severity>a.dynamics.spill.severity)
})
test('fast square hits stop the skater and bouncing deck on both sides of rails and kickers',()=>{
  for(const type of ['rail','ramp'])for(const side of [-1,1]){
    const s=create(12,true),o=s.obs.find(o=>o.type===type)
    const w=type==='rail'?(o.ledge?.625:.085):o.r
    s.obs=[o];s.blocks=[]
    s.x=o.x+side*(w+.68)*o.cos;s.z=o.z-side*(w+.68)*o.sin
    s.heading=o.a-side*PI/2;s.v=18
    const gap=p=>side*((p.x-o.x)*o.cos-(p.z-o.z)*o.sin)-w
    let separated=false
    for(let i=0;i<230;i++){
      advance(s)
      const f=s.dynamics.spill
      if(f){
        assert.equal(f.cause,'obstacle')
        assert(gap(f.deck)>.17)
        if(gap(f.deck)>.5)separated=true
      }
      assert(gap(s)>.22)
    }
    assert(separated&&!s.fall&&s.crashes===1)
  }
})
test('slide interpolation is read-only and both skins render full falls, board flight and tapering tracks',()=>{
  const api=new WebAssembly.Instance(new WebAssembly.Module(readFileSync(asset('raster.wasm')))).exports
  const m=new Mesh(api)
  const rigs=['man','hoodie'].map((name,i)=>{
    const data=readFileSync(asset('crew/'+name+'.bin'))
    return decodeSkin(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),14+i)
  })
  const s=miss(18)
  let frames=0
  while(s.fall){
    const p=remember(s)
    advance(s)
    if(!s.fall||s.tick%6)continue
    const original=JSON.stringify(s),out=between(s,p,step*.5)
    const b=out.dynamics.spill.deck
    assert.equal(b.z,(p.deck.z+s.dynamics.spill.deck.z)/2)
    for(const rig of rigs){
      m.reset();m.rider=rig
      athlete(m,out,0,true);looseDeck(m,b,0,0,0);skidMesh(m,out)
      assert.equal(m.level,0)
      assert(m.n>rig.n&&m.n<api.available()&&m.count<api.capacity())
      assert(m.v.subarray(0,m.n*10).every(Number.isFinite))
      frames++
    }
    assert.equal(JSON.stringify(s),original)
  }
  assert(frames>=60)
})
test('both challenge formats since ride4 apply brace and retain an exact replay',()=>{
  for(const legacy of [true,'ride2.','ride3.','ride4.',false]){
    const s=create(9,false,legacy),tape=new Tape(9,legacy)
    let braced=0
    while(!s.done){
      advance(s,tape.sample({jump:s.tick===1||s.tick===81,flip:s.tick===35,boost:s.tick>200}))
      braced+=s.events.filter(e=>e.kind==='brace').length
      s.events=[]
    }
    assert.equal(braced,legacy&&legacy!=='ride4.'?0:1)
    assert.deepEqual(snapshot(s),replay(tape.encode()))
  }
})
test('voice rotation covers every clip before repeating, cooldown crosses restarts and pause stops the source',()=>{
  const voices=new Reactions(),ids=Array.from({length:32},()=>voices.next())
  assert.equal(new Set(ids.slice(0,16)).size,16)
  assert.equal(new Set(ids.slice(16)).size,16)
  for(const i of ids)assert(statSync(asset('voice/'+String(i+1).padStart(2,'0')+'.mp3')).size>4000)
  let starts=0,stops=0
  const ctx={currentTime:10,createBufferSource(){return {connect:x=>x,start(){starts++},stop(){stops++}}},createGain(){return {gain:{},connect(){}}}}
  const run=()=>({dynamics:{spill:{hit:true,age:.66,shoulder:.3,severity:.86}}})
  voices.ready={id:0,buffer:{}}
  const first=run()
  assert.match(voices.play(ctx,{},first),/board/)
  voices.ready={id:1,buffer:{}}
  assert.match(voices.play(ctx,{},first),/board/)
  voices.stop()
  assert.equal(stops,1)
  ctx.currentTime+=31;voices.fits=()=>true
  assert.equal(voices.play(ctx,{},run()),'')
  assert.equal(starts,1)
  ctx.currentTime++
  assert.match(voices.play(ctx,{},run()),/park/)
  assert.equal(starts,2)
})
