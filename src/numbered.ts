import { ranks, suits, totalMajor } from './arcana.ts'

// Each row follows the same rank across the suits. These titles describe the
// depicted scene in this deck, without imposing a single meaning on a number.
// Marks a natural line break for narrow cards. The card and its reading
// always retain the original title.
const phrases = [
  ['創造の火が|灯る', '愛情が|あふれ出す', '真実が雲を|切り開く', '豊かさの種を|受け取る'],
  ['世界を見渡し、|道を選ぶ', '心を|通わせる', '決断をいったん|保留する', '揺れながら|両立する'],
  ['遠くへ|可能性を広げる', '仲間と喜びを|分かち合う', '胸の痛みを|受け止める', '異なる技を|重ねる'],
  ['節目を祝い、|くつろぐ', '差し出された杯を|見逃す', '考えることを|休む', '持つものを|握りしめる'],
  ['競い合い、|互いを磨く', '失ったものを|悼む', '勝利の代償を|知る', '困窮の中で|灯りを探す'],
  ['努力が|認められる', '幼い日の優しさを|思い出す', '静かな岸へ|移る', '分け与え、|支え合う'],
  ['自分の立場を|守る', '多くの夢に|心が揺れる', '知恵と隠し事の|境を問う', '育ち具合を|見極める'],
  ['物事が|一気に動く', '満たされた|場所を離れる', '思い込みに|道を塞がれる', '繰り返し|技を磨く'],
  ['逆境でも|持ちこたえる', 'かなえた望みを|味わう', '不安が夜に|膨らむ', '自分で築いた|実りを楽しむ'],
  ['責任を|背負いすぎる', '日々の幸せを|分かち合う', '限界を迎え、|夜が明ける', '豊かさを|次の世代へ渡す']
]
export const motifs = phrases.map(set=>set.map(title=>title.replace('|','')))
export function motifLines(id:number) {
  const rank=numberIndex(id)
  return phrases[rank]?.[Math.floor((id-totalMajor)/ranks.length)]?.split('|')
}

export function numberIndex(id:number) {
  const row=(id-totalMajor)%ranks.length
  return id>=totalMajor && row<motifs.length ? row : -1
}
export function numberGroup(row:number) {
  return suits.map((_,suit)=>totalMajor + ranks.length*suit + row)
}
export function motif(id:number) {
  return motifs[numberIndex(id)]?.[Math.floor((id-totalMajor)/ranks.length)]
}
