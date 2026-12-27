// Compare two local checkouts. Run from the repository root with a trusted
// previous release directory as the first argument. No network or browser.
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import * as now from '../../boards/tour.mjs'
import * as nv from '../../boards/duel.mjs'
import assert from 'node:assert/strict'

assert(process.argv[2],'Usage: node tools/boards/compare-replays.mjs ../previous-release')
const previous=name=>import(pathToFileURL(resolve(process.argv[2],'boards',name)))
const prev=await previous('tour.mjs'),pv=await previous('duel.mjs')
let count=0,ticks=0,samples=0
for(const c of prev.tour){
 assert.equal(c.name,now.tour[c.id].name)
 for(let cycle=0;cycle<4;cycle++){
   const inputs=new pv.Tape(c.id)
   const tape=inputs.encode()
   const legacy=c.town&&(tape.startsWith('ride1.')?true:['ride2.','ride3.'].find(v=>tape.startsWith(v))||false)
   const run=prev.create(c.id),next=now.create(c.id,false,legacy)
   let n=0,dir=0,rng=prev.rand(c.seed+cycle)
   while(!run.done&&n<27000){
     if(n%18===0)dir=cycle===0?0:cycle===1?Math.sin(n/351)*.42:2*rng()-1
     const k=inputs.sample(cycle===0?{}:{dir,trick:n%141===48,manual:n%615<68,jump:n%141===38,flip:n%602===84,reverse:n%917===420,brake:n%437<48,boost:n%543<110,hold:n%185<42})
     prev.advance(run,k);now.advance(next,k)
     if(n%8===0){
       for(const key of ['x','z','heading','v','score','air','combo','crashes','stars','manual','fall','balance','spin','lean','flip','vy','dx','gates'])assert.equal(next[key],run[key],key+' '+c.id)
       samples++
     }
     n++
   }
   ticks+=n
   const link=inputs.encode()
   assert(link)
   assert.deepEqual(pv.snapshot(run),nv.snapshot(next))
   assert.deepEqual(nv.replay(link),pv.snapshot(run))
   count++
 }
 console.log(c.name,count,ticks,samples)
}
console.log('Done',count,ticks,samples)
