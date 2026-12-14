// A proof sheet for inspecting the generated designs before packaging.
import sharp from 'sharp'
import { mkdir } from 'node:fs/promises'
const [ref,w,c,...files]=process.argv.slice(2)
if(!/^[a-zA-Z0-9_-]+$/.test(ref)) throw Error('Expected a sheet name')
await mkdir('.qa',{recursive:true})
const width=Number(w),height=Math.round(width*16/9),cols=Number(c)
const layers=await Promise.all(files.map(async (source,i)=>({
  input: await sharp(source).resize(width,height).png().toBuffer(),
  left:(i%cols)*(width+6),top:Math.floor(i/cols)*(height+6)
})))
await sharp({create:{width:cols*(width+6),height:Math.ceil(files.length/cols)*(height+6),
  channels:3,background:'#03071b'}}).composite(layers).png().toFile('.qa/pick'+ref+'.png')
