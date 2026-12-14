// The portable build supplies bundled assets. The web build loads just what is on screen.
declare global {
  interface Window { lunariaFile?: (file:string)=>string }
}
export function asset(file: string) {
  return window.lunariaFile?.(file) ?? './art/' + file
}

export type ArtSize = 'stage' | 'thumb' | 'full'
export function art(id: number | 'back', size: ArtSize = 'stage') {
  const file = id === 'back' ? 'back' : 'deck/' + String(id).padStart(2, '0')
  return asset((size === 'full' ? '' : size + '/') + file + '.webp')
}
