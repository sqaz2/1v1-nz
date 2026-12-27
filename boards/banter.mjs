// Indices match the numbered recordings. Keep the shuffle, cooldowns and
// Web Audio clock out of the rider state and the challenge tape.
const lines=[
  'Is my board okay?', 'That’s how I park.', 'Dude. Delete that.',
  'That was my good elbow!', 'Nailed it. With my face.', 'Cool. I can taste colors.',
  'Tell my knees I’m sorry.', 'Who waxed the pavement?', 'Nobody saw that, right?',
  'My dentist is gonna love this.', 'I think I just grew a new knee.',
  'Wait, did you get that on camera?',
  'Ahhhhhhhh! My nuts!', 'I felt the left one pop!', 'Call me Daddy? Little optimistic now.',
  'Quit laughing! I can hear you!', 'Okay, I’m good. Nope!',
  'I signed it with my ass!', 'That’s a load-bearing ass print!',
  'Buy me dinner first!', 'That rail owes me child support.',
  'Who the hell’s landing this thing?', 'I can see my bad decisions from here!',
  'Holy shit! I meant to do that!', 'That’s going on my dating profile!',
  'Somebody clip that before I eat shit!', 'My ass just called in sick.',
  'Did my teeth land the trick?', 'I think I farted on impact.',
  'My cheeks are in separate zip codes!'
]
const marks=[.19,8.6,22.7,37,53.8]
const quips={stamp:[17,18],rail:[19,20],kicker:[21,22],trick:[23,24,25]}
const clip=(ctx,id)=>fetch(new URL('./voice/'+String(id+1).padStart(2,'0')+'.mp3',import.meta.url))
  .then(r=>{if(!r.ok)throw Error('Missing reaction');return r.arrayBuffer()})
  .then(data=>ctx.decodeAudioData(data))
export class Reactions{
  constructor(){
    this.bag=[]
    this.last=-Infinity
    this.retryAt=0
    this.cache=new Map()
    this.recent={}
  }
  next(){
    if(!this.bag.length){
      const pool=lines.map((_,i)=>i).filter(i=>i<12||i>=26)
      while(pool.length)this.bag.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
      if(this.bag.at(-1)===this.previous)this.bag.unshift(this.bag.pop())
    }
    return this.bag.pop()
  }
  queue(ctx){
    if(this.loading||this.ready||ctx.currentTime<this.retryAt)return
    const id=this.next()
    this.loading=true
    clip(ctx,id).then(buffer=>{this.ready={id,buffer}})
      .catch(()=>{this.retryAt=ctx.currentTime+30}).finally(()=>{this.loading=false})
  }
  warm(ctx,id=12){
    if(this.cache.has(id))return
    this.cache.set(id,null)
    clip(ctx,id).then(buffer=>this.cache.set(id,buffer)).catch(()=>this.cache.set(id,false))
  }
  stop(){
    if(this.source){this.source.stop();this.source=null}
    this.pending=null
    this.caption=''
  }
  say(ctx,out,id,buffer){
    this.stop()
    this.last=ctx.currentTime
    const src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=buffer;gain.gain.value=.92
    src.connect(gain).connect(out)
    this.source=src
    src.onended=()=>{if(this.source===src){this.source=null;this.caption=''}}
    src.start()
    return this.caption='“'+lines[id]+'”'
  }
  event(ctx,run,kind,random=Math.random){
    const choices=quips[kind]
    if(!choices||!run?.dynamics||this.pending||ctx.currentTime-this.last<32)return
    if(kind==='trick'&&(run.landingTime!==run.t||run.tricks.length<2&&run.combo<3))return
    if(kind==='kicker'&&run.vy<10)return
    if(random()>(kind==='trick'?.34:kind==='stamp'?.22:.13))return
    const pool=choices.filter(id=>id!==this.recent[kind])
    const id=pool[Math.floor(random()*pool.length)]
    this.warm(ctx,id)
    this.pending={id,kind,until:ctx.currentTime+1.1}
  }
  play(ctx,out,run){
    if(!run?.dynamics){this.stop();this.run=null;return ''}
    if(this.run!==run){this.stop();this.run=run}
    this.queue(ctx)
    const f=run.dynamics.spill
    if(this.pending){
      const {id,kind,until}=this.pending
      if(f||ctx.currentTime>until)this.pending=null
      else if(this.cache.get(id)){
        this.recent[kind]=id
        return this.say(ctx,out,id,this.cache.get(id))
      }
    }
    if(!f?.hit||f===this.seen||f.age<Math.max(.47,f.shoulder+.23))return this.caption
    this.seen=f
    if(ctx.currentTime-this.last<32||!this.ready||!this.fits(f))return this.caption
    const {id,buffer}=this.ready
    this.ready=null;this.previous=id
    return this.say(ctx,out,id,buffer)
  }
  reel(ctx,out,cut,enabled){
    const i=marks.findLastIndex(t=>t<=cut.age)
    if(enabled&&ctx&&cut.loaded!==i){
      cut.loaded=i
      this.warm(ctx,12+Math.max(0,i))
      if(i>=0&&i<4)this.warm(ctx,13+i)
    }
    if(i<0)return ''
    const elapsed=cut.age-marks[i],id=12+i
    if(ctx&&enabled&&cut.spoken!==i&&elapsed<1.4&&this.cache.get(id)){
      cut.spoken=i
      this.say(ctx,out,id,this.cache.get(id))
    }
    return elapsed<(i?3.7:4.65)?'“'+lines[id]+'”':''
  }
  finish(ctx,f){
    this.stop();this.seen=f
    if(ctx)this.last=ctx.currentTime
  }
  fits(f){
    return this.last===-Infinity&&f.severity>=.3||Math.random()<.18+.22*f.severity
  }
}
