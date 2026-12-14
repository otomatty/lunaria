import { useEffect, useRef, useState } from 'react'
import { arcana } from './arcana.ts'
import { art, type ArtSize } from './paths.ts'

type Surface = HTMLCanvasElement
type Context = CanvasRenderingContext2D
export type PlateId = number | 'back'
const cache = new Map<string, Promise<Surface>>()

function inks(ctx: Context) {
  const gold = ctx.createLinearGradient(0, 0, 435, 1000)
  for (const [at, color] of [
    [0, '#96612a'], [.06, '#ffecac'], [.18, '#dda04a'], [.3, '#ffe2a2'],
    [.43, '#b28540'], [.54, '#fff4bb'], [.65, '#d19e4d'], [.84, '#ffe095'],
    [.96, '#a26931'], [1, '#edd797']
  ] as const) gold.addColorStop(at, color)
  return gold
}

function star(ctx: Context, x: number, y: number, size: number) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 20, size / 20)
  ctx.fill(new Path2D('M0 -24 Q1 -3 18 0 Q1 3 0 24 Q-1 3 -18 0 Q-1 -3 0 -24Z'))
  ctx.restore()
}

function corner(ctx: Context, gold: CanvasGradient, size=1) {
  ctx.save()
  ctx.translate(22,22)
  ctx.scale(size,size)
  ctx.translate(-22,-22)
  ctx.fillStyle = '#091431'
  ctx.fill(new Path2D('M20 20H131C70 25 102 57 53 57C57 102 25 70 20 136Z'))
  ctx.lineWidth = 3.5
  ctx.strokeStyle = gold
  ctx.stroke(new Path2D('M23 180C26 74 65 110 59 60C112 65 73 25 175 23'))
  ctx.lineWidth = 1.7
  ctx.stroke(new Path2D('M27 144Q27 79 50 65Q49 50 65 50Q79 27 144 27M25 110Q53 65 45 46Q65 53 110 25'))
  ctx.fillStyle = gold
  star(ctx, 47, 47, 20)
  star(ctx, 34, 113, 7)
  star(ctx, 112, 34, 7)
  ctx.fill(new Path2D('M63 64 Q93 68 100 100 Q68 93 63 64 M58 67 Q80 94 56 115 Q66 96 58 67 M67 58 Q94 80 115 56 Q96 66 67 58'))
  ctx.restore()
}

function paint(ctx: Context, id: PlateId, image: HTMLImageElement) {
  const gold = inks(ctx)
  const navy = '#08132e'
  function line(x: number, radius: number, weight: number, tint: string | CanvasGradient) {
    ctx.beginPath()
    ctx.roundRect(x, x, 600 - x * 2, 1000 - x * 2, radius)
    ctx.lineWidth = weight
    ctx.strokeStyle = tint
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.roundRect(0, 0, 600, 1000, 28)
  ctx.clip()
  ctx.fillStyle = navy
  ctx.fillRect(0, 0, 600, 1000)
  if (id === 'back') {
    ctx.drawImage(image, 12, 12, 576, 976)
  } else {
    // Give the symbols on the numbered plates room to breathe inside the foliate frame.
    const minor = id >= 22
    const inset = minor && [40,43,44,54,57,58,59,66,69,71,72,73].includes(id)
    const y = id===26 ? 74 : inset ? 46 : (minor ? 28 : 19)
    const base = minor ? 915 : 938
    if (y>19) {
      // Tuck a quiet extension of the sky underneath the numeral so it never
      // covers a symbol. Use the top of the illustration at its natural scale.
      ctx.save()
      ctx.translate(0,2*y)
      ctx.scale(1,-1)
      const top=(y-19)*image.height/(base-y)
      ctx.drawImage(image,0,0,image.width,top,21,y,558,y-18)
      ctx.restore()
    }
    ctx.imageSmoothingQuality='high'
    ctx.drawImage(image,21,y,558,base-y)
    const shade = ctx.createLinearGradient(0, 15, 0, 953)
    shade.addColorStop(0, minor ? 'rgba(2,5,20,.8)' : 'rgba(2, 5, 20, .91)')
    shade.addColorStop(minor ? .087 : .115, 'rgba(2, 6, 20, 0)')
    shade.addColorStop(minor ? .908 : .81, 'rgba(2, 6, 20, 0)')
    shade.addColorStop(minor ? .982 : .973, 'rgba(2, 5, 20, .92)')
    shade.addColorStop(1, navy)
    ctx.fillStyle = shade
    ctx.fillRect(20, 17, 560, 930)

    ctx.fillStyle = navy
    ctx.fillRect(22, 908, 556, 74)
    for (const flip of [false,true]) {
      ctx.save()
      if (flip) { ctx.translate(600, 0); ctx.scale(-1, 1) }
      corner(ctx, gold, minor ? .57 : 1)
      ctx.translate(0, 1000)
      ctx.scale(1, -1)
      corner(ctx, gold, minor ? .64 : .78)
      ctx.restore()
    }
    line(22, 10, 4, gold)
    ctx.lineWidth = 3
    ctx.strokeStyle = gold
    ctx.stroke(new Path2D('M44 911H250Q283 912 300 896Q317 912 350 911H556'))
    ctx.lineWidth = 1.5
    ctx.stroke(new Path2D('M67 920H250Q282 922 300 904Q318 922 350 920H533'))
    ctx.fillStyle = gold
    star(ctx,300,898,13)
    // Type is drawn separately from the illustrations to keep it consistent at every size.
    const card = arcana[id]
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = '500 41px Cinzel, Georgia, serif'
    const numeralWidth = Math.max(100, ctx.measureText(card.roman).width + 40)
    ctx.save()
    ctx.translate(300, 20)
    ctx.scale(numeralWidth / 130, 1)
    const badge = new Path2D('M-96 2Q-70 6 -63 32Q-55 60 -27 58Q-9 59 0 68Q9 59 27 58Q55 60 63 32Q70 6 96 2Z')
    ctx.fillStyle = navy
    ctx.fill(badge)
    ctx.lineWidth = 3
    ctx.strokeStyle = gold
    ctx.stroke(badge)
    ctx.restore()
    ctx.fillStyle = '#ffe6ac'
    ctx.fillText(card.roman, 300, 52)
    star(ctx, 300 - numeralWidth * .76, 51, 10)
    star(ctx, 300 + numeralWidth * .76, 51, 10)
    const title=card.title.toUpperCase()
    ctx.save()
    ctx.letterSpacing=title.length>12 ? '1.4px' : '3px'
    ctx.font='500 38px Cinzel, Georgia, serif'
    const room=minor ? 437 : 406
    const ratio=Math.min(1,room/ctx.measureText(title).width)
    ctx.translate(301,949)
    ctx.scale(ratio,Math.max(.84,ratio))
    ctx.fillText(title,0,0)
    ctx.restore()
  }
  line(4, 25, 8, gold)
  line(12, 18, 2.7, gold)
  line(2, 26, 1.6, '#ffe398')
}

export function getPlate(id: PlateId, size: ArtSize = 'stage'): Promise<Surface> {
  const key = id + '-' + size
  const cached = cache.get(key)
  if (cached) {
    cache.delete(key)
    cache.set(key, cached)
    return cached
  }
  const task = (async () => {
    const img = new Image()
    img.src = art(id, size)
    await Promise.all([img.decode(), document.fonts?.load('500 38px Cinzel', 'THE MOON').catch(() => {})])
    const canvas = document.createElement('canvas')
    canvas.width = size === 'thumb' ? 300 : size === 'stage' ? 660 : 1020
    canvas.height = Math.round(canvas.width / .6)
    const ctx = canvas.getContext('2d')!
    ctx.scale(canvas.width/600,canvas.height/1000)
    paint(ctx, id, img)
    return canvas
  })().catch(err => { cache.delete(key); throw err })
  cache.set(key, task)
  // Full resolution artwork can occupy almost 7 MB of decoded memory per card.
  let count = 0
  for (const k of Array.from(cache.keys()).reverse()) {
    if (k.endsWith(size) && ++count > (size === 'thumb' ? 24 : size === 'full' ? 3 : 8)) cache.delete(k)
  }
  return task
}

export function Plate({id, size='stage', reversed=false, className=''}: {
  id: PlateId, size?: ArtSize, reversed?: boolean, className?: string
}) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let live = true
    let resize: ResizeObserver | undefined
    setFailed(false)
    getPlate(id, size).then(surface => {
      if (!live || !ref.current) return
      const el = ref.current
      const fallback = !!el.closest('.fallback')
      // Resample to the physical pixels of the page. Bilinear CSS scaling loses
      // the fine engraved strokes on small cards, especially on 1x displays.
      const paintSize = (cssWidth:number) => {
        if (!cssWidth || !live) return
        const pixels = cssWidth * (devicePixelRatio || 1) * (fallback ? 1.8 : 1)
        const width = Math.min(surface.width, Math.max(1, Math.round(pixels)))
        const height = Math.round(width/.6)
        if (el.dataset.ready && el.width===width && el.height===height) return
        el.width=width
        el.height=height
        const ctx=el.getContext('2d')!
        ctx.imageSmoothingQuality='high'
        ctx.drawImage(surface,0,0,width,height)
        el.dataset.ready='true'
      }
      resize = new ResizeObserver(entries=>paintSize(entries[0].contentRect.width))
      resize.observe(el)
      paintSize(el.clientWidth)
    }).catch(() => { if (live) setFailed(true) })
    return () => {
      live = false
      resize?.disconnect()
      if (ref.current) delete ref.current.dataset.ready
    }
  }, [id, size])
  const klass = 'plate ' + className + (reversed ? ' reversed' : '')
  if (failed) return <img className={klass} src={art(id, 'thumb')} alt={id === 'back' ? 'カードの裏' : arcana[id].name} />
  return <canvas ref={ref} className={klass} aria-hidden="true" />
}
