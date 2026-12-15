import assert from 'node:assert/strict'
import { turnStartMs, glowMs } from '../src/layout.ts'

// Observe the real browser graph, including the final stereo mix. No system
// audio, permissions or microphone access are required.
export function monitorAudio() {
  const contexts = [], flashes = []
  let meters = []
  window.audioProbe = {
    contexts, flashes, clickedAt: 0,
    levels() {
      return meters.map(meter => {
        const data = new Float32Array(meter.fftSize)
        meter.getFloatTimeDomainData(data)
        return data.reduce((max,v)=>Math.max(max,Math.abs(v)),0)
      })
    },
  }
  document.addEventListener('click',()=>{
    window.audioProbe.clickedAt=contexts.at(-1)?.currentTime ?? 0
  },true)
  window.AudioContext = class extends AudioContext {
    constructor(...args) {
      super(...args)
      contexts.push(this)
    }
  }
  const connect = AudioNode.prototype.connect
  AudioNode.prototype.connect = function(...args) {
    if (args[0] === this.context.destination) {
      const split = this.context.createChannelSplitter(2)
      connect.call(this, split)
      meters = [0,1].map(channel => {
        const meter = this.context.createAnalyser()
        meter.fftSize = 4096
        connect.call(split, meter, channel)
        return meter
      })
    }
    return connect.apply(this,args)
  }
  const start = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function(...args) {
    // The glint is the long, non-looping texture on each foil face.
    if (!this.loop && this.buffer?.duration > 2) flashes.push(args[0])
    return start.apply(this,args)
  }
}

export async function checkSound(openCase, offline = false, reduced = false) {
  const {page,click,begin,selectThree,checkFan,showResults} = await openCase(
    offline ? 'sound-offline' : reduced ? 'sound-reduced' : 'sound',
    reduced ? 390 : 1280, reduced ? 844 : 800, {offline,motion:!reduced,monitor:true})
  const toggle=async enabled=>{
    await click('サウンド')
    await page.waitForFunction(value=>document.querySelector('.sound').getAttribute('aria-pressed')===String(value), enabled)
  }
  const state = value => page.waitForFunction(v=>window.audioProbe.contexts.at(-1)?.state===v,value)
  const audible=()=>page.waitForFunction(()=>window.audioProbe.levels().length===2 &&
    window.audioProbe.levels().every(level=>level>.0001 && level<1))
  assert.equal(await page.evaluate(()=>window.audioProbe.contexts.length),0)
  await toggle(true)
  await state('running')
  await audible()
  await page.evaluate(()=>{
    Object.defineProperty(document,'hidden',{value:true,configurable:true})
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await state('suspended')
  await page.evaluate(()=>{
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await state('running')
  await begin()
  await selectThree()
  await click('カードを混ぜる')
  await checkFan(20)
  await page.evaluate(()=>{window.audioProbe.flashes.length=0})
  await click('おまかせで引く')
  await page.locator('.stage-reveal .card-target:enabled').first().waitFor()
  const flashes=await page.evaluate(()=>window.audioProbe.flashes.map(t=>(t-window.audioProbe.clickedAt)*1000))
  const expected=reduced?[55]:[0,1,2].map(i=>turnStartMs(i)+glowMs)
  assert.ok(Math.abs(flashes[0]-expected[0])<100, 'first highlight '+flashes)
  for (const moment of expected) {
    assert.ok(flashes.some(t=>Math.abs(t-flashes[0]-(moment-expected[0]))<1), 'missing highlight '+moment)
  }
  if(reduced) assert.equal(flashes.length,1)
  await audible()
  await showResults()
  await toggle(false)
  await state('closed')
  await toggle(true)
  await audible()
  await toggle(false)
  await state('closed')
  assert.deepEqual(await page.evaluate(()=>window.audioProbe.contexts.map(c=>c.state)),['closed','closed'])
  await page.close()
  console.log('PASS sound opt-in, stereo, tab suspension, '+expected.length+' highlight(s), mute and restart'+(offline?' offline':''))
}
