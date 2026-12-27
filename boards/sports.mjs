import {cityParks,parkBlocks,parkFeatures} from './parks.mjs'
// IDs 0–5 are stable across tour versions so saved runs can still be raced.
export const sports=[
  {id:'snow',label:'Snow',name:'Snowboarding',title:'Frostline',art:'carve',icon:'<g transform="rotate(-42 12 12)"><rect x="1" y="8" width="22" height="8" rx="4"/><path d="M8 11v2m8-2v2"/></g>'},
  {id:'skate',label:'Skate',name:'Skateboarding',title:'Streetline',art:'skate',icon:'<g transform="rotate(-22 12 12)"><path d="M1 8q1 3 4 3h14q3 0 4-3"/><circle cx="6" cy="15" r="1.4"/><circle cx="18" cy="15" r="1.4"/></g>'},
]
const newSnow=[
  {name:'Crown Falls',sport:'Rail garden',kind:'park',level:'Medium',len:1240,w:12,base:23,seed:820,
    sky:'#fb9a62',ice:'#c4d3f2',shadow:'#7873b0',edge:'#fe5b26',light:'#ffefe4',
    line:[0,0,-5,-4,5,8,-2,-8,0,4,0,-8,-4,6,7,1,-6,0,3],
    goal:[4200,8800,14500],tip:'Hit the long rails. Pop off into a grab, then catch the next ramp to build your chain.'},
  {name:'Sawtooth',sport:'Summit sprint',kind:'race',level:'Expert',len:1650,w:10,base:29,seed:214,
    sky:'#83d9f6',ice:'#c4e3fd',shadow:'#4581b9',edge:'#174db2',light:'#f4fbff',
    line:[0,0,-10,7,15,6,-14,-5,7,4,-12,-14,3,18,9,-8,5,11,0,-12,6,15,2,-9,-11,1],
    pace:[31.7,30,28],goal:[3,2,1],tip:'Thread the rock gardens. Catch speed strips on the exits to outrun the pack.'},
  {name:'Aurora Pass',sport:'Night gates',kind:'gate',level:'Hard',len:1410,w:11,base:27,seed:444,
    sky:'#0e1e46',ice:'#9cbddb',shadow:'#4c6399',edge:'#0fa89a',light:'#d9f5ff',
    line:[0,1,6,9,-4,-15,-9,4,11,0,-8,-4,5,12,0,-15,-1,8,8,-5,-9,0],
    goal:[14,19,22],count:23,tip:'Follow the dashed line between the gates under the northern lights. Brake for the tightest bends.'}
]
// Each town event has its own footprint and its own timed score targets.
const towns=[
 ['Ross Plaza','Street session','Easy',90,1,9.5,164,198,[3500,9000,17500],'Follow the red brick shops. Ollie onto a rail, kickflip out and collect the five stars.'],
 ['Riverwalk','Boardwalk','Medium',75,2,10.2,140,226,[4100,10400,18400],'Skate the banks by the river. Look for the long centre rail and the ramps along the water.'],
 ['Depot Square','Rail jam','Hard',60,3,11,184,178,[5000,11900,21500],'Grind through the depot. Land on another rail after popping off for a transfer bonus.'],
].map(([name,sport,level,limit,map,base,width,length,goal,tip])=>({
  name,sport,level,limit,map,base,width,length,goal,tip,kind:'park',town:true,gear:'skate',seed:map*371,
  len:length,w:width/2,line:[0,0],edge:['#147bbb','#09827c','#eb4536'][map-1]
}))
export const extension=[...newSnow,...towns,...cityParks]
export const moves={
  snow:[['Method',.46,350],['Cork 360',.68,570],['Rodeo',.74,640]],
  skate:[['Kickflip',.44,350],['Heelflip',.46,395],['Pop shove-it',.43,315]],
}
export const doubles=[['Varial kickflip',.55,610],['Inward heel',.57,670],['360 shove-it',.52,590]]
export const styleMove=(gear,dir)=>moves[gear][dir<-.28?1:dir>.28?2:0]
export const turnLabels={snow:'Butter',skate:'Manual'}
export const slideLabels={snow:'Boardslide',skate:'50-50 grind'}

export const railStyles={snow:['Nose press','Tail press'],skate:['Boardslide','5-0 grind']}

// City blocks share a footprint with the collision surfaces and the map.
export function blocks(c){
  let list=[],w=c.w,l=c.length/2
  const block=(x,z,hw,hl,h,kind)=>list.push({x,z,hw,hl,h,kind})
  if(c.map>=7){parkBlocks(c.map,block);return list}
  for(let j of [-1,1])for(let i of [-1,1]){
    let x=w*.277*j,z=l*.371*i
    if(c.map===1)block(x,z,w*.134,l*.201,j===i?12.5:8.7,'shop')
    if(c.map===2&&j<0)block(x,z,w*.144,l*.225,i>0?8:11,'shop')
    if(c.map===3)block(x,z,w*.108,l*(i===j?.20:.106),i===j?9.5:5,'depot')
  }
  return list
}
// The middle boulevard teaches a jump. The short side streets link the outer lines.
export function plaza(c){
  let objects=[],w=c.width/2,l=c.length/2,map=c.map
  const feature=(type,x,z,a=0,length=12,r=3.45,high=false,spot,second,ledge)=>objects.push({
    type,x,z,a,sin:Math.sin(a),cos:Math.cos(a),length,r,high,id:objects.length,...(ledge?{ledge:true}:{}),...(spot===undefined?{}:{spot,second:!!second})
  })
  const ramp=(x,z,a=0,big=false,spot)=>feature('ramp',x,z,a,big?12:10,big?4.75:4,big,spot)
  const rail=(x,z,a=0,length=18,spot,second,ledge)=>feature('rail',x,z,a,length,1.43,false,spot,second,ledge)
  const pad=(x,z,a=0)=>feature('pad',x,z,a,6,2.1)
  if(map>=7){
    parkFeatures(map,{ramp,rail,pad,star:(x,z)=>feature('star',x,z,0,0,3)})
    return objects
  }
  const cross=Math.PI*.5
  ramp(0,24-l)
  ramp(0,0,0,true)
  ramp(0,l-24,0,true)
  let offset=[0,2.75,3.65,4][map]
  for(let j of [-1,1]){
    const z=l*.379*j
    rail(-j*offset,z,0,map===2?30:19)
    if(map===3){
      rail(j*offset,z-8,0,11)
      rail(j*offset,z+9,0,11)
    }else ramp(j*(offset+2.32),z)
    if(map===2&&j===1){
      for(let i of [-1,1]){rail(.293*w,i*l*.32,0,26);ramp(.293*w,i*l*.55,cross)}
    }
    const x=j*w*.59
    if(map===3)rail(x,0,0,21)
    else ramp(x,0,cross)
    for(let i of [-1,1]){
      let a=j*i,side=j*w*.64,big=a===1
      if(map===3){
        rail(side,i*l*.295,0,16)
        rail(side,i*l*.53,0,16)
      }else if(a===1)ramp(side,i*l*.38,map===4?0:-a*.23,big)
      else rail(side,i*l*.38,0,24)
      ramp(side,i*l*.736,a===1?cross:0,big)
      if(a<0&&map!==4)ramp(j*w*.315,i*l*.77,cross)
      else rail(j*w*.315,i*l*.77,cross,17)
      rail(j*w*.836,i*l*.35,0,map===2?39:22)
    }
    if(map===3||map===1)rail(j*w*.302,0,cross,19)
    else ramp(j*w*.302,0,cross,true)
    pad(j*w*.835,0)
    pad(j*w*.51,-l*.414*j)
  }
  for(let [x,z] of [[0,0],[.64,-.38],[-.64,.38],[-.315,-.77],[.315,.77]])feature('star',w*x,l*z,0,0,3)
  return objects
}
export function routes(c,add){
  if(c.kind==='race'){
    let rows=c.dirt?[0,-3,4,-1,2,-5,1,3,-2,4,-4,1,3,-4,0,2,-3,4,1,-2,4,0]
      :[0,3,-2,4,-4,1,-5,0,3,-4,4,-3,1,5,-3,3,-5,0,4,-2,0,-3,5,-4,2,0,-3,5,0,-3,2,-4,5,-3,1,0]
    rows.forEach((x,i)=>{
      let z=45+i*(c.len-90)/(rows.length-1)
      let type=i%6===3?'ramp':i%2===0?'pad':i%4===1?'rock':'fir'
      add(type,z,x,type==='pad'?2.15:type==='ramp'?3.2:1.2)
      if(!c.dirt&&i%6===1)add('fir',z,x>0?-5:5,1.1)
      if(i%6===4)add('rock',z,x<0?4:-4,1.2)
    })
  }else{
    let rows=[0,2,-2,-5,1,4,0,-4,2,5,0,-5,-2,3,1,0]
    rows.forEach((x,i)=>{
      let z=56+i*(c.len-133)/(rows.length-1)
      let grind=c.dirt?i%5===2:i%2===1
      add(grind?'rail':'ramp',z,x,grind?1.7:3.65,{big:i%3===0})
      if(i%3!==0)add(grind?'ramp':'rail',z,x>=0?-5:5,grind?3.3:1.6)
    })
  }
}
