import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,statSync} from 'node:fs'
import {Mesh,EMIT} from '../boards/mesh.mjs'
import {athlete} from '../boards/athlete.mjs'
import {approach,alpine,features} from '../boards/terrain.mjs'
import {district,obscures} from '../boards/district.mjs'
import {create,tour,advance} from '../boards/tour.mjs'
import {readProfile} from '../boards/profile.mjs'

const local=path=>new URL('../boards/'+path,import.meta.url)
const wasm=new WebAssembly.Module(readFileSync(local('raster.wasm')))
const api=new WebAssembly.Instance(wasm).exports
const m=new Mesh(api)
test('software renderer has no imports, clips through the near plane and resolves depth independently of order',()=>{
  assert.deepEqual(WebAssembly.Module.imports(wasm),[])
  const image=new Uint8ClampedArray(api.memory.buffer,api.pixel_ptr(),128*96*4)
  const draw=()=>api.draw(m.n,m.count,128,96,81,48,0,0,0,0,1,1,-1,0,0,0,80,0,1,1)
  const centre=()=>Array.from(image.slice(4*(48*128+64),4*(48*128+65)))
  for(let order of [[4,2],[2,4]]){
    m.reset()
    for(const z of order)m.quad([-1,-1,z],[1,-1,z],[1,1,z],[-1,1,z],z===4?0xff0000:0x00ff00,EMIT)
    draw()
    assert.deepEqual(centre(),[0,255,0,255])
  }
  m.reset()
  m.quad([-1,-1,-1],[1,-1,2],[1,1,2],[-1,1,-1],0xff00aa,EMIT)
  draw()
  assert.deepEqual(centre(),[255,0,170,255])
  m.reset();draw();assert.deepEqual(centre(),[0,0,0,0])
})

test('joint frames hit the target in every octant',()=>{
  for(const b of [[0,3,5],[-12,-5,4],[2,1,-7],[1,-2,4],[0,-1,0]]){
    m.reset()
    const a=[1,-.7,.55],h=m.link(a,b)
    m.vertex(0,h,0,0,1,0,0,0,0,0);m.pop()
    for(let i=0;i<3;i++)assert(Math.abs(m.v[i]-b[i])<.00001)
  }
})

test('all venues, rigs and trick poses fit the buffers without changing the simulation',()=>{
  for(const c of tour){
    const s=create(c.id)
    for(let k=0;k<145;k++)advance(s)
    const before=JSON.stringify(s)
    m.reset()
    const all=()=>true
    features(m,s,all,s.t)
    if(c.town)district(m,s,all,s.t,s.x,s.z-4)
    else alpine(m,s,all,s.t,false)
    for(let b of s.bots)athlete(m,b,b.suit,false,false)
    athlete(m,s,0,c.town)
    athlete(m,{...s,air:2,grabbing:true,move:c.town?'Kickflip':'Method',style:2.1},1,c.town)
    assert.equal(m.level,0)
    assert(m.n>8000&&m.n<=api.available(),c.name+' vertices '+m.n)
    assert(m.count>14000&&m.count<=api.capacity(),c.name+' indices '+m.count)
    assert(m.i.subarray(0,m.count).every(i=>i<m.n),c.name)
    assert(m.v.subarray(0,10*m.n).every(Number.isFinite),c.name)
    assert.equal(JSON.stringify(s),before)
  }
})

test('both faces of park ramps and the mountain approach meet the physical launch lip',()=>{
  for(const c of tour){
    const s=create(c.id)
    for(const o of s.obs)if(o.type==='ramp'){
      const half=c.town?o.length/2:9
      assert.equal(approach(s,o.x,o.z),1.27)
      for(let j of c.town?[-1,1]:[-1]){
        const d=half*j/2
        const y=approach(s,o.x+d*(o.sin||0),o.z+d*(o.cos??1))
        assert(Math.abs(y-1.27*.5**1.55)<.001,c.name)
      }
    }
  }
})

test('a storefront between the camera and the rider is cut away on a bank turn',()=>{
  const b=create(9).blocks[0],z=b.z-b.hl-1.66
  assert(obscures(b,b.x,z,b.x,z+4.6))
  assert(!obscures(b,b.x,z,b.x,z-4.6))
  assert(!obscures(b,b.x,z,b.x+4.6,z))
})

test('save migration and graphics modes preserve records and reject invalid selections',()=>{
  const record={time:39,medal:2,mark:2}
  for(const graphics of ['auto','detail','speed','classic',undefined,1,'unknown']){
    const state=readProfile(JSON.stringify({graphics,records:{0:record}}))
    assert.equal(state.graphics,['detail','speed','classic'].includes(graphics)?graphics:'auto')
    assert.deepEqual(state.records[0],record)
  }
})

test('packaged texture layers and skies use local WebP files',()=>{
  for(let id of ['concrete_floor','concrete_floor_02','red_brick','snow_02','oak_wood_planks','denim_fabric',
    'kloofendal_48d_partly_cloudy_puresky','venice_sunset','lago_disola']){
    const asset=local('materials/'+id+'.webp')
    assert(statSync(asset).size>1000)
    assert.equal(readFileSync(asset).toString('ascii',8,12),'WEBP')
  }
})
