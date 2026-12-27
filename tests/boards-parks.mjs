import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {rims,onCurve,closestRim,groundY} from '../boards/lines.mjs'
import {create,advance} from '../boards/tour.mjs'
import {decodeSkin} from '../boards/skinner.mjs'
import {Mesh} from '../boards/mesh.mjs'
import {athlete} from '../boards/athlete.mjs'
import {readProfile} from '../boards/profile.mjs'
import {Gestures} from '../boards/gestures.mjs'

test('each closed pool rim wraps in either direction and locks to the approach side',()=>{
  assert.equal(rims.length,3)
  for(const line of rims){
    const p=onCurve(line,-.8),q=onCurve(line,line.length-.8)
    assert(Math.hypot(p.x-q.x,p.z-q.z)<1e-6)
    for(const sign of [-1,1]){
      const hit=closestRim(p.x,p.z,p.direction+(sign<0?Math.PI:0))
      assert.equal(hit.line,line)
      assert.equal(hit.side,sign)
    }
  }
})
test('a jump over the pool edge follows gravity in world space until contact',()=>{
  for(const rules of ['ride2.',false]){
    const s=create(15,false,rules)
    assert(groundY(s.c,0,-30)<-2)
    let n=0,landed=false
    while(s.tick<380){
      const y=s.air+groundY(s.c,s.x,s.z),v=s.vy,flying=s.air>0
      advance(s,{boost:s.z< -59})
      if(flying&&s.air&&s.z>-41&&s.z<-37){
        assert(Math.abs(s.air+groundY(s.c,s.x,s.z)-(y+v/90-8/8100))<1e-5)
        n++
      }
      if(flying&&!s.air){
        assert(groundY(s.c,s.x,s.z)<-2)
        assert.equal(s.vy,0)
        landed=true
      }
    }
    assert(n>=12&&landed)
    // After touching down the next wall now sends the rider back up.
    if(rules)assert.equal(s.air,0)
    else assert(s.flow.vert&&s.air>0&&s.events.some(e=>e.label==='Pool air'))
  }
})
test('two short airborne thumb taps queue a second trick on the new parks',()=>{
  const s=create(17),g=new Gestures()
  while(!s.air&&s.tick<400)advance(s)
  assert(s.air)
  for(let n=0;n<170;n++){
    if(n===0||n===15)g.begin(1,313,625,412,854,n*11,s)
    if(n===5||n===20)g.end(1,n*11,s)
    advance(s,g.read(n*11,s))
  }
  assert.equal(s.skills.doubles,1)
  assert.equal(s.crashes,0)
})
test('both packed rider meshes animate with finite positions and valid joint indices',()=>{
  const read=p=>readFileSync(new URL('../boards/'+p,import.meta.url))
  const api=new WebAssembly.Instance(new WebAssembly.Module(read('raster.wasm'))).exports
  const m=new Mesh(api),s=create(15)
  for(const [id,name] of [[14,'man'],[15,'hoodie']]){
    const data=Uint8Array.from(read('crew/'+name+'.bin')).buffer
    const rig=decodeSkin(data,id)
    assert.throws(()=>decodeSkin(data.slice(0,-2),id))
    assert.equal(rig.rest.length,24)
    assert(rig.indices.length>45000&&rig.indices.every(i=>i<rig.n))
    assert(rig.weights.every((w,i)=>i%8>=4||w<24))
    m.rider=rig
    const pose=air=>{
      m.reset()
      athlete(m,{...s,air,grabbing:!!air,style:air,move:'Kickflip'},1,true)
      assert(m.n>=rig.n&&m.count>=rig.indices.length)
      assert(m.i.subarray(0,m.count).every(i=>i<m.n))
      assert(m.v.subarray(0,10*m.n).every(Number.isFinite))
      return rig.transforms.slice()
    }
    assert.notDeepEqual(pose(0),pose(1.9))
  }
  assert.equal(readProfile('{"rider":1}').rider,1)
  assert.equal(readProfile('{"rider":28}').rider,0)
})
test('the opening Trestle kicker feeds a ten-metre coping grind without steering',()=>{
  const s=create(15)
  for(let t=0;t<540;t++)advance(s,{manual:s.z>-47&&s.z<-36&&!s.rail,jump:!!s.rail&&s.railDist>=10})
  assert(s.skills.coping>=10)
  assert.equal(s.crashes,0)
})
