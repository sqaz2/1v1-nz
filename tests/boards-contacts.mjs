import test from 'node:test'
import assert from 'node:assert/strict'
import {create,advance,altitude,tour} from '../boards/tour.mjs'
import {groundY,onCurve,rims,freightRail} from '../boards/lines.mjs'
import {surface,savePaint,restorePaint,addPaint} from '../boards/contact.mjs'
import {boardYaw} from '../boards/presentation.mjs'
import {Gestures} from '../boards/gestures.mjs'
const {cos,sin,abs,PI}=Math
const height=s=>groundY(s.c,s.x,s.z)+altitude(s)
function steps(s,ticks,k={}){
  for(let i=0;i<ticks;i++)advance(s,k)
}
function pressWall(s,dir=0){
  s.z=0;s.x=s.c.w-3.06;s.v=10;s.heading=PI/2
  advance(s,{dir})
}
test('ride3 stamping an outer wall turns into the requested lane and rewards a new section once',()=>{
  for(const dir of [-1,1]){
    const s=create(9,true,'ride3.')
    pressWall(s,dir)
    assert.equal(s.contact.marks.length,1)
    assert.equal(s.score,320)
    assert.equal(s.contact.marks[0].face,1)
    assert.equal(s.events.at(-1).label,'Call Me Daddy')
    assert(s.v>6&&Math.sign(cos(s.heading))===-dir)
    assert(abs(boardYaw(s)-PI/2)<.09)
    steps(s,100)
    assert(s.x<s.c.w-3&&abs(s.z)>5)
    pressWall(s,dir)
    assert.equal(s.contact.marks.length,1)
    assert.equal(s.score,320)
  }
  const scrape=create(9,true)
  scrape.x=scrape.c.w-3.01;scrape.heading=.3;scrape.z=0
  advance(scrape)
  assert(!scrape.score&&!scrape.contact.marks.length)
})
test('storefront spray is on its own wall, survives reload and never counts as score on load',()=>{
  const db=new Map(),storage={getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)}
  const s=create(9,true)
  s.x=-19;s.z=-10.5;s.heading=PI;s.v=10
  steps(s,53)
  const m=s.contact.marks[0]
  assert(m&&m.id>=0&&m.face===2&&abs(m.x+19)<.2)
  savePaint(s,storage)
  assert.equal(db.size,1)
  const fresh=create(9,true)
  restorePaint(fresh,storage)
  assert.equal(fresh.contact.marks[0].offset,m.offset)
  assert.equal(fresh.score,0)
  assert.equal(fresh.contact.painted.size,0)
  const other=create(12,true)
  restorePaint(other,storage)
  assert.equal(other.contact.marks.length,0)
  other.duel=true
  savePaint(other,storage)
  assert.equal(db.size,1)
  for(let i=0;i<70;i++)addPaint(s,surface(s,-1,i%4,i*2-70))
  assert.equal(s.contact.marks.length,24)
  const bad=create(9,true)
  restorePaint(bad,{getItem:()=>'[[99,3,4],[0,4,1],[0,1,null],null]'})
  assert.equal(bad.contact.marks.length,0)
  savePaint(bad,{setItem(){throw Error('quota')}})
  restorePaint(bad,{getItem(){throw Error('unavailable')}})
})
function face(s,o,u,v,angle){
  s.x=o.x+u*o.cos+v*o.sin;s.z=o.z-u*o.sin+v*o.cos
  s.heading=o.a+angle;s.v=14
}
const across=(s,o)=>(s.x-o.x)*o.cos-(s.z-o.z)*o.sin
test('both sides of every straight rail, ledge and kicker stop a low crosswise approach',()=>{
  let tries=0
  for(const c of tour.filter(c=>c.town))for(const o of create(c.id).obs){
    if(!['rail','ramp'].includes(o.type))continue
    const half=o.type==='ramp'?o.r:o.ledge?.625:.085
    for(const side of [-1,1]){
      const s=create(c.id,true)
      s.blocks=[];s.obs=[o]
      face(s,o,side*(half+.58),0,-side*PI/2)
      for(let n=0;n<9;n++){
        advance(s)
        assert(across(s,o)*side>=half+.21,c.name+' '+o.type+' '+o.id+' '+side)
        assert(!s.rail&&!s.air)
      }
      assert(s.events.some(e=>e.kind==='scrape'))
      tries++
    }
  }
  assert(tries>400)
})
test('normal rail approaches lock, high ollies clear the bar and ground contact slides along the snake rail',()=>{
  const s=create(12,true),bar=s.obs.find(o=>o.type==='rail'&&o.a===0)
  s.obs=[bar]
  face(s,bar,-3.4,0,PI/2)
  advance(s,{jump:true});steps(s,36)
  assert(across(s,bar)>1&&!s.rail&&s.air>.8)
  assert(!s.events.some(e=>e.kind==='scrape'))
  const b=create(18,true),p=onCurve(freightRail,freightRail.length*.48)
  b.x=p.x-cos(p.direction)*1.1;b.z=p.z+sin(p.direction)*1.1
  b.heading=p.direction+PI/2;b.v=10
  steps(b,14)
  assert(b.events.some(e=>e.kind==='scrape'))
  assert(!b.rail)
})
test('an open rail end lifts without input and a tap just off the end upgrades the hop',()=>{
  for(const input of ['ride','early','late']){
    const s=create(12,true),g=new Gestures()
    while(!s.rail&&s.tick<600)advance(s)
    assert(s.rail)
    const end=s.rail.length
    while(s.rail&&s.railDist<end-.25)advance(s)
    if(input!=='early')while(s.rail)advance(s)
    if(input==='late')steps(s,4)
    if(input!=='ride'){
      g.begin(7,305,480,412,867,100,s);g.end(7,151,s)
      advance(s,g.read(151,s))
    }
    assert(s.air>0&&!s.rail&&!s.turn)
    let top=0
    for(let i=0;i<48;i++){advance(s);top=Math.max(top,height(s))}
    if(input==='ride')assert(top>1&&top<1.3)
    else assert(top>1.8&&!s.crashes)
  }
})
test('all three pool rims support high airs, re-entry, rollovers, grinds and catches on descent',()=>{
  for(const line of rims)for(let j=0;j<18;j++){
    const p=onCurve(line,line.length*(j+.3)/18)
    for(const action of ['air','ride','grind','land','late','drop','transfer']){
      const s=create(15,true)
      s.x=p.x+cos(p.direction)*3.1;s.z=p.z-sin(p.direction)*3.1
      s.heading=p.direction-PI/2;s.v=10.25
      let peak=-3,launched=false,dropped=false,ok=false
      for(let i=0;i<229;i++){
        const y=height(s)
        const manual=!s.rail&&(action==='grind'||action==='drop'&&!dropped||action==='land'&&s.air>0&&s.vy<0)
        let jump=i===(action==='late'?19:10)&&['air','late','land'].includes(action)
        if(action==='drop'&&s.rail&&s.railDist>2&&!dropped)jump=dropped=true
        advance(s,{jump,manual,boost:action==='transfer'})
        peak=Math.max(peak,height(s))
        assert(abs(height(s)-y)<.4)
        assert(!s.turn&&!s.crashes)
        if(s.flow.vert)launched=true
        if(action==='transfer'&&height(s)>-.02&&!s.air){ok=true;break}
        if(['grind','land'].includes(action)&&s.rail===line){ok=true;break}
        if((launched||dropped)&&!s.air&&!s.rail){
          ok=height(s)<-.2&&!['grind','land','transfer'].includes(action)
          break
        }
      }
      assert(ok,action+' at sample '+j)
      if(['air','late','land'].includes(action))assert(peak>2.9)
      if(action==='ride')assert(peak>1.8)
    }
  }
})
