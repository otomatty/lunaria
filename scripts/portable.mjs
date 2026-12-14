// Build one offline file. Only the requested artwork is decoded. In this
// edition, full-size plates also supply the 3D stage, with no external fetches.
import { build } from 'vite'
import { readFile, open } from 'node:fs/promises'
import { notices } from './licenses.mjs'

const bundle=await build({mode:'portable',logLevel:'error',build:{write:false,copyPublicDir:false,assetsInlineLimit:0}})
const files=bundle.output
const js=files.find(f=>f.type==='chunk' && f.isEntry).code
let css=String(files.find(f=>f.fileName.endsWith('.css')).source)
let html=String(files.find(f=>f.fileName==='index.html').source)
for(const f of files.filter(f=>f.fileName.endsWith('.woff2'))){
  const b64=Buffer.from(f.source).toString('base64')
  css=css.replaceAll('./'+f.fileName.split('/').pop(),'data:font/woff2;base64,'+b64)
}
if(css.includes('url(./')) throw Error('Unpacked CSS asset')
const icon=(await readFile('public/mark.svg')).toString('base64')
html=html.replace('./mark.svg','data:image/svg+xml;base64,'+icon)
  .replace(/<link rel="preload"[^>]*>/g,'')
  .replace(/<script type="module"[^>]*><\/script>/g,'')
  .replace(/<link rel="stylesheet"[^>]*>/g,()=>'<style>'+css+'</style>')
  .replace(/<\/body>[\s\S]+$/,'')
const paths=['sanctuary.webp','portrait.webp','back.webp','thumb/back.webp']
for(let i=0;i<78;i++){
  const name='deck/'+String(i).padStart(2,'0')+'.webp'
  paths.push(name,'thumb/'+name)
}

function embeddedImage(file) {
  const name=file.replace(/^stage\//,'')
  const cache=embeddedImage.cache ??= new Map()
  if(cache.has(name)) return cache.get(name)
  const payload=document.getElementById('img-'+name)
  if(!payload) throw Error('Missing image '+name)
  const bytes=typeof Uint8Array.fromBase64==='function'?
    Uint8Array.fromBase64(payload.textContent) :
    Uint8Array.from(atob(payload.textContent),char=>char.charCodeAt(0))
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/webp'}))
  cache.set(name,url)
  payload.remove()
  return url
}

const out=await open('Lunaria.html','w')
try {
  await out.writeFile(html)
  for(const file of paths) {
    const data=(await readFile('public/art/'+file)).toString('base64')
    await out.writeFile('<script type="application/octet-stream" id="img-'+file+'">'+data+'</script>\n')
  }
  await out.writeFile('<script type="text/plain" id="third-party-licenses">'+notices+'</script>\n')
  await out.writeFile('<script>window.lunariaFile='+String(embeddedImage)+'</script>\n')
  await out.writeFile('<script type="module">'+js.replaceAll('</script','<\\/script')+'</script>\n</body></html>')
  const {size}=await out.stat()
  console.log('Lunaria.html  '+(size/1024/1024).toFixed(1)+' MiB, '+paths.length+' embedded images')
} finally {await out.close()}
