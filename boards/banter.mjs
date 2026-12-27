// A shuffled bag per browser session. Buffer one line at a time. Neither
// randomness nor audio playback changes rider state or a challenge replay.
const lines=[
  'Is my board okay?', 'That’s how I park.', 'Dude. Delete that.',
  'That was my good elbow!', 'Nailed it. With my face.', 'Cool. I can taste colors.',
  'Tell my knees I’m sorry.', 'Who waxed the pavement?', 'Nobody saw that, right?',
  'My dentist is gonna love this.', 'I think I just grew a new knee.',
  'Wait, did you get that on camera?'
]
export class Reactions{
  constructor(){
    this.bag=[]
    this.last=-Infinity
    this.retryAt=0
  }
  next(){
    if(!this.bag.length){
      const pool=lines.map((_,i)=>i)
      while(pool.length)this.bag.push(pool.splice(Math.floor(Math.random()*pool.length),1)[0])
      if(this.bag.at(-1)===this.previous)this.bag.unshift(this.bag.pop())
    }
    return this.bag.pop()
  }
  queue(ctx){
    if(this.loading||this.ready||ctx.currentTime<this.retryAt)return
    const id=this.next()
    this.loading=true
    const url=new URL('./voice/'+String(id+1).padStart(2,'0')+'.mp3',import.meta.url)
    fetch(url).then(r=>{
      if(!r.ok)throw Error('Missing reaction')
      return r.arrayBuffer()
    }).then(data=>ctx.decodeAudioData(data)).then(buffer=>{
      this.ready={id,buffer}
    }).catch(()=>{this.retryAt=ctx.currentTime+30}).finally(()=>{this.loading=false})
  }
  stop(){
    if(this.source){this.source.stop();this.source=null}
    this.caption=''
  }
  play(ctx,out,run){
    if(!run?.dynamics){this.stop();this.run=null;return ''}
    if(this.run!==run){this.stop();this.run=run}
    this.queue(ctx)
    const f=run.dynamics.spill
    if(!f?.hit||f===this.seen||f.age<f.shoulder+.23)return this.caption
    this.seen=f
    if(ctx.currentTime-this.last<32||!this.ready||!this.fits(f))return this.caption
    const {id,buffer}=this.ready
    this.ready=null;this.previous=id;this.last=ctx.currentTime
    const src=ctx.createBufferSource(),gain=ctx.createGain()
    src.buffer=buffer;gain.gain.value=.92
    src.connect(gain).connect(out)
    this.source=src
    src.onended=()=>{if(this.source===src){this.source=null;this.caption=''}}
    src.start()
    return this.caption='“'+lines[id]+'”'
  }
  fits(f){
    return this.last===-Infinity&&f.severity>=.3||Math.random()<.18+.22*f.severity
  }
}
