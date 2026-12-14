// Non-musical, locally synthesized wind, paper and cloth sounds. Nothing is
// started until a direct interaction with the sound button.
class Ambience {
  private ctx?: AudioContext
  private noise?: AudioBuffer
  private out?: GainNode
  private wind: AudioBufferSourceNode[] = []
  enabled = false

  private build() {
    const c = this.ctx = new AudioContext()
    this.out = c.createGain()
    this.out.gain.value=0
    this.out.connect(c.destination)
    this.noise=c.createBuffer(2,c.sampleRate*5,c.sampleRate)
    for (let j=0;j<2;j++) {
      const wave=this.noise.getChannelData(j)
      for (let i=0;i<wave.length;i++) wave[i]=Math.random()*2-1
    }
  }

  async toggle() {
    if (!this.ctx) this.build()
    const ctx=this.ctx!
    const out=this.out!
    if(ctx.state==='suspended') await ctx.resume()
    const time=ctx.currentTime
    this.enabled=!this.enabled
    out.gain.cancelScheduledValues(time)
    out.gain.setTargetAtTime(this.enabled ? .54 : 0,time,this.enabled ? .33 : .054)
    if(!this.enabled) {
      for(const w of this.wind) w.stop(time+.45)
      this.wind=[]
      return false
    }
    for (const [freq,res,vol,rate] of [[340,.26,.175,.73],[1340,.52,.024,1.07],[125,.15,.28,.34]]) {
      const src=ctx.createBufferSource()
      src.buffer=this.noise!
      src.playbackRate.value=rate
      src.loop=true
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=freq
      filter.Q.value=res
      const gain=ctx.createGain()
      gain.gain.value=vol
      src.connect(filter).connect(gain).connect(out)
      src.start(time,Math.random()*4)
      this.wind.push(src)
    }
    this.play('open')
    return true
  }

  private brush(at:number, duration:number, hz:number, intensity:number) {
    const ctx=this.ctx!
    const gain=ctx.createGain()
    const filter=ctx.createBiquadFilter()
    const src=ctx.createBufferSource()
    src.buffer=this.noise!
    src.playbackRate.value=.74+Math.random()*.42
    filter.type='bandpass'
    filter.frequency.setValueAtTime(hz,at)
    filter.frequency.exponentialRampToValueAtTime(hz*.36,at+duration)
    filter.Q.value=.66
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.exponentialRampToValueAtTime(intensity,at+duration*.16)
    gain.gain.exponentialRampToValueAtTime(.0001,at+duration)
    src.connect(filter).connect(gain).connect(this.out!)
    src.start(at,Math.random()*2)
    src.stop(at+duration)
  }

  play(event:'shuffle'|'turn'|'open'|'pick'|'close') {
    if(!this.enabled || !this.ctx || this.ctx.state!=='running') return
    const now=this.ctx.currentTime
    if(event==='shuffle') {
      this.brush(now,1.23,430,.27)
      for(let i=0;i<19;i++) this.brush(now+Math.random()*.95,.052+Math.random()*.13,1900+Math.random()*1100,.083)
    } else if(event==='turn') {
      this.brush(now,.51,1200,.113)
      this.brush(now+.23,1.8,690,.22)
      this.brush(now+.55,1.4,3100,.038)
    } else if(event==='open') {
      this.brush(now,.69,980,.12)
    } else if(event==='close') {
      this.brush(now,.15,800,.075)
    } else {
      this.brush(now,.25,2450,.12)
      this.brush(now+.16,.13,480,.19)
    }
  }

  visibility(hidden: boolean) {
    if (this.ctx && this.enabled) {
      if (hidden) void this.ctx.suspend().catch(()=>{})
      else void this.ctx.resume().catch(()=>{})
    }
  }
}
export const sound = new Ambience()
