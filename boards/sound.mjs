// Original sequenced drum and bass loop plus board, wind and event sounds.
import {Reactions} from './banter.mjs'
const reactions=new Reactions()
let ctx,master,noise,wind,edge,next,beat=0
function bed(filter,freq){
  let source=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter()
  f.type=filter;f.frequency.value=freq;g.gain.value=0
  source.buffer=noise;source.loop=true;source.connect(f).connect(g).connect(master);source.start()
  return g
}
export function audio(on){
  try{
    if(!on)reactions.stop()
    if(!ctx&&on){
      ctx=new (window.AudioContext||window.webkitAudioContext)()
      master=ctx.createGain();master.connect(ctx.destination)
      noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
      let data=noise.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
      wind=bed('lowpass',550);edge=bed('bandpass',2800);next=0
    }
    if(!ctx)return
    if(ctx.state==='suspended'&&on)ctx.resume().catch(()=>{})
    master.gain.setTargetAtTime(on?.61:0,ctx.currentTime,.023)
  }catch{}
}
function note(freq,dur,vol,type='sine',end=0,delay=0){
  if(!ctx||!master)return
  let t=ctx.currentTime+delay,o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(freq,t)
  if(end)o.frequency.exponentialRampToValueAtTime(end,t+dur)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(vol,t+.007);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  o.connect(g).connect(master);o.start(t);o.stop(t+dur+.01)
}
function hit(freq,dur,vol,delay=0){
  let t=ctx.currentTime+delay,src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain()
  f.type='bandpass';f.frequency.value=freq;src.buffer=noise
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur)
  src.connect(f).connect(g).connect(master);src.start(t);src.stop(t+dur)
}
export function cue(type,s,force=0){
  if(!ctx)return
  if(s?.dynamics){
    if(type==='rip'){
      for(let j=0;j<9;j++)hit(1030+j*299,.033,.39-j*.017,j*.019)
      hit(330,.18,.68,.167);note(255,.089,.19,'triangle',61,.161)
      return
    }
    if(type==='crash'){hit(790,.092,.28);hit(3300,.093,.17,.046);return}
    if(type==='clatter'){
      hit(1360,.086,.28+.47*force);hit(3200,.056,.24,.027)
      note(237,.082,.13*force,'triangle',98)
      return
    }
    if(type==='slap'){
      hit(536,.14,.28+.47*force);hit(1210,.084,.41,.044)
      return
    }
    if(type==='thud'){
      hit(219,.25,.67+.54*force);hit(783,.15,.18+.4*force,.01)
      note(119,.18+.16*force,.16+.4*force,'sine',38)
      if(force>.65)hit(1900,.44,.37,.07)
      return
    }
    if(type==='brace'){hit(1304,.16,.26);return}
  }
  if(s?.flow){
    if(type==='stamp'){hit(275,.12,.54);hit(3510,.32,.45,.016);hit(5340,.22,.24,.076);return}
    if(type==='scrape'){hit(960,.18,.29);hit(2810,.14,.2);return}
    if(type==='pop'){hit(1180,.057,.42);hit(315,.088,.46,.013);return}
    if(type==='rail'){hit(2620,.102,.30);hit(760,.086,.34,.018);return}
    if(type==='land'||type==='trick'&&s.landingTime===s.t){
      const level=.37+.31*(s.impact||0)
      hit(355,.087,level);hit(795,.056,level*.65,.027)
      if(type==='land')return
    }
  }
  if(type==='rotate')note(380,.16,.09,'triangle',810)
  if(type==='rail')note(687,.2,.08,'triangle',1020)
  if(type==='pop')hit(1900,.15,.28)
  if(type==='land')hit(440,.19,.65)
  if(type==='tick'||type==='go')note(type==='go'?880:440,.34,.25)
  if(type==='power'){note(162,.38,.16,'triangle',1100);hit(1300,.28,.16)}
  if(type==='gate'||type==='trick'){note(740,.32,.21);note(1108,.34,.19,'sine',0,.085)}
  if(type==='miss')note(222,.24,.18,'triangle',110)
  if(type==='crash'){hit(540,.58,1.1);note(90,.42,.57,'sine',30)}
  if(type==='end')[370,554,660,740,1108].forEach((n,i)=>note(n,.65,.23,'triangle',0,i*.098))
  if(type==='click')note(640,.1,.15,'triangle',1000)
}
export function reaction(s,enabled){
  return ctx?reactions.play(ctx,master,enabled?s:null)||'':''
}
export function warmReel(){if(ctx)reactions.warm(ctx)}
export function quip(s,kind){if(ctx)reactions.event(ctx,s,kind)}
export function reelVoice(cut,enabled){return reactions.reel(ctx,master,cut,enabled)}
export function endVoice(f){reactions.finish(ctx,f)}
export function play(s,music){
  if(!ctx||!edge)return
  if(!s)reactions.play(ctx,master,null)
  const now=ctx.currentTime
  wind.gain.setTargetAtTime(s?s.v*.006:0,now,.12)
  const friction=s?.dynamics?.spill?.hit?Math.min(.26,s.v*.018):s?.flow?s.rail?.16:s.v*.0017+Math.abs(s.lean)*.025+Math.abs(s.flow.skid)*.14:s?s.v*.0009+Math.abs(s.lean)*.055:0
  edge.gain.setTargetAtTime(s&&!s.air?friction:0,now,s?.flow?.036:.08)
  if(!s||!music)return
  let bpm=({snow:160,skate:94})[s.c.gear]+(s.id%3)*3
  if(next<now-.05){next=now;beat=0}
  while(next<now+.095){
    let d=Math.max(0,next-now),i=beat%16,bar=Math.floor(beat/16)%8,bass=[46.25,46.25,55,51.91,41.2,41.2,55,61.74][bar]
    if([0,7,10].includes(i)||(i===14&&bar%2))note(144,.21,.39,'sine',35,d)
    if(i===4||i===12){hit(1500,.19,.24,d);note(185,.105,.15,'triangle',127,d)}
    if(i%2===0||i===15)hit(9200,i%4===2?.105:.05,.09,d)
    if([0,3,6,10,13].includes(i)){
      let f=bass*(i===6?2:1)
      note(f,.43,.22,'sine',f*.99,d);note(f*2,.19,.061,'triangle',0,d)
    }
    if([2,8,11,15].includes(i)&&bar>1){
      let f=bass*[8,12,16,12][(i+bar)%4]
      note(f,.31,.049,'triangle',0,d);note(f,.32,.019,'triangle',0,d+.18)
    }
    next+=15/bpm;beat++
  }
}
