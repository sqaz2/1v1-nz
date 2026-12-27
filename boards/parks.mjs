// Two-way features, defined in metres. A common list is used by the physical
// contacts, the camera, the minimap and the route tests.
import {heights,heightObjects,heightLots} from './heights.mjs'
import {harbour,objects,lots} from './breakwater.mjs'
import {newParks,streetObjects} from './lines.mjs'
export const cityParks = [
  {name:'Lantern Pier',sport:'Night session',map:7,level:'Medium',limit:80,base:10,
    width:142,length:190,goal:[4800,11200,21000],edge:'#00ebf0',
    tip:'Ride the lit pier. The centre rail runs into a kicker. Turn onto either waterfront deck for the stars.'},
  {name:'The Foundry',sport:'Transfer jam',map:8,level:'Hard',limit:70,base:11.25,
    width:170,length:204,goal:[5600,13200,23200],edge:'#ff7937',
    tip:'Steer just right of centre for three linked rails. Ride straight for transfers or pop a flip into the gap.'},
  {name:'Sky Garden',sport:'Rooftop final',map:9,level:'Expert',limit:60,base:12,
    width:152,length:168,goal:[6500,14400,24500],edge:'#ac68ff',
    tip:'Start on the big air line. Carve around the gardens and use the diagonal rails to reach the outside stars.'}
].concat(newParks,harbour,heights).map(c=>({...c,gear:'skate',kind:'park',town:true,seed:c.map*371,len:c.length,w:c.width/2,line:[0,0]}))

export function parkBlocks(map, add) {
  if(map===14)return heightLots(add)
  if(map===13)return lots(add)
  for (const side of [-1,1]) {
    if (map===7) {
      add(31*side, -19*side, 9, 20, 7, 'pier')
      add(31*side, 44*side, 9, 9, 4.5, 'pier')
    }
    if (map===8) {
      for (const j of [-1,1]) {
        add(25*side, 45*j, 10, 17, 8+(j===side?3:0),'depot')
        add(62*side, 25*j, 7, 11, 5,'cargo')
      }
    }
    if (map===9) {
      add(31*side, 0, 13, 11, 3.1, 'garden')
      add(46*side, -46*side, 9, 8, 4.4, 'garden')
    }
  }
}
export function parkFeatures(map, {ramp,rail,pad,star}) {
  if(map===14)return heightObjects({ramp,rail,pad,star})
  if(map===13)return objects({ramp,rail,pad,star})
  if(map>=10)return streetObjects(map,{ramp,rail,pad,star})
  const cross = Math.PI/2
  if (map===7) {
    ramp(0,-68)
    rail(0,-34,0,24)
    ramp(0,-5,0,true)
    rail(-4,29,0,18)
    ramp(5,30)
    ramp(0,67,0,true)
    star(0,-5)
    for (const j of [-1,1]) {
      rail(29*j,70*j,cross,26)
      ramp(32*j,16*j,cross)
      rail(53*j,0,0,32)
      ramp(53*j,-46,0,true)
      ramp(53*j,46,0,true)
      pad(14*j,54*j)
      pad(54*j,-69*j)
      star(53*j,5*j)
      star(30*j,70*j)
    }
  } else if (map===8) {
    ramp(0,-72,0,true)
    for (const z of [-37,0,37]) rail(3.8,z,0,20)
    ramp(0,72,0,true)
    star(0,0)
    for (const j of [-1,1]) {
      for (const i of [-1,1]) {
        rail(45*j,52*i,0,22)
        ramp(45*j,78*i,0,true)
        rail(21*j,79*i,cross,17)
        ramp(76*j,28*i,0,true)
      }
      pad(45*j,-14*j)
      ramp(45*j,9*j)
      rail(25*j,0,cross,18)
      pad(76*j,0)
      star(24*j,79*j)
      star(45*j,-52*j)
    }
  } else {
    for (const z of [-55,-18,18,55]) ramp(0,z,0,true)
    star(0,-18)
    for (const j of [-1,1]) {
      rail(23*j,-38*j,-.55,25)
      rail(43*j,37*j,.69,31)
      ramp(26*j,21*j,cross,true)
      ramp(56*j,0,0,true)
      rail(33*j,65*j,cross,24)
      ramp(56*j,62*j,cross)
      pad(13*j,49*j)
      pad(63*j,-34*j)
      rail(64*j,-47*j,0,17)
      star(56*j,0)
      star(33*j,65*j)
    }
  }
}
