// Input helpers run before Tape.sample. No skipped physics steps, automatic
// trick points or changes to how a recorded challenge is judged.
import {clearance} from './assist.mjs'
import {flightTime} from './skating.mjs'
import {doubles,moves,styleMove} from './sports.mjs'
const step=1/90
const basic=name=>moves.skate.some(([label])=>name===label)
export function request(s,k){
  if(!s.air||!s.trucks||s.fall)return null
  if(k.trick){
    // Include the trick that will finish before a queued move starts.
    const second=s.tricks.some(basic)||basic(s.turn?.move)
    const d=k.dir||0
    const [name,time]=second?doubles[d<-.28?1:d>.28?2:0]:styleMove('skate',d)
    return [name,time*.84]
  }
  if(k.flip)return ['Flip',.57]
  if(k.jump){
    if(!k.spinSign&&(s.trucks.grace||s.flow.autoExit&&s.flow.grace>0||flightTime(s)<.128))return null
    return ['Spin',.46]
  }
  return null
}
export function roomFor(s,seconds,room){
  const pending=s.turn?Math.ceil((1-s.turn.phase)*s.turn.duration/step)+1:0
  // A turn needs 78% of its duration to land. Allow three more ticks on
  // variable terrain, where a carve can bring the wheels down sooner.
  const margin=s.c.map>=10?3:0
  return Math.ceil(room/step-1e-8)>=pending+Math.ceil(seconds*.78/step)+margin
}
export function guardLanding(s,k,notice){
  const move=request(s,k)
  if(!move)return k
  const room=clearance(s,k,true)
  if(roomFor(s,move[1],room))return k
  notice(move[0],room)
  return {...k,flip:false,trick:false,jump:false,spinSign:0}
}

// The simulator buffers a pre-takeoff trick for .145 seconds. With assist
// enabled, keep that input here until the actual takeoff height is known.
// This also keeps the replay tape independent of the assistance settings.
export class LandingAssist{
  reset(){this.early=null}
  read(s,k,notice){
    if(!s.trucks||s.fall){this.reset();return k}
    if(!s.air&&!s.rail&&(k.trick||k.flip)){
      this.early={until:s.tick+Math.ceil(.145/step),move:{trick:k.trick,flip:k.flip,railSide:k.railSide}}
      return {...k,trick:false,flip:false,railSide:0}
    }
    if(this.early){
      if(s.tick>this.early.until)this.reset()
      else if(s.air||s.rail){
        if(!k.trick&&!k.flip)k={...k,...this.early.move}
        this.reset()
      }
    }
    return guardLanding(s,k,notice)
  }
}
