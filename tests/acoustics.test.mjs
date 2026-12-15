import assert from 'node:assert/strict'
import test from 'node:test'
import { textures } from '../src/acoustics.ts'

// The buffer generators only require createBuffer. Exercise the same samples
// in CI before the browser tests check the entire Web Audio graph.
function buffers(sampleRate) {
  return textures({
    sampleRate,
    createBuffer(count, length, rate) {
      assert.equal(rate,sampleRate)
      const channels=Array.from({length:count},()=>new Float32Array(length))
      return {length,channels,getChannelData:i=>channels[i]}
    },
  })
}

function energy(samples) {
  let sum=0
  for (const value of samples) sum+=value*value
  return sum
}

for (const rate of [44100,48000]) {
  test('The sanctuary has stereo reflections, a fading tail and finite effects at '+rate+' Hz',()=>{
    const samples=buffers(rate)
    const [left,right]=samples.hall.channels
    assert.equal(left.findIndex(v=>v!==0),Math.round(rate*.033))
    assert.equal(right.findIndex(v=>v!==0),Math.round(rate*.041))
    for(const ear of [left,right]){
      const first=energy(ear.subarray(0,rate))
      const last=energy(ear.subarray(ear.length-rate))
      assert.ok(first>.4 && first<1)
      assert.ok(last>0 && last<first*.0001)
    }
    for (const key of ['noise','frost','dew','sparks','sand']) {
      const data=samples[key].channels[0]
      const power=energy(data)
      assert.ok(Number.isFinite(power) && power>0,key+' has no usable sound')
      if (key!=='noise') {
        assert.ok(energy(data.subarray(-Math.round(rate*.04))) < power*.001,key+' has an abrupt tail')
      }
    }
  })
}
