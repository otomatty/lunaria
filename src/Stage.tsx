import { useLayoutEffect, useRef, useState } from 'react'
import { arcana, orientation, positions, setIndex, sets, shortName } from './arcana.ts'
import { getPlate, Plate, type PlateId } from './plate.tsx'
import { art } from './paths.ts'
import { between, entrance, faceSize, glowMs, onPage, sine, slotSize, smooth, target, turnStartMs, type Pose, type Table } from './layout.ts'
import { renderer } from './render.ts'

type Props = {
  table: Table
  reduced: boolean
  paused: boolean
  select: (i:number) => void
  ready: boolean
  onReady?: () => void
}

function prepareStage(host: HTMLDivElement, canvas:HTMLCanvasElement, initial:Props,
  buttons: (HTMLButtonElement|null)[], fallback:()=>void, resize:(v:[number,number])=>void) {
  let props = initial
  const count = props.table.deck.length
  const layers = props.table.deck.map(() => ({ focus:0, current:null as Pose|null, from:null as Pose|null }))
  let gl: ReturnType<typeof renderer> = null
  let live = true, width = 0, height = 0
  let raf = 0, tick = 0, start = performance.now(), ready = false
  let mouseX = 0, mouseY = 0, aimX = 0, aimY = 0, hovered = -1
  let cssMode = false, changingFan=false
  const loaded = new Set<PlateId>()
  function useFallback() {
    if (cssMode || !live) return
    cssMode = true
    canvas.hidden = true
    gl?.dispose()
    gl = null
    fallback()
    refresh()
  }

  try { gl = renderer(canvas,count,useFallback) } catch { /* perspective DOM fallback */ }
  if (!gl) useFallback()

  function ensure(id: PlateId) {
    if (loaded.has(id) || cssMode) return
    loaded.add(id)
    getPlate(id).then(source=>{
      if (live) { gl?.setImage(id,source); refresh() }
    }).catch(useFallback)
  }

  function load() {
    const table = props.table
    if (table.kind === 'hero') {
      table.deck.forEach(c=>ensure(c.id))
      void getPlate('back').catch(()=>{})
    } else {
      ensure('back')
      for (const index of table.picked) ensure(table.deck[index].id)
    }
  }

  function measure() {
    width = host.clientWidth
    height = host.clientHeight
    if (width && height) {
      gl?.setSize(width,height)
      resize([width,height])
      refresh()
    }
  }

  function track(e: PointerEvent) {
    if (e.pointerType === 'touch' || props.reduced || props.paused) return
    aimX = e.clientX/window.innerWidth * 2 - 1
    aimY = e.clientY/window.innerHeight * 2 - 1
  }

  // In a fan, the center of a card can be covered by its neighbour. The
  // interactive button occupies its *exposed strip*, and its underlay extends
  // to the full silhouette. Motion doesn't change hit testing while hovering.
  function move(el:HTMLButtonElement, base:Pose, p:Pose, strip:number) {
    const size = base.height/300
    const offset = (strip-180)/2
    const mid = 'translate3d('+(base.x-strip/2)+'px,'+(base.y-150)+'px,0) rotateZ('+base.roll+'rad) '
    el.style.zIndex = String(Math.max(1,Math.round(base.z*10)+5000))
    el.style.width=strip+'px'
    el.style.transform = mid+'scale('+size+') translateX('+offset+'px)'
    if (cssMode) {
      el.style.opacity = String(p.opacity)
      const depth = el.firstElementChild as HTMLElement | null
      if (depth) {
        // Undo the fixed hit box before applying the animated orientation.
        depth.style.transform = 'translateX('+(-offset)+'px) rotateZ('+(-base.roll)+'rad) '+
          'translate('+((p.x-base.x)/size)+'px,'+((p.y-base.y)/size)+'px) scale('+(p.height/base.height)+') '+
          'perspective(1500px) rotateZ('+p.roll+'rad) rotateX('+p.pitch+'rad) rotateY('+p.yaw+'rad)'
      }
    }
  }

  function refresh() {
    if (!raf && live && !document.hidden && !props.paused) raf = requestAnimationFrame(frame)
  }

  function frame(now:number) {
    raf = 0
    if (props.paused || document.hidden || !live || !width || !height) return
    const {table,reduced} = props
    const {kind,spread,picked} = table
    const elapsed = reduced ? 5000 : Math.max(0,now-start)
    const delta = Math.min(55,now-tick)
    const time = reduced ? 0 : now*.001
    const end = kind==='hero' ? 1150 : kind==='reveal' ? turnStartMs(spread-1)+1168 : changingFan ? 510 : table.picked.length ? 555 : 1390
    const moving = elapsed < end
    if (!moving && !reduced && delta < (hovered!==-1 ? 15 : 26)) { refresh(); return }
    tick = now
    const f = 1 - Math.exp(-delta*.009)
    mouseX += (aimX-mouseX)*f
    mouseY += (aimY-mouseY)*f
    for (let i=0;i<count;i++) {
      const order = picked.indexOf(i)
      const layer = layers[i]
      const card = table.deck[i]
      const button = buttons[i]
      const base = target(table,i,width,height)
      let p = base
      let flash = 0
      if (kind === 'reveal') {
        if (order !== -1) {
          const t = elapsed-turnStartMs(order)
          const fly = sine(elapsed/695)
          const turn = sine(t/1020)
          const initial = layer.from || base
          p = between(initial,base,fly)
          p.yaw = (1-turn)*Math.PI
          p.pitch = -.145*Math.sin(turn*Math.PI)
          p.y -= .065*base.height*Math.sin(fly*Math.PI)
          p.height *= 1+.068*Math.sin(turn*Math.PI)
          flash = Math.exp(-Math.pow((t-glowMs)/210,2))
          if (!reduced) gl?.sparkle(order,p,(t-416)/1370)
        } else {
          p = between(layer.from || base, base, smooth(elapsed/600))
        }
      } else if (changingFan && layer.from) {
        p = between(layer.from,base,sine(elapsed/505))
      } else if (!table.picked.length) {
        p = entrance(base,table,i,elapsed,width,height)
      } else if (layer.from) {
        const life = elapsed / (order !== -1 ? 535 : 395)
        p = between(layer.from,base,sine(life))
        if (order === picked.length-1) {
          p.yaw += Math.sin(Math.PI*smooth(life))*.28
          p.z += Math.sin(Math.PI*smooth(life))*170
        }
      }
      layer.current = p
      const hot = hovered===i && (kind!=='choose' || order===-1) && props.ready ? 1 : 0
      layer.focus = reduced ? hot : layer.focus + (hot-layer.focus)*(1-Math.exp(-delta*.014))
      const focus = layer.focus
      // Keep the target poses free of hover and idle displacement, so subsequent
      // transitions always begin from stable geometry.
      p = { ...p }
      if (!reduced && kind==='choose' && order===-1) {
        p.y -= focus * Math.min(33,p.height*.145)
        p.z += focus * 1.5
        p.height *= 1+focus*.055
        p.roll *= 1-focus*.27
        p.yaw -= focus*.018
      } else if (!reduced && (kind==='hero' || (kind==='reveal' && !moving && order!==-1))) {
        const hero = kind==='hero'
        const phase = i*1.61+time*1.18
        const factor = hero ? 1 : .46
        p.y += p.height * (Math.sin(phase)*.011*factor - focus*.029)
        p.x += mouseX*p.height*(hero && i===1?.031:.012)
        p.roll += Math.cos(phase*.67)*.01*factor
        p.pitch += (-mouseY*.055+Math.sin(time*.62)*.022)*factor - focus*.035
        p.yaw += (mouseX*.08 + Math.cos(phase*.43)*.045)*factor + focus*mouseX*.095
        p.height *= 1 + focus*.036
        p.z += focus * p.height*.14
      }
      const face = kind==='hero' || order!==-1 ? card.id : 'back'
      if (button) button.style.visibility = p.opacity>.001 ? 'visible':'hidden'
      if (button && (p.opacity>.001 || base.opacity>.001)) {
        let strip=180
        if(kind==='choose' && order===-1) {
          let n=i+1
          while (picked.includes(n)) n++
          if (n<count && onPage(table,n)) {
            const next=target(table,n,width,height)
            const distance = Math.hypot(next.x-base.x,next.y-base.y)
            if(next.x>base.x) strip=Math.max(18,Math.min(180,300*distance/base.height))
          }
        }
        move(button,base,p,strip)
      }
      gl?.pose(i,face,card.reversed,p,{ x:mouseX*.28, y:mouseY*.265, focus: Math.max(focus,flash), flash, time:time*.66 })
    }
    gl?.draw()
    if (!moving && !ready) {
      ready = true
      props.onReady?.()
    }
    if (!reduced && (kind!=='choose' || moving || hovered!==-1 || layers.some(l=>l.focus>.005))) refresh()
  }

  const observer = new ResizeObserver(measure)
  observer.observe(host)
  window.addEventListener('pointermove',track,{passive:true})
  document.addEventListener('visibilitychange',refresh)
  load()
  measure()
  return {
    hover(i:number) {hovered=i; refresh()},
    update(incoming:Props) {
      const old = props.table, next = incoming.table
      if (old.kind!==next.kind || old.shuffle!==next.shuffle || old.picked.length!==next.picked.length || old.page!==next.page) {
        changingFan=old.page!==next.page && old.shuffle===next.shuffle && next.kind==='choose'
        for (const l of layers) { l.from = l.current; l.focus=0 }
        hovered = -1
        start = performance.now()
        ready = false
      }
      props = incoming
      load()
      refresh()
    },
    close(){
      live=false
      cancelAnimationFrame(raf)
      observer.disconnect()
      window.removeEventListener('pointermove',track)
      document.removeEventListener('visibilitychange',refresh)
      gl?.dispose()
    }
  }
}

export function Stage(props: Props) {
  const table = props.table
  const { kind, picked, spread, deck } = table
  const [cssMode, setCssMode] = useState(false)
  const [[w,h],size] = useState<[number,number]>([0,0])
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const buttons = useRef<(HTMLButtonElement|null)[]>([])
  const director = useRef<ReturnType<typeof prepareStage>|null>(null)
  useLayoutEffect(()=>{
    const stage = prepareStage(host.current!,canvas.current!,props,buttons.current,()=>setCssMode(true),size)
    director.current = stage
    return ()=>stage.close()
  },[])
  useLayoutEffect(()=>director.current?.update(props))
  const slot = slotSize(w,h)
  const face = faceSize(w,h,spread)
  return <div className={'stage stage-'+kind} ref={host} role="group" aria-label={kind==='choose'?'山札':'タロットカード'}>
    {kind==='choose' && spread===3 && positions.map((label,i)=>
      <div key={label} className="slot" style={{
        left:w/2+(i-1)*slot.spacing,top:h/2+slot.y,width:slot.height*.6,height:slot.height
      }}><span>{label}</span></div>)}
    <canvas className="cards-3d" ref={canvas} aria-hidden="true" />
    <div className="card-targets">
      {deck.map((card,i)=>{
        const dealt = picked.includes(i)
        const interactive = props.ready && (kind==='hero' || (kind==='choose'?!dealt && onPage(table,i):dealt))
        const label = kind==='choose' ? (i+1)+'番目のカードを引く' :
          kind==='hero' ? arcana[card.id].name+'のカードを見る' :
          (dealt ? arcana[card.id].name+' '+orientation(card)+'を拡大' : '')
        return <button key={i} ref={el=>{ buttons.current[i]=el }}
          className="card-target" type="button" aria-label={label}
          aria-hidden={!interactive} disabled={!interactive}
          onPointerEnter={event=>{if(event.pointerType!=='touch') director.current?.hover(i)}}
          onPointerLeave={()=>director.current?.hover(-1)}
          onFocus={()=>director.current?.hover(i)}
          onBlur={()=>director.current?.hover(-1)}
          onClick={()=>props.select(i)}>
          {cssMode && <span className="fallback">
            {(dealt || kind==='hero') && <span className="side face"><Plate id={card.id} reversed={card.reversed}/></span>}
            <span className="side back"><img className="plate" src={art('back')} alt="" draggable={false}/></span>
          </span>}
        </button>
      })}
    </div>
    {kind==='reveal' && picked.map((index,order)=>{
      const card=deck[index]
      return <div className={'reveal-label'+(face.short?' compact':'')} style={{
        left:w/2+(order-(spread-1)/2)*face.spacing,top:h/2+face.y+face.height*.5+(face.short ? 6 : 13),
        width:spread===3 ? face.spacing-3 : Math.min(w,340), animationDelay:(turnStartMs(order)+588)+'ms'
      }} key={index}>{spread===3 && <small>{positions[order]}</small>}
          <b>{setIndex(card.id)>0 && <>{sets[setIndex(card.id)]}の<wbr/></>}{shortName(card.id)}</b><span>{orientation(card)}</span>
      </div>
    })}
  </div>
}
