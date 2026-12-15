// Procedural sound effects. The same short buffers supply the web and offline
// editions, without downloading recordings or touching the microphone.
const random = Math.random

function hall(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate
  const impulse = ctx.createBuffer(2, Math.ceil(rate * 4.6), rate)
  for (let ear = 0; ear < 2; ear++) {
    const side = impulse.getChannelData(ear)
    // The first discrete reflections arrive from the walls, then scatter.
    // The left and right tails are independent. Treble dies out first.
    const taps = ear ? [.041, .067, .099, .144] : [.033, .076, .111, .138]
    const first = Math.floor(rate * .058)
    let low = 0, energy = 0
    const decay = Math.exp(-7 / (rate * 4.5))
    let envelope = 1
    for (let i = first; i < side.length; i++) {
      envelope *= decay
      low += (.13 + .64 * envelope * envelope) * (random() * 2 - 1 - low)
      const sample = low * envelope * Math.min(1, (i-first) / (rate * .09))
      side[i] = sample
      energy += sample * sample
    }
    const scale = .78 / Math.sqrt(energy)
    for (let i = first; i < side.length; i++) side[i] *= scale
    taps.forEach((delay, i) => { side[Math.round(delay * rate)] += [.22, -.18, .14, .11][i] })
  }
  return impulse
}

// A scatter of tiny glass impacts. Each fragment has a different size,
// an inharmonic second resonance and a rapidly damped, noisy attack.
function frost(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * 2.35), rate)
  const wave = buffer.getChannelData(0)
  for (let i = 0; i < 87; i++) {
    const delay = i === 0 ? 0 : .025 + random() ** 1.34 * 1.48
    const start = Math.floor(delay * rate)
    const speed = 2 * Math.PI * (i === 0 ? 1240 + random() * 360 : 1080 + 2390 * random()) / rate
    const scatter = 1.52 + random() * .65
    const decay = Math.exp(-1 / (rate * (.035 + random() * .061)))
    const attack = rate * (i === 0 ? .007 : .016 + random() * .033)
    let level = (i === 0 ? .30 : .034 + .082 * random()) * Math.exp(-1.97 * delay)
    const a = 2 * Math.cos(speed), b = 2 * Math.cos(speed * scatter)
    let x = 0, y = 0, lastX = -Math.sin(speed), lastY = -Math.sin(speed * scatter)
    for (let j = 0; level > .0001 && start+j < wave.length; j++) {
      const hit = x + .26 * y + .07 * (random() - .5)
      wave[start+j] += level * Math.min(1, j / attack) * hit
      const nextX = a * x - lastX, nextY = b * y - lastY
      lastX = x; x = nextX
      lastY = y; y = nextY
      level *= decay
    }
  }
  return buffer
}

// Air bubbles under a falling drop: the shrinking cavity raises the frequency
// over a few milliseconds. A quieter spray follows the initial splash.
function dew(ctx: BaseAudioContext) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * .45), rate)
  const wave = buffer.getChannelData(0)
  for (let i = 0; i < 6; i++) {
    const start = i === 0 ? 0 : Math.floor(rate * (.014 + random() ** 2 * .13))
    const speed = 2 * Math.PI * (i === 0 ? 690 : 1100 + random() * 1800) / rate
    const decay = Math.exp(-1 / (rate * (i === 0 ? .038 : .013)))
    let phase = 0, level = i === 0 ? .8 : .13
    for (let j = 0; level > .0001 && start+j < wave.length; j++) {
      const t = j / rate
      phase += speed * (1 + .8 * (1 - Math.exp(-t * 34)))
      wave[start+j] += Math.min(1, t * 360) * level * (Math.sin(phase) + .18 * (random() - .5))
      level *= decay
    }
  }
  return buffer
}

// Small, irregular transients. Sparks pop individually, while sand falls
// in a much denser stream of softer grains.
function grains(ctx: BaseAudioContext, sparks: boolean) {
  const rate = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.ceil(rate * .89), rate)
  const wave = buffer.getChannelData(0)
  for (let i = 0; i < (sparks ? 14 : 460); i++) {
    const delay = .73 * random() ** 1.4
    const start = Math.floor(rate * delay)
    const decay = Math.exp(-1 / (rate * (sparks ? .0032 : .0013)))
    let level = (sparks ? .7 : .22) * (.3 + random() * .7) * Math.exp(-delay * 3)
    let low = 0
    for (let j = start; level > .0001 && j < wave.length; j++) {
      low += (sparks ? .58 : .31) * (random() * 2 - 1 - low)
      wave[j] += low * level
      level *= decay
    }
  }
  return buffer
}

export function textures(ctx: BaseAudioContext) {
  const noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 6.7), ctx.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
  return { noise, hall: hall(ctx), frost: frost(ctx), dew: dew(ctx),
    sparks: grains(ctx, true), sand: grains(ctx, false) }
}
