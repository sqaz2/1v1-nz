// A link carries a compact log of board inputs. Rebuild the run locally so
// neither a claimed score nor a set of coordinates can decide a match.
import {tour, advance, create, clock, clip, value, ghostAt} from './tour.mjs'

const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'
const actions = ['jump','flip','trick','manual','boost','brake','hold','reverse']
const maxTicks = 90 * 300
export const maxLink = 32768
export const version = 'ride5.'
const spills='ride4.'
const contacts='ride3.'
const previous='ride2.'
const original='ride1.'
const earlier=[previous,contacts,spills]
export const rulesFor=link=>link.startsWith(original)?true:earlier.find(v=>link.startsWith(v))||false

export function command(input) {
  const axis = Math.round(clip(input.dir || 0, -1, 1) * 127)
  let flags = 0
  for (let i = 0; i < actions.length; i++) if (input[actions[i]]) flags |= 1 << i
  if (input.jump) flags |= (Math.sign(input.spinSign || 0) + 1) << 8
  if (input.trick) flags |= (Math.sign(input.railSide || 0) + 1) << 10
  return (flags << 8) | (axis + 127)
}
function unpack(n) {
  const input = {dir: ((n & 255) - 127) / 127}
  for (let i = 0; i < actions.length; i++) if (n & (256 << i)) input[actions[i]] = true
  if (input.jump) input.spinSign = ((n >> 16) & 3) - 1
  if (input.trick) input.railSide = ((n >> 18) & 3) - 1
  return input
}
export class Tape {
  constructor(id,legacy=false) {
    this.id = id
    this.format = tour[id]?.town ? legacy===true?original:earlier.includes(legacy)?legacy:version : original
    this.runs = []
    this.ticks = 0
  }
  sample(input) {
    const n = command(input)
    const last = this.runs.at(-1)
    if (++this.ticks <= maxTicks) {
      if (last?.n === n) last.span++
      else this.runs.push({n, span:1})
    }
    // Record exactly the same steering resolution the simulation consumes.
    return unpack(n)
  }
  encode() {
    if (this.ticks > maxTicks) return null
    let text = this.format + alphabet[this.id]
    function write(v) {
      while (v >= 32) { text += alphabet[32 + (v & 31)]; v >>>= 5 }
      text += alphabet[v]
    }
    let prev = 127
    for (const {n,span} of this.runs) {
      const delta = (n & 255) - (prev & 255)
      const change = (n ^ prev) >> 8
      write(((span - 1) << 2) | (delta ? 1 : 0) | (change ? 2 : 0))
      if (delta) write(delta < 0 ? -delta*2-1 : delta*2)
      if (change) write(change)
      prev = n
    }
    return text.length <= maxLink ? text : null
  }
}

export function snapshot(s) {
  if (!s.done || s.free) throw Error('Finish a scored run first.')
  return {id:s.id, mark:s.mark, time:s.t, trace:s.trace}
}
const invalid = () => { throw Error('Incomplete or incompatible challenge.') }
export function replay(text) {
  if (typeof text !== 'string' || text.length > maxLink || ![original,...earlier,version].some(v=>text.startsWith(v))) invalid()
  const legacy=rulesFor(text)
  let pos = version.length
  function next() {
    if (pos >= text.length) invalid()
    const sym = alphabet.indexOf(text[pos++])
    if (sym < 0) invalid()
    return sym
  }
  function read() {
    let value = 0
    for (let shift = 0; shift <= 15; shift += 5) {
      const sym = next()
      value |= (sym & 31) << shift
      if (sym < 32) return value
    }
    invalid()
  }
  const id = next()
  if (!isBoard(tour[id])||legacy!==true&&!tour[id].town) invalid()
  const s = create(id,false,legacy)
  let axis = 127, flags = 0
  while (pos < text.length) {
    const code = read(), span = (code >> 2) + 1
    if (s.tick + span > maxTicks) invalid()
    if (code & 1) {
      const n = read()
      axis += (n & 1) ? -((n + 1) >> 1) : (n >> 1)
    }
    if (code & 2) flags ^= read()
    if (axis < 0 || axis > 254 || flags > 4095) invalid()
    const word = (flags << 8) | axis
    const input = unpack(word)
    if (command(input) !== word) invalid()
    for (let i = 0; i < span; i++) {
      if (s.done) invalid()
      advance(s, input)
      s.events.length = 0
    }
  }
  return snapshot(s)
}

export const isBoard = c => c?.gear === 'snow' || c?.gear === 'skate'
export const rule = c => c.kind === 'race' ? 'Fastest time wins. The other riders are pace markers.'
  : c.kind === 'gate' ? 'Clear the most gates. A tie goes to the faster rider.'
  : c.town ? 'Highest score wins. You each get '+c.limit+' seconds.' : 'Highest score at the finish wins.'
export function resultLabel(run) {
  const c = tour[run.id]
  return c.kind === 'race' ? clock(run.time) : c.kind === 'gate' ? run.mark+' gates · '+clock(run.time) : value(c,run.mark)
}
// Positive means the challenger wins. Compare only the precision shown.
export function compare(a,b) {
  if (a.id !== b.id) throw Error('Different courses')
  const c = tour[a.id]
  if (c.kind !== 'race' && a.mark !== b.mark) return Math.sign(a.mark - b.mark)
  if (c.kind === 'park') return 0
  return Math.sign(Math.round(b.time * 100) - Math.round(a.time * 100))
}
export function split(s, opponent) {
  const c = s.c
  if (!opponent || opponent.id !== s.id) return ''
  const frame = ghostAt(opponent.trace, s.t)
  if (c.kind === 'race' && s.t >= opponent.time) return 'Rival finished · '+clock(opponent.time)
  const other = s.t >= opponent.time ? null : frame
  let diff, unit
  if (c.kind === 'race') {
    diff = Math.round(s.z - (other?.z ?? c.len))
    unit = 'm'
  } else {
    const rival = other ? other.progress : opponent.mark
    if (!Number.isFinite(rival)) return ''
    diff = (c.kind === 'gate' ? s.gates : s.score) - rival
    unit = c.kind === 'gate' ? (Math.abs(diff)===1?'gate':'gates') : 'pts'
  }
  return diff === 0 ? 'Level' : Math.abs(diff).toLocaleString('en-US')+' '+unit+(diff>0?' ahead':' behind')
}
