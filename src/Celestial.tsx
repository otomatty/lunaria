import { useEffect, useRef, memo } from 'react'
import { asset } from './paths.ts'

export function Star({ size=20, className='' }: { size?:number, className?:string }) {
  return <svg className={className} width={size} height={size} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
    <path d="M20 0C21.6 15.6 24.4 18.4 40 20C24.4 21.6 21.6 24.4 20 40C18.4 24.4 15.6 21.6 0 20C15.6 18.4 18.4 15.6 20 0Z"/>
    <path d="M7 7L20 17L33 7L23 20L33 33L20 23L7 33L17 20Z" />
  </svg>
}

export function Emblem() {
  return <svg viewBox="0 0 54 54" height="48" width="48" fill="currentColor" aria-hidden="true">
    <path d="M22.5 5.8A21.1 21.1 0 1 0 47.5 33.2A19.5 19.5 0 0 1 22.5 5.8Z"/>
    <path d="M33.7 1.8 Q35.5 16.9 47 18 Q35.5 19 33.7 34 Q32 19 20.5 18 Q32 16.9 33.7 1.8ZM24.5 9.4 33.7 16 42.8 9.4 36 18 42.8 26.5 33.7 20 24.5 26.5 31 18Z"/>
    <path d="M9 4q.6 5.4 5 6-4.4.6-5 6-.6-5.4-5-6 4.4-.6 5-6M46 4l1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>
    <g fill="none" stroke="currentColor"><path d="M42 41A23 23 0 0 1 7 16" strokeWidth=".7"/><circle cx="21" cy="27" r="1"/></g>
    <circle cx="47.7" cy="26" r="1.3"/><circle cx="18" cy="7" r=".8"/>
  </svg>
}

export function PhaseMark() {
  return <div className="phase-mark" aria-hidden="true">
    <i/>
    <svg viewBox="0 0 162 34" fill="currentColor">
      <g id="phase-half">
        <path d="M10 12Q11 16 15 17Q11 18 10 22Q9 18 5 17Q9 16 10 12"/>
        <path d="M41 8a9.36 9.36 0 1 0 0 18A11.7 11.7 0 0 1 41 8Z"/>
        <circle cx="57" cy="17" r="1.25"/>
      </g>
      <use href="#phase-half" transform="translate(162 0) scale(-1 1)" />
      <circle cx="81" cy="17" r="9.8" stroke="currentColor" strokeWidth=".9" fill="none" />
      <circle cx="81" cy="17" r="7.4" />
      <path d="M81 0L82 4L81 6L80 4ZM81 34L82 30L81 28L80 30Z"/>
    </svg>
    <i/>
  </div>
}

export function Filigree() {
  return <svg width="72" height="28" viewBox="0 0 72 28" fill="none" aria-hidden="true" className="vine">
    <path stroke="currentColor" strokeWidth=".8" d="M72 14H48M35 14H0M41 13Q52 14 59 6Q56 13 43 14Q56 15 59 22Q52 14 41 15"/>
    <path fill="currentColor" d="M41 3Q42 13 50 14Q42 15 41 25Q40 15 32 14Q40 13 41 3ZM22 11L25 14L22 17L19 14ZM65 11L68 14L65 17L62 14Z"/>
  </svg>
}

// A network of orbits drawn to the same center as the floating plates.
export const Astrolabe = memo(function Astrolabe() {
  return <div className="astrolabe" aria-hidden="true">
    <svg viewBox="-500 -310 1000 620" fill="none" stroke="currentColor" strokeWidth="1" overflow="visible">
      <defs>
        <linearGradient id="orbit-gold" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#fcde9f" stopOpacity="0"/>
          <stop offset=".2" stopColor="#fcde9f" stopOpacity=".9"/>
          <stop offset=".7" stopColor="#fcde9f"/>
          <stop offset="1" stopColor="#fbda91" stopOpacity="0"/>
        </linearGradient>
        <g id="day-star" stroke="none" fill="#ffe6a1">
          <path d="M0 -18Q1 -1 12 0Q1 1 0 18Q-1 1 -12 0Q-1 -1 0 -18Z"/>
          <path d="M-8 -8L0 -2L8 -8L2 0L8 8L0 2L-8 8L-2 0Z"/>
        </g>
        <g id="left-orbit">
          <path strokeWidth=".85" d="M-388 2A388 332 0 0 1-20-329M-376 2A376 312 0 0 1-20-310M-388 2A388 292 0 0 0-20 281" stroke="url(#orbit-gold)"/>
          <path opacity=".72" d="M-426 -1H-338M-382 -51V49M-382 -18L-365 0L-382 18L-399 0Z"/>
          <circle cx="-382" r="26" strokeWidth=".7"/>
          <circle cx="-382" r="44" strokeWidth=".6" opacity=".42"/>
          <circle cx="-382" r="38" strokeWidth="1.8" strokeDasharray="1 6.45" opacity=".7"/>
          <path d="M-486 0H-415M-468 0L-459 -3L-450 0L-459 3ZM-349 -144L-385 -164M-326 -189L-343 -204M-338 142L-378 169" strokeWidth=".75"/>
          <path strokeWidth=".78" d="M-339 149Q-465 54 -399 -106T-160 -259M-471 36Q-295 -17 -307 -198" opacity=".57"/>
          <use href="#day-star" x="-382"/>
          <use href="#day-star" transform="translate(-346 -134) scale(.7)" />
          <use href="#day-star" transform="translate(-328 153) scale(.55)" />
          <circle cx="-404" cy="-96" r="4"/>
          <circle cx="-356" cy="129" r="3.4" fill="currentColor"/>
          <circle cx="-446" cy="27" r="1.8" fill="currentColor"/>
          {Array.from({length:51},(_,i)=>{
            const a = (i-29)*.034
            const len = i%5 ? 6 : 14
            return <path key={i} d={'M'+(-378*Math.cos(a))+' '+(322*Math.sin(a))+'l'+(-len*Math.cos(a))+' '+(len*Math.sin(a))} opacity=".66"/>
          })}
        </g>
      </defs>
      <g opacity=".77"><use href="#left-orbit"/><use href="#left-orbit" transform="scale(-1 1)"/></g>
      {[12,-12].map(tilt=><g key={tilt} transform={'rotate('+tilt+')'} strokeWidth=".85" opacity=".8">
        <ellipse rx="480" ry="128"/>
        <ellipse rx="454" ry="131" opacity=".5" strokeDasharray="1.2 7"/>
        <circle cx="480" r="4.5" fill="currentColor"/>
        <circle cx="-480" r="3.6" fill="currentColor"/>
      </g>)}
    </svg>
  </div>
})

function Motes({ reduced }: { reduced:boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    const el=canvas.current!
    const ctx=el.getContext('2d')
    if (!ctx) return
    let raf=0, w=0, h=0, prev=0, tick=0
    let x=0, y=0, fx=0, fy=0
    let seed=13491387
    function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
    const points=Array.from({length:237},(_,i)=>({
      x:noise(),y:noise(),z:noise(),rise:noise(),scale:noise(),phase:noise()*Math.PI*2, bright:i%8===0
    }))
    const dust = document.createElement('canvas')
    dust.width=dust.height=96
    const g=dust.getContext('2d')!
    const glow=g.createRadialGradient(48,48,0,48,48,48)
    glow.addColorStop(0,'#fff')
    glow.addColorStop(.07,'#fff7d6')
    glow.addColorStop(.21,'#ffdc88d9')
    glow.addColorStop(.4,'#ffbb5066')
    glow.addColorStop(1,'#ffb21b00')
    g.fillStyle=glow
    g.fillRect(0,0,96,96)
    const spark=new Path2D('M0 -12 Q.7 -.7 8 0 Q.7 .7 0 12 Q-.7 .7 -8 0 Q-.7 -.7 0 -12')
    function draw(now:number) {
      if (document.hidden) return
      if (!reduced) raf=requestAnimationFrame(draw)
      if (now && now-prev<32) return
      tick+=now>0?Math.min(now-prev,64)*.001:0
      prev=now
      fx+=(x-fx)*.06
      fy+=(y-fy)*.06
      ctx!.clearRect(0,0,w,h)
      ctx!.globalCompositeOperation='lighter'
      const n=Math.min(points.length,Math.max(112,w*h/4300))
      for (let i=0;i<n;i++) {
        const pt=points[i]
        const isStar=pt.bright
        const py=(((pt.y-tick*(isStar?0:.002+.009*pt.rise))%1+1)%1)*h + fy*pt.z
        const px=pt.x*w + (isStar?0:Math.sin(.42*tick+pt.phase)*11) + fx*pt.z
        const near=py>h*.36 && py<h*.79
        const opacity=(.59+.38*Math.sin(tick*(.67+pt.rise)+pt.phase))*Math.min(1,py/50,(h-py)/50)
        const away = py<h*.326 && (Math.abs(px-w/2)<Math.min(343,w*.39) || py<92)
        ctx!.globalAlpha=Math.max(0,opacity*(away?.17:near?1:.76))
        const d=(.42+pt.scale)*(.62+pt.z)
        const size=(isStar?12:5)*d
        ctx!.drawImage(dust,px-size/2,py-size/2,size,size)
        if (isStar) {
          ctx!.save()
          ctx!.fillStyle='#ffe9b5'
          ctx!.translate(px,py)
          ctx!.scale(d*.5,d*.5)
          ctx!.fill(spark)
          ctx!.restore()
        }
      }
    }
    function fit() {
      const ratio=Math.min(1.6,window.devicePixelRatio)
      w=el.clientWidth
      h=el.clientHeight
      el.width=Math.ceil(w*ratio)
      el.height=Math.ceil(h*ratio)
      ctx!.scale(ratio,ratio)
      cancelAnimationFrame(raf)
      draw(0)
    }
    function track(e:PointerEvent) { x=(e.clientX/w-.5)*25; y=(e.clientY/h-.5)*15 }
    const observer=new ResizeObserver(fit)
    observer.observe(el)
    if(!reduced) window.addEventListener('pointermove',track,{passive:true})
    document.addEventListener('visibilitychange',fit)
    return ()=>{
      observer.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove',track)
      document.removeEventListener('visibilitychange',fit)
    }
  },[reduced])
  return <canvas className="motes" ref={canvas} aria-hidden="true"/>
}

export const Sanctuary=memo(function Sanctuary({reduced}:{reduced:boolean}) {
  return <div className="sanctuary" aria-hidden="true">
    <picture>
      <source media="(max-aspect-ratio: 1/1)" srcSet={asset('portrait.webp')}/>
      <img className="temple" fetchPriority="high" src={asset('sanctuary.webp')} alt=""/>
    </picture>
    <div className="mist"/>
    <div className="candlelight"/>
    <Motes reduced={reduced}/>
  </div>
})
