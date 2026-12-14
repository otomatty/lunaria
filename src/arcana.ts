export const totalMajor = 22
export const fullDeck = 78
export type DeckSize = typeof totalMajor | typeof fullDeck

export const suits = ['ワンド', 'カップ', 'ソード', 'ペンタクル']
export const sets = ['大アルカナ', ...suits]
export const ranks = ['エース','2','3','4','5','6','7','8','9','10','ペイジ','ナイト','クイーン','キング']
const court = ['Ace','Two','Three','Four','Five','Six','Seven','Eight','Nine','Ten','Page','Knight','Queen','King']
const marks = ['A','II','III','IV','V','VI','VII','VIII','IX','X','P','Kn','Q','K']
const categories = ['Wands','Cups','Swords','Pentacles']
export const setIndex = (id:number) => id<totalMajor ? 0 : 1+Math.floor((id-totalMajor)/14)
export const shortName = (id:number) => id<totalMajor ? arcana[id].name : ranks[(id-totalMajor)%14]

export const arcana = [
  ['0', '愚者', 'The Fool'],
  ['I', '魔術師', 'The Magician'],
  ['II', '女教皇', 'The High Priestess'],
  ['III', '女帝', 'The Empress'],
  ['IV', '皇帝', 'The Emperor'],
  ['V', '教皇', 'The Hierophant'],
  ['VI', '恋人たち', 'The Lovers'],
  ['VII', '戦車', 'The Chariot'],
  ['VIII', '力', 'Strength'],
  ['IX', '隠者', 'The Hermit'],
  ['X', '運命の輪', 'Wheel of Fortune'],
  ['XI', '正義', 'Justice'],
  ['XII', '吊るされた男', 'The Hanged Man'],
  ['XIII', '死神', 'Death'],
  ['XIV', '節制', 'Temperance'],
  ['XV', '悪魔', 'The Devil'],
  ['XVI', '塔', 'The Tower'],
  ['XVII', '星', 'The Star'],
  ['XVIII', '月', 'The Moon'],
  ['XIX', '太陽', 'The Sun'],
  ['XX', '審判', 'Judgement'],
  ['XXI', '世界', 'The World'],
  ...suits.flatMap((suit,i)=>ranks.map((rank,j)=>[
    marks[j],suit+'の'+rank,court[j]+' of '+categories[i]
  ]))
].map(([roman, name, title], id) => ({ id, roman, name, title }))

export type Spread = 1 | 3
export const themes = ['総合運', '恋愛', '仕事', '人間関係'] as const
export type Theme = typeof themes[number]
export const positions = ['過去', '現在', '未来']
export type Draw = { id: number, reversed: boolean }
export type Reading = {
  key: string
  date: number
  theme: Theme
  size: DeckSize
  cards: Draw[]
}
export const orientation = (card: Draw) => card.reversed ? '逆位置' : '正位置'
export const spreadName = (count: number) => count === 1 ? '一枚引き' : '三枚引き'

/** An unbiased integer in [0, bound), including when the deck size is not a power of two. */
export function roll(bound: number) {
  if (!Number.isInteger(bound) || bound < 1 || bound > 0x100000000) throw new RangeError('Invalid bound')
  const limit = Math.floor(0x100000000 / bound) * bound
  const word = new Uint32Array(1)
  do { crypto.getRandomValues(word) } while (word[0] >= limit)
  return word[0] % bound
}

// The whole order, including orientation, is committed before the first selection.
export function shuffle(size:DeckSize=totalMajor, random=roll): Draw[] {
  const cards = arcana.slice(0,size).map(({ id }) => ({ id, reversed: random(2) === 1 }))
  for (let i = cards.length - 1; i > 0; i--) {
    const j = random(i + 1)
    const temp = cards[i]
    cards[i] = cards[j]
    cards[j] = temp
  }
  return cards
}

export function drawRest(deck:Draw[], selected:number[], count:Spread, random=roll) {
  const available=deck.map((_,index)=>index).filter(index=>!selected.includes(index))
  const all=[...selected]
  while (all.length<count && available.length) all.push(...available.splice(random(available.length),1))
  return all
}

export function makeReading(theme: Theme, cards: Draw[], size:DeckSize): Reading {
  return { key: Array.from(crypto.getRandomValues(new Uint32Array(4)), i => i.toString(16)).join('-'),
    date: Date.now(), theme, size, cards: [...cards] }
}

export const historyKey = 'lunaria.readings.v1'
export const historyLimit = 50

function validCard(card: Draw) {
  return card && typeof card.reversed === 'boolean' && Number.isInteger(card.id) && !!arcana[card.id]
}

function validReading(item: Reading) {
  return item && typeof item.key === 'string' && item.key.length > 0 && themes.includes(item.theme)
    && Number.isFinite(item.date) && item.date > 0 && item.date < 8.64e15
    && [totalMajor,fullDeck].includes(item.size)
    && Array.isArray(item.cards) && [1, 3].includes(item.cards.length) && item.cards.every(validCard)
    && item.cards.every(c=>c.id<item.size)
    && new Set(item.cards.map(c => c.id)).size === item.cards.length
}

export function parseHistory(raw: string | null): Reading[] {
  try {
    const history = JSON.parse(raw || '[]')
    return Array.isArray(history) ? history.filter(validReading).slice(0, historyLimit) : []
  } catch { return [] }
}
