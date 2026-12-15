import { textures } from './acoustics.ts'
import { setIndex, type Draw } from './arcana.ts'
import { glowMs, turnStartMs } from './layout.ts'

type Event = 'open' | 'close' | 'pick' | 'read'
const random = Math.random

// One stereo room for all sounds. Only the sound button creates a context.
class Soundscape {
  private readonly ctx: BaseAudioContext
  private readonly sample: ReturnType<typeof textures>
  private readonly hall: ConvolverNode
  private readonly master: GainNode
  private readonly pending = new Map<AudioBufferSourceNode, number>()
  private active = true

  constructor(ctx: BaseAudioContext) {
    this.ctx = ctx
    this.sample = textures(ctx)
    this.master = ctx.createGain()
    this.master.gain.value = 0
    const lowCut = ctx.createBiquadFilter()
    lowCut.type = 'highpass'
    lowCut.frequency.value = 48
    lowCut.Q.value = -3
    this.master.connect(lowCut).connect(ctx.destination)
    this.hall = ctx.createConvolver()
    this.hall.normalize = false
    // Direct sound follows the card. Reflected sound fills both ears.
    this.hall.channelCount = 1
    this.hall.channelCountMode = 'explicit'
    this.hall.buffer = this.sample.hall
    this.hall.connect(this.master)
  }

  private spatial(node: AudioNode, pan: number, wet: number) {
    const panner = this.ctx.createStereoPanner()
    panner.pan.value = pan
    const send = this.ctx.createGain()
    send.gain.value = wet
    node.connect(panner).connect(this.master)
    panner.connect(send).connect(this.hall)
    return panner.pan
  }

  // Very slow, independent air currents change shape and direction. The
  // oscillators modulate parameters only, never the audio output directly.
  private wind(hz: number, width: number, level: number, pan: number, seconds: number) {
    const c = this.ctx
    const src = c.createBufferSource()
    src.buffer = this.sample.noise
    src.loop = true
    src.playbackRate.value = .73 + random() * .34
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = hz
    filter.Q.value = width
    const gain = c.createGain()
    gain.gain.value = level
    src.connect(filter).connect(gain)
    const position = this.spatial(gain, pan, .44)
    const drift = c.createOscillator()
    drift.frequency.value = 1 / seconds
    for (const [param, range] of [[filter.frequency, hz * .24], [gain.gain, level * .37], [position, .25]] as const) {
      const depth = c.createGain()
      depth.gain.value = range
      drift.connect(depth).connect(param)
    }
    drift.start()
    src.start(0, random() * src.buffer.duration)
  }

  private playAt(src: AudioBufferSourceNode, at: number, offset = 0) {
    this.pending.set(src, at)
    src.onended = () => this.pending.delete(src)
    src.start(at, offset)
  }

  // A shaped burst of air can be a close paper edge or a long, distant gust.
  private air(at: number, duration: number, from: number, to: number, level: number,
    pan: number, attack = .18, wet = .4, endPan = pan) {
    const c = this.ctx
    const src = c.createBufferSource()
    src.buffer = this.sample.noise
    src.loop = true
    const filter = c.createBiquadFilter()
    filter.type = 'bandpass'
    filter.Q.value = .88
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + duration)
    const gain = c.createGain()
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(level, at + duration * attack)
    gain.gain.exponentialRampToValueAtTime(.0001, at + duration)
    src.connect(filter).connect(gain)
    const position = this.spatial(gain, pan, wet)
    position.setValueAtTime(pan, at)
    position.linearRampToValueAtTime(endPan, at + duration * .8)
    this.playAt(src, at, random() * src.buffer.duration)
    src.stop(at + duration)
  }

  private impact(buffer: AudioBuffer, at: number, pan: number, level: number, wet: number) {
    const src = this.ctx.createBufferSource()
    src.buffer = buffer
    src.playbackRate.value = .69 + random() * .38
    const gain = this.ctx.createGain()
    gain.gain.value = level
    this.spatial(src.connect(gain), pan, wet)
    this.playAt(src, at)
  }

  private scatter(at: number, pan: number, level: number, wet = 1.05) {
    this.impact(this.sample.frost, at, pan, level, wet)
  }

  private element(id: number, at: number, pan: number, weight: number) {
    switch (setIndex(id)) {
      case 1: this.impact(this.sample.sparks, at, pan, .36 * weight, .5); break
      case 2: this.impact(this.sample.dew, at, pan, .084 * weight, 1.25); break
      case 3: this.air(at, .81, 2860, 515, .095 * weight, pan, .24, .78, pan * .38); break
      case 4: this.impact(this.sample.sand, at, pan, .61 * weight, .54); break
      default: this.scatter(at, pan, .061 * weight, 1.35)
    }
  }

  private drop(at: number, pan: number, level: number) {
    const src = this.ctx.createBufferSource()
    src.buffer = this.sample.dew
    src.playbackRate.value = .68 + random() * .52
    const gain = this.ctx.createGain()
    gain.gain.value = level
    this.spatial(src.connect(gain), pan, 1.45)
    // The audio clock pauses with a hidden tab. Never accumulate timers or
    // release a backlog of droplets when the listener comes back.
    src.onended = () => {
      if (this.active) this.drop(this.ctx.currentTime + 7 + random() * 12, random() * 1.3 - .65, .018 + random() * .014)
    }
    src.start(at)
  }

  start() {
    const t = this.ctx.currentTime
    this.master.gain.setTargetAtTime(1.5, t, .105)
    this.wind(136, 1.6, .181, -.1, 17.3)
    this.wind(381, 4.8, .091, .52, 23.7)
    this.wind(874, 9, .051, -.59, 13.1)
    this.air(t, 1.85, 230, 1270, .128, -.22, .37, .96, .28)
    this.drop(t + .26, -.23, .061)
    this.scatter(t + .7, .31, .138, 1.5)
  }

  stop() {
    this.active = false
    this.master.gain.setTargetAtTime(0, this.ctx.currentTime, .012)
  }

  cancelMotion() {
    // Cancel unplayed cues when leaving an animation, letting room tails decay.
    for (const [src, at] of this.pending) if (at > this.ctx.currentTime) src.stop()
  }

  play(event: Event) {
    const t = this.ctx.currentTime
    if (event === 'read') {
      this.air(t, .88, 1590, 300, .139, .4, .19, .58, -.36)
      this.scatter(t + .16, -.21, .048)
    } else if (event === 'open') {
      this.air(t, .72, 640, 1800, .102, -.12, .27, .66, .15)
    } else if (event === 'close') {
      this.air(t, .29, 1250, 360, .1, -.1)
    } else {
      this.air(t, .21, 2100 + random() * 340, 770, .113, 0, .12, .2)
      this.air(t + .055, .17, 435, 145, .24, 0, .065)
    }
  }

  inspect(id: number) {
    this.cancelMotion()
    this.play('pick')
    this.element(id, this.ctx.currentTime + .075, 0, .41)
  }

  shuffle(reduced: boolean) {
    this.cancelMotion()
    const t = this.ctx.currentTime
    const scale = reduced ? .27 : 1
    // The two halves cross in front of the listener, then fan out.
    for (const side of [-1, 1]) {
      this.air(t, .78 * scale, 240, 980, .185, side * .57, .41, .41, -side * .52)
    }
    const n = reduced ? 7 : 19
    for (let i = 0; i < n; i++) {
      const p = i / (n - 1)
      const at = t + (.18 + p * .77 + random() * .036) * scale
      this.air(at, .055 + random() * .078, 1780 + random() * 1370, 860, .088, p - .5, .12, .21)
    }
    this.air(t + .54 * scale, .81 * scale, 795, 215, .19, -.3, .23, .67, .49)
    this.scatter(t + .75 * scale, .27, .036)
  }

  slide(direction: number) {
    const t = this.ctx.currentTime
    this.air(t, .53, 960, 420, .15, direction * .54, .37, .4, -direction * .58)
  }

  lift(order: number) {
    const t = this.ctx.currentTime
    const pan = (order - 1) * .53
    this.air(t, .41, 2180, 590, .119, 0, .16, .28, pan)
    this.air(t + .22, .4, 320, 106, .23, pan, .1, .64)
    this.scatter(t + .28, pan, .055)
  }

  reveal(cards: readonly Draw[], reduced: boolean) {
    this.cancelMotion()
    const t = this.ctx.currentTime
    const first = reduced ? .055 : (turnStartMs(0) + glowMs) / 1000
    if (!reduced) {
      this.air(t, .54, 1350, 510, .105, 0)
      this.air(t, first + .34, 125, 735, .183, 0, first / (first + .34), .8)
    }
    // A single, soft glint for instant reveals. Otherwise the sound follows
    // the foil flash of each individual card, from the past to the future.
    const count = reduced ? 1 : cards.length
    for (let i = 0; i < count; i++) {
      const at = t + (reduced ? first : (turnStartMs(i) + glowMs) / 1000)
      const pan = (i - (count - 1) / 2) * .67
      const weight = count === 1 ? 1 : .75
      this.air(at - .035, 1.49, 176, 68, .385 * weight, pan, .05, .75)
      this.air(at, 2.13, 1530, 435, .082 * weight, pan, .11, .9)
      this.scatter(at, pan, .226 * weight, 1.72)
      if (count === cards.length) {
        const suit = setIndex(cards[i].id)
        this.element(cards[i].id, at + (suit === 1 || suit === 4 ? .39 : .15), pan, weight)
      }
    }
  }
}

let context: AudioContext | undefined
let room: Soundscape | undefined

export const sound = {
  get enabled() { return !!room },
  async toggle() {
    if (context) {
      const old = context
      room?.stop()
      room = undefined
      context = undefined
      // Retire the whole graph, including any scheduled events and reverb.
      window.setTimeout(() => { void old.close().catch(() => {}) }, 100)
      return false
    }
    const ctx = context = new AudioContext()
    try {
      if (ctx.state !== 'running') await ctx.resume()
      if (context === ctx) {
        room = new Soundscape(ctx)
        room.start()
      }
      return !!room
    } catch (error) {
      if (context !== ctx) return !!room
      context = undefined
      room = undefined
      void ctx.close().catch(() => {})
      throw error
    }
  },
  play(event: Event) { room?.play(event) },
  inspect(id: number) { room?.inspect(id) },
  shuffle(reduced: boolean) { room?.shuffle(reduced) },
  slide(direction: number) { room?.slide(direction) },
  lift(order: number) { room?.lift(order) },
  reveal(cards: readonly Draw[], reduced: boolean) { room?.reveal(cards, reduced) },
  cancelMotion() { room?.cancelMotion() },
  visibility(hidden: boolean) {
    if (!context || !room) return
    if (hidden) {
      room.cancelMotion()
      void context.suspend().catch(() => {})
    } else void context.resume().catch(() => {})
  },
}
