import type { Draw, Spread } from './arcana.ts'

export type Table = {
  kind: 'hero' | 'choose' | 'reveal'
  deck: Draw[]
  picked: number[]
  spread: Spread
  shuffle: number
  page: number
}

export type Pose = {
  x: number
  y: number
  z: number
  height: number
  roll: number
  yaw: number
  pitch: number
  opacity: number
}

export const clamp = (n: number, low = 0, high = 1) => Math.max(low, Math.min(high, n))
const lerp = (a: number, b: number, f: number) => a + (b - a) * f
export const smooth = (n: number) => { const t = clamp(n); return t*t*(3-2*t) }
export const cubic = (n: number) => 1 - (1-clamp(n)) ** 3
export const sine = (n: number) => (1 - Math.cos(Math.PI * clamp(n)))/2

// The foil highlight, label and sound share the same stagger, in milliseconds.
export const turnStartMs = (order: number) => 272 + order * 258
export const glowMs = 655

export function between(a: Pose, b: Pose, f: number): Pose {
  return {
    x: lerp(a.x,b.x,f), y: lerp(a.y,b.y,f), z: lerp(a.z,b.z,f),
    height: lerp(a.height,b.height,f), roll: lerp(a.roll,b.roll,f),
    pitch: lerp(a.pitch,b.pitch,f), yaw: lerp(a.yaw,b.yaw,f), opacity: lerp(a.opacity,b.opacity,f)
  }
}

function pose(x: number, y: number, z: number, height: number, roll = 0, yaw = Math.PI, pitch = 0, opacity = 1) {
  return { x, y, z, height, roll, yaw, pitch, opacity }
}

// Coordinates are expressed in projected CSS pixels relative to the stage center.
// Z controls parallax and occlusion. A positive roll rotates clockwise on screen.
export function heroPose(w: number, h: number, index: number) {
  const card = Math.min(h*.784, w*.52, 525)
  const s = index - 1
  const side = Math.abs(s)
  const spacing = Math.min(card*.602,w*.283)
  return pose(s * spacing, card * (side ? .055 : -.052), -side*card*.36,
    card * (side ? .88 : 1), s * .205, -s * .127, side ? .012 : -.023)
}

export function slotSize(w: number, h: number) {
  const narrow = w < 760
  const height = Math.min(w / 3.5, h * (narrow ? .23 : .31), 151)
  const spacing = Math.min(w * .285, height * .95 + 38)
  return { height, spacing, y: -h*.47 + height/2 }
}

export function faceSize(w: number, h: number, count: Spread) {
  const short=h<300
  // Leave a separate band for the time position, long court names and orientation.
  const label=count===1 ? (w<=760 || short ? 64 : 50) : short ? 78 : w<=760 ? 108 : 94
  const room=Math.max(76,h-label-Math.min(22,h*.05))
  const height = count === 1 ? Math.min(h*.78, w*.91, 465, room)
    : Math.min(h*.72, (w-34)/2.11, 395, room)
  const spacing = Math.min(w*.31, Math.max(169, height*.72 + 30))
  const y = Math.max((height-h)/2+5, Math.min(-Math.min(h*.087, 36), (h-height)/2-label))
  return { height, spacing, y, short }
}

// The full deck uses four fans of 20, 20, 19 and 19. Indices are stable
// when changing fans and the three chosen cards keep their original order.
export const fanCount=(size:number)=>size<=22 ? 1 : 4
export function fanRange(size:number,page:number) {
  const count=fanCount(size)
  const each=Math.floor(size/count)
  const extra=size%count
  const start=page*each+Math.min(page,extra)
  return { start, end:start+each+(page<extra?1:0) }
}
export function onPage(table:Table,i:number) {
  const {start,end}=fanRange(table.deck.length,table.page)
  return start<=i && i<end
}

export function target(table: Table, i: number, w: number, h: number): Pose {
  if (table.kind === 'hero') return heroPose(w,h,i)
  const order = table.picked.indexOf(i)
  if (table.kind === 'reveal') {
    const { height, spacing, y } = faceSize(w,h,table.spread)
    if (order === -1) return pose(i%21*4-40,h*.95,-320,80,.4,Math.PI,.75,0)
    return pose((order - (table.spread-1)/2) * spacing, y, 40, height, 0, 0)
  }
  if (order > -1) {
    const slot = slotSize(w,h)
    return pose((order-1) * slot.spacing, slot.y, 70, slot.height)
  }
  const {start,end}=fanRange(table.deck.length,table.page)
  if (i<start || i>=end) return pose((i<start?-1:1)*(w*.7+160),h*.2,-180,110,0,Math.PI,0,0)
  const dealt=table.picked.filter(n=>n>=start && n<end)
  const remaining=end-start-dealt.length
  const available=i-start-dealt.filter(n=>n<i).length
  const narrow = w < 760
  const three = table.spread === 3
  const top = three ? slotSize(w,h).height + (narrow ? 30 : 41) : 0
  const area = h - top
  const rows = narrow && area > 175 && (h>=275 || w<560) ? 2 : 1
  const per = Math.ceil(remaining/rows)
  const row = available >= per ? 1 : 0
  const rowCount = row === 1 ? remaining-per : per
  const r = (available - row * per) / Math.max(1,rowCount - 1) * 2 - 1
  const height = Math.min(three ? 245 : 295, area*(rows === 1 ? (three ? .663 : .683) : .382), w*(rows === 1 ? .222 : .31))
  const radius = Math.min(w*.475 - height*.429, (rowCount-1)*height*(h<275?.193:.123), 563)
  const tilt = Math.min(.365, radius/height*.19)
  const fall = Math.min(area*(narrow ? .064 : .192), radius*tilt*.48)
  const cy = top*.5 - fall*.5 + (rows === 1 ? 0 : (row - .5)*area*.463)
  return pose(r*radius, cy + fall*r*r, -224 + available*9.4, height, r*tilt, Math.PI, .012)
}

export function entrance(base: Pose, table: Table, index: number, elapsed: number, w: number, h: number) {
  if (table.kind === 'hero') {
    const p = cubic((elapsed-35*Math.abs(index-1))/1120)
    const top = { ...base, x: base.x*.69, y: base.y+base.height*.065, height:base.height*.93, roll:base.roll*.36, yaw:base.yaw+.235 }
    return between(top,base,p)
  }
  if (!base.opacity) return base
  // Two halves of the deck separate and cross before the cards spread to their places.
  index -= fanRange(table.deck.length,table.page).start
  const side = index%2 === 0 ? 1 : -1
  const f = clamp(elapsed/735)
  const spread = cubic((elapsed-565-index*10)/630)
  const wave = Math.sin(Math.PI*f)
  const stack = pose(
    wave*side*Math.cos(f*Math.PI)*Math.min(w*.35,340)*1.5,
    h*.076 + Math.sin(index*.55+f*Math.PI*2)*wave*29,
    -132+index*5+side*wave*38, Math.min(h*.53,w*.44,250),
    wave*(side*.35+(index-10.5)*.022), Math.PI+wave*side*.42, wave*.27, cubic(elapsed/260))
  return between(stack,base,spread)
}
