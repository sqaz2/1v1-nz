import {portSigns} from './quay.mjs'
import {PORT} from './mesh.mjs'
import {trafficData} from './harbour.mjs'
import {loadRider,decodeSkin} from './skinner.mjs'
import {ART,ASPHALT,WALL,METAL,WEAR,SHUTTER} from './mesh.mjs'
import {rand} from './tour.mjs'
import {SNOW,PAVING,GRIT,BRICK,OAK,CLOTH,PINE,NEEDLES,LEAF,SIGN,WINDOWS,BADGE,POSTER} from './mesh.mjs'

const size=512
function image(name){
  return new Promise(resolve=>{
    const img=new Image()
    img.onload=()=>resolve(img)
    img.onerror=()=>resolve(null)
    img.src=new URL('./materials/'+name+'.webp',import.meta.url).href
  })
}
function paint(fn){
  let c=document.createElement('canvas')
  c.width=c.height=size
  const g=c.getContext('2d')
  fn(g)
  return g.getImageData(0,0,size,size).data
}
function line(g,color,a,b,c,d,width){
  g.strokeStyle=color;g.lineWidth=width;g.beginPath();g.moveTo(a,b);g.lineTo(c,d);g.stroke()
}
function pine(g,heavy){
  const rng=rand(heavy?46:12)
  g.lineCap='round'
  line(g,'#362e2c',255,509,253,34,14)
  line(g,'#695854',252,509,254,14,6)
  // Back branches first. Within each whorl smaller twigs carry clumps of snow.
  for(let k=0;k<46;k++){
    let h=444-9.42*k,span=(1-k/49)**1.32
    for(let j=0;j<4;j++){
      let side=j%2?-1:1,w=side*(.2+rng()*.8)*(28+167*span),rise=(7+rng()*62)*span+2
      let dark=j<2,light=w<0&&!dark
      let base=dark?'#112634':light?'#284843':'#1a393d',snow=light?'#f0f7fc':dark?'#7896b5':'#b1cce5'
      let drift=(heavy?.84:.38)*(1.05-rng()*.58)
      line(g,base,255,h,255+w,h+rise,5)
      for(let l=0;l<29;l++){
        let t=l/29,x=255+t*w,y=h+rise*(1-(1-t)**1.7)-5*t,dx=side*(5+rng()*20)*(1.5-t)*(.3+span),dy=(rng()*29-10)*(.46+span*.7)
        line(g,base,x,y,x+dx,y+dy,5.2)
        for(let i=0;i<4;i++){
          let a=rng(),b=rng()*7
          line(g,i%2?base:light?'#48625b':'#284148',x+a*dx,y+a*dy,x+a*dx+side*(3+b),y+a*dy+3+b,1.35)
        }
        if(rng()<drift){
          line(g,snow,x-2,y-3,x+dx*.93,y+dy*.6-4,rng()*4+2)
          if(light)line(g,'#ffffff',x,y-5,x+dx*.64,y+dy*.42-6,2)
        }
      }
    }
  }
}
function canopy(g){
  const rng=rand(12)
  for(let j=0;j<64;j++){
    const a=rng()*6.28,r=rng()**.58*175,x=256+Math.sin(a)*r,y=256+Math.cos(a)*r
    line(g,'#392e2c',256,468,x,y,5)
  }
  for(let j=0;j<145;j++){
    const a=rng()*6.28,r=rng()**.52*182,x=256+Math.sin(a)*r,y=234+Math.cos(a)*r
    for(let i=0;i<125;i++){
      const b=rng()*6.28,t=52*rng()**.42,u=x+t*Math.cos(b),v=y+t*Math.sin(b),lum=16+(.53-y/900)*35+rng()*25-(v-y)*.37
      g.fillStyle='hsl('+(66+rng()*42)+',40%,'+lum+'%)';g.fillRect(u,v,3+rng()*10,3+rng()*9)
    }
  }
}
function crest(g){
  g.translate(256,256)
  g.fillStyle='#15212c'
  g.beginPath();g.arc(0,0,225,0,Math.PI*2);g.fill()
  g.lineWidth=9;g.strokeStyle='#fff5dc';g.stroke()
  g.fillStyle='#f7bc4b'
  g.beginPath();g.arc(52,-50,113,0,Math.PI*2);g.fill()
  for(let j=0;j<7;j++)line(g,'#15212c',-165,-71+j*22,191,-71+j*22,j*2+3)
  g.fillStyle='#fef9e5';g.beginPath()
  for(let [x,y] of [[-201,73],[-52,-135],[4,-53],[40,-100],[197,72],[41,-42],[30,1],[-17,-19],[-45,12],[-66,-36]])g.lineTo(x,y)
  g.fill()
  g.textAlign='center';g.font='italic 900 83px sans-serif';g.fillText('1V1',0,143)
}
function signs(g){
  g.textAlign='center'
  for(let [i,t] of ['STREETLINE','ROSS   SUPPLY','COFFEE','FROSTLINE','FINISH','FOUNDRY','PIER  07','SKY GARDEN'].entries()){
    g.fillStyle=['#191f29','#8a311b','#17584f','#0c3b72','#d43918','#392426','#273161','#44236c'][i];g.fillRect(0,64*i,512,64)
    g.fillStyle='#fff8e6';g.font='italic 900 49px sans-serif';g.fillText(t,256,50+i*64,465)
  }
}
function windows(g){
  const rng=rand(312)
  g.fillStyle='#202833';g.fillRect(0,0,512,512)
  for(let i=0;i<4;i++){
    const x=128*i,r=g.createLinearGradient(0,10,0,512)
    r.addColorStop(0,'#91b4cb');r.addColorStop(.45,'#4f758c');r.addColorStop(.69,'#253545');r.addColorStop(1,'#68727b')
    g.fillStyle=r;g.fillRect(x+5,5,117,497)
    for(let j=0;j<7;j++){
      g.fillStyle=rng()<.5?'#182637aa':'#3934349b';g.fillRect(x+5+j*16,170+rng()*121,19,161)
    }
    for(let j=0;j<6;j++){
      const y=279+rng()*112;g.fillStyle='#efb36675';g.fillRect(x+14+rng()*76,y,21,49)
    }
    line(g,'#edd3a0',x+18,110,x+100,110,6)
    line(g,'#171d26',x+4,152,x+123,152,11)
    line(g,'#d2e6ee52',x+8,6,x+8,498,5)
    line(g,'#d2e6ee22',x+52,8,x+89,498,18)
  }
}
function mural(g){
  const rng=rand(99)
  g.fillStyle='#12243c';g.fillRect(0,0,512,512)
  for(let i=0;i<85;i++){
    let x=512*rng(),y=512*rng()
    line(g,['#ed4f2a','#f0a62c','#136e92','#0b192c','#eee8d6'][i%5],x,y,x+125,y-121,3+rng()*66)
  }
  crest(g)
}
export function loadMaterials(api,street,skies,crew=[]){
  function set(id,fn,r=1,g=r,b=r,bias=0){
    new Uint8Array(api.memory.buffer,api.texture_ptr(id),4*size*size).set(paint(fn))
    api.upload(id,r,g,b,bias)
  }
  const files=[[CLOTH,'denim_fabric',1.04,.71,.567,47],[OAK,'oak_wood_planks',.71,.97,1.37,12]]
  if(street)files.push([22,'breakwater'],[23,'herringbone_pavement',1.24,1.24,1.24,4],[ART,"murals",1.0,1.0,1.0,0],[ASPHALT,'asphalt_02',1.5,1.49,1.55,4],[WALL,'concrete_slab_wall_02',1,1.05,1.14,4],
    [METAL,'rusty_corrugated_iron',1.02,1.24,1.62,19],[WEAR,'concrete_floor_painted',1.45,1.5,1.51,3],
    [SHUTTER,'painted_metal_shutter',1,1,1,-6],[PAVING,'concrete_floor',1.12,1.39,1.83,-57],[GRIT,'concrete_floor_02',.95,1.04,1.26,14],[BRICK,'red_brick',.91,1.12,1.38,0])
  else files.push([SNOW,'snow_02',.48,.48,.476,49],[GRIT,'concrete_floor_02',1.15,1.23,1.42,-9])
  const tasks=files.map(async([id,filename,...tone])=>{
    const src=await image(filename)
    if(!src)throw new Error("Material unavailable "+filename)
    set(id,g=>g.drawImage(src,0,0,512,512),...tone)
  })
  for(const name of street?['kloofendal_48d_partly_cloudy_puresky','venice_sunset']:['lago_disola']){
    tasks.push(image(name).then(src=>{skies[name]=src}))
  }
  if(street)for(let i=0;i<2;i++)tasks.push(loadRider(14+i,set).then(skin=>{crew[i]=skin}).catch(()=>{}))
  if(street){
    const read=name=>fetch(new URL('./crew/'+name+'.bin',import.meta.url)).then(r=>r.arrayBuffer())
    crew.people=[]
    for(const [i,name] of ['man','hoodie'].entries())tasks.push(read(name+'-walk').then(data=>{crew.people[i]=decodeSkin(data,14+i)}).catch(()=>{}))
    tasks.push(read('traffic').then(data=>{crew.traffic=trafficData(data)}))
  }
  set(BADGE,crest);set(SIGN,signs)
  if(street){set(PORT,portSigns);set(LEAF,canopy);set(WINDOWS,windows);set(POSTER,mural)}
  else{set(PINE,g=>pine(g,true));set(NEEDLES,g=>pine(g,false))}
  return Promise.all(tasks)
}
