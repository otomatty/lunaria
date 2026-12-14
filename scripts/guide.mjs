// Build the four-suit companion from the same print surfaces and Japanese
// interpretations as the app. Chromium retains selectable, embedded Japanese type.
import {build} from 'vite'
import {chromium} from 'playwright'
import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {arcana,suits} from '../src/arcana.ts'
import {numberGroup,motif} from '../src/numbered.ts'
import {pictures} from '../src/meanings.ts'

const headings=[
  ['エース','雲間からの贈り物','芽吹く杖、あふれる杯、雲を割る剣、手のひらの金貨。いま受け取りたいのは、どれでしょう。'],
  ['2','二つの間で','杯は触れ合い、剣は静かに交差します。二つのものの距離と、手の動きを見比べてみましょう。'],
  ['3','心を動かすもの','高く掲げる杯も、雨に濡れた紅い心も、三という数で描かれています。空の色に注目してみてください。'],
  ['4','守られた場所','花の門、木陰、礼拝堂、金貨を抱く腕。何に守られ、どこに動く余地があるでしょう。'],
  ['5','揺らぎの中で','ぶつかる杖、倒れた杯、去りゆく二人、雪の中の窓。登場人物が見ているものをたどってみましょう。'],
  ['6','人から人へ','迎える人、花を贈る子、舟のこぎ手、天秤を持つ人。それぞれが誰かのために動いています。'],
  ['7','見極める時間','高い岩から、雲の下から、畑のそばから。立つ場所と視線の先には、どんな選択があるでしょう。'],
  ['8','動き出す力','勢いよく飛ぶ杖、岸を離れる旅人、立ち止まる人、手を動かす職人。四つの場面で速さが変わります。'],
  ['9','ひとりの時間','耐える、満ち足りる、思い悩む、実りを楽しむ。一人でいるときの表情と姿勢を見比べてみましょう。'],
  ['10','積み重ねた先に','背負う荷物、虹、明けゆく空、家族が集う門。ここで終わるものと、次に続くものを探してください。']
]
const sources=['wands','cups','swords','pentacles']
const mark='<svg viewBox="0 0 36 36" width="27" height="27"><path fill="currentColor" d="M17 2A16 16 0 1 0 34 21A15 15 0 0 1 17 2ZM23 0q1 9 8 9q-7 1-8 10Q22 10 15 9Q22 8 23 0Z"/></svg>'
const star='<svg viewBox="0 0 16 20" width="11" height="14"><path fill="currentColor" d="M8 0Q9 9 16 10Q9 11 8 20Q7 11 0 10Q7 9 8 0Z"/></svg>'

function column(id) {
  const art=pictures[id]
  return `<article>
    <div class="image"><img data-id="${id}" alt="${arcana[id].name}"></div>
    <h2>${arcana[id].name}</h2>
    <p class="motif">${motif(id)}</p>
    <p class="symbol">${art.symbol}</p>
    <div class="meaning"><p><b>正位置</b>${art.upright.words.join('・')}</p>
      <p><b>逆位置</b>${art.reversed.words.join('・')}</p></div>
  </article>`
}
function sheet([rank,title,question],i){
  return `<section>
    <header>
      <div class="brand">${mark}LUNARIA</div>
      <div class="index">星詠みのタロット　${star}　小アルカナの数札</div>
      <div class="page">${String(i+1).padStart(2,'0')} <em>/</em> 10</div>
    </header>
    <div class="line"><h1><span>${rank}</span>${title}</h1><p>${question}</p></div>
    <div class="columns">${numberGroup(i).map(column).join('')}</div>
    <footer>
      <div>図像の参考　<span>A. E. Waite, <i>The Pictorial Key to the Tarot</i> (1910), Part III, § 2</span></div>
      <div class="links">${star}${suits.map((s,j)=>'<a href="https://theemeraldtablet.com/books/waite-pictorial-key-tarot-1910/part-3-section-2-'+sources[j]+'/">'+s+'</a>').join('')}</div>
    </footer>
  </section>`
}

const dir='output/pdf'
const base='https://lunaria.test'
await mkdir(dir,{recursive:true})
const [css,fontCss,app]=await Promise.all([
  readFile('scripts/guide.css','utf8'),readFile('src/fonts.css','utf8'),
  build({configFile:false,logLevel:'error',define:{'process.env.NODE_ENV':'"production"'},
    build:{write:false,copyPublicDir:false,lib:{entry:'src/plate.tsx',name:'Lunaria',formats:['iife']}}})
])
const html=`<!DOCTYPE html><html lang="ja"><meta charset="utf-8">
  <title>星詠みのタロット　小アルカナの数札40枚 | LUNARIA</title>
  <style>${fontCss.replaceAll('@fontsource/',base+'/fonts/')}${css}</style>
  <body>${headings.map(sheet).join('')}</body></html>`
const browser=await chromium.launch({headless:true})
try{
  const page=await browser.newPage({locale:'ja-JP',viewport:{width:1123,height:794}})
  await page.route('**/*',async route=>{
    const url=new URL(route.request().url())
    if(url.origin!==base)return route.abort()
    if(url.pathname==='/')return route.fulfill({body:html,contentType:'text/html'})
    if(/^\/fonts\/[a-z-]+\/files\/[a-z0-9-]+\.woff2$/.test(url.pathname)){
      return route.fulfill({path:'node_modules/@fontsource/'+url.pathname.slice(7),contentType:'font/woff2'})
    }
    if(/^\/art\/deck\/\d\d\.webp$/.test(url.pathname)){
      return route.fulfill({path:'public'+url.pathname,contentType:'image/webp'})
    }
    return route.abort()
  })
  await page.goto(base)
  const bundle=Array.isArray(app)?app[0]:app
  await page.addScriptTag({content:bundle.output.find(c=>c.type==='chunk').code})
  await page.emulateMedia({media:'print'})
  const errors=await page.evaluate(async()=>{
    await document.fonts.ready
    await document.fonts.load('500 19px "Shippori Mincho"','小アルカナ')
    for(const img of document.querySelectorAll('img[data-id]')){
      const canvas=await window.Lunaria.getPlate(+img.dataset.id,'full')
      img.src=canvas.toDataURL('image/jpeg',.96)
      await img.decode()
    }
    return [...document.querySelectorAll('article,.meaning p,.symbol,.line,.line p,h1,h2')].filter(e=>
      e.scrollWidth>e.clientWidth+1 || e.scrollHeight>e.clientHeight+1
    ).map(n=>n.innerText)
  })
  if(errors.length)throw Error('Copy exceeded the page area '+JSON.stringify(errors))
  const data=await page.pdf({preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,timeout:120000})
  await writeFile(dir+'/Lunaria-40.pdf',data)
  console.log('Lunaria-40.pdf - '+headings.length+' sheets, '+(data.length/1048576).toFixed(1)+' MiB')
}finally{await browser.close()}
