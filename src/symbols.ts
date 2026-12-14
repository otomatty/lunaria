import type {Theme} from './arcana.ts'

export type Meaning = {
  words: string[]
  message: string
  past: string
  future: string
  path: string
  themes: Record<Theme, string>
  step:string
}

export type Picture = {symbol:string, upright:Meaning, reversed:Meaning}

// The two readings share the same pictured symbols. Their advice, time positions,
// themes, and the sentence used to connect three cards are authored independently.
export function voice(words:string, message:string, past:string, future:string, path:string,
  general:string, love:string, work:string, people:string, step:string): Meaning {
  return { words:words.split(' '),message,past,future,path,
    themes:{'総合運':general,'恋愛':love,'仕事':work,'人間関係':people},step }
}

export function picture(symbol:string, upright: Meaning, reversed: Meaning) {
  return {symbol, upright, reversed}
}
