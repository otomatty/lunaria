// Transcode the original artwork for delivery. Keep the full original resolution
// available in the gallery, with smaller variants for the animated scene and grid.
import sharp from 'sharp'
import { mkdir, access } from 'node:fs/promises'
import path from 'node:path'

const args = process.argv.slice(2)
if (!args.length || args.length % 2) throw Error('Expected pairs of source file and target art name.')
for (let index = 0; index < args.length; index += 2) {
  const [source, name] = args.slice(index, index + 2)
  if (!/^(deck\/\d{2}|back|portrait|sanctuary)$/.test(name)) throw Error('Invalid target')
  const {width,height} = await sharp(source).metadata()
  for (const [folder, size, quality] of [
    ['', width, 92],
    ...(name.startsWith('deck/') || name === 'back' ?
       [['stage', 630, 90], ['thumb', 252, 85]] : [])
  ]) {
    const file = path.join('public/art', folder, name + '.webp')
    try { await access(file); continue } catch {}
    await mkdir(path.dirname(file), {recursive:true})
    const info = await sharp(source).resize({width:size,withoutEnlargement:true})
      .webp({quality, effort: 5, smartSubsample:true}).toFile(file)
    console.log(file, width+'x'+height, info.size)
  }
}
