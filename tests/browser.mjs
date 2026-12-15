import assert from 'node:assert/strict'
import { readFile, mkdir, access } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'
import { arcana, sets, historyKey, makeReading } from '../src/arcana.ts'
import { interpretation, pictures } from '../src/meanings.ts'
import { numberGroup } from '../src/numbered.ts'
import { checkSound, monitorAudio } from './audio.mjs'

const out = '.qa/acceptance'
await mkdir(out,{recursive:true})
const browser=await chromium.launch({headless:true, args:['--enable-unsafe-swiftshader']})
const issues=[]
const host='https://lunaria.test'
const mime={webp:'image/webp',css:'text/css',js:'text/javascript',html:'text/html',woff2:'font/woff2',svg:'image/svg+xml'}
const resources=new Map()

async function localSite(route){
  const url=new URL(route.request().url())
  if(url.origin!==host) {
    issues.push('Unexpected external URL '+url.origin)
    return route.abort()
  }
  const suffix=url.pathname==='/'?'/index.html':url.pathname
  const file=path.resolve('dist'+suffix)
  assert.ok(file.startsWith(path.resolve('dist')+path.sep))
  try {
    if(!resources.has(file)) resources.set(file,readFile(file))
    await route.fulfill({body:await resources.get(file),contentType:mime[path.extname(file).slice(1)]})
  } catch(e) {issues.push(e.message);await route.fulfill({status:404})}
}

async function openCase(label,width,height,{offline=false,motion=false,css=false,noStorage=false,monitor=false}={}){
  const page=await browser.newPage({viewport:{width,height},locale:'ja-JP',reducedMotion:motion?'no-preference':'reduce',
    isMobile:width<600,hasTouch:width<600,deviceScaleFactor:1})
  page.setDefaultTimeout(14500)
  page.on('pageerror',e=>issues.push(label+': '+e.message))
  page.on('console',m=>{if(m.type()==='error')issues.push(label+': '+m.text().slice(0,200))})
  if(monitor) await page.addInitScript(monitorAudio)
  if(css) await page.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(type,...args){
      if(type==='webgl2')return null
      return getContext.call(this,type,...args)
    }
  })
  if(noStorage) await page.addInitScript(()=>{
    Object.defineProperty(window,'localStorage',{get(){throw new Error('storage disabled')}})
  })
  if(!offline)await page.route('**/*',localSite)
  else {
    await page.context().setOffline(true)
    page.on('request',req=>{if(/^https?:/.test(req.url()))issues.push('Offline request '+req.url())})
  }
  await page.goto(offline ? pathToFileURL('Lunaria.html').href : host,{timeout:45000})
  await page.locator('.home').waitFor()
  await page.evaluate(()=>document.fonts.ready)
  await page.waitForFunction(()=>document.querySelectorAll('.home .card-target:enabled').length===3)
  await page.waitForTimeout(motion?1350:420)
  const button=name=>page.getByRole('button',{name,exact:typeof name==='string'}).last()
  const click=async name=>{ await button(name).click() }
  const esc=()=>page.keyboard.press('Escape')
  const checkWidth=async()=>{
    const w=await page.evaluate(()=>[document.documentElement.scrollWidth,window.innerWidth])
    assert.ok(w[0]<=w[1]+1,label+' horizontal overflow '+w)
  }
  const shot=async (suffix,fullPage=true)=>{
    await page.evaluate(()=>document.fonts.ready)
    await page.waitForTimeout(motion?400:145)
    await checkWidth()
    await page.screenshot({path:out+'/'+label+'-'+suffix+'.png',fullPage})
  }
  const plates=async selector=>{
    await page.waitForFunction(s=>{
      const nodes=[...document.querySelectorAll(s+' canvas.plate')]
      return nodes.length>0 && nodes.every(n=>n.dataset.ready==='true')
    },selector)
    const ok=await page.evaluate(s=>{
      const nodes=[...document.querySelectorAll(s+' canvas.plate')]
      return nodes.length>0 && nodes.every(canvas=>canvas.getContext('2d').getImageData(Math.round(canvas.width*.5),Math.round(canvas.height*.5),1,1).data[3]>240)
    },selector)
    assert.ok(ok,label+' blank card in '+selector)
  }
  async function checkFan(expected) {
    await page.waitForFunction(n=>document.querySelectorAll('.stage-choose .card-target:enabled').length===n,expected)
    const missed=await page.evaluate(()=>{
      const positions=[...document.querySelectorAll('.stage-choose .card-target:enabled')]
      return positions.flatMap(b=>{
        const r=b.getBoundingClientRect()
        const top=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        if(top===b || b.contains(top)) return []
        return [b.ariaLabel+' → '+top?.ariaLabel]
      })
    })
    assert.deepEqual(missed,[],label+' overlapping targets '+missed.join(' / '))
  }
  const showResults=async()=>{
    await click('結果を読む')
    await page.locator('main.result').waitFor()
    await plates('.reading')
    await checkWidth()
  }
  const begin=async()=>{await click('占いをはじめる'); await page.locator('.setup').waitFor()}
  const selectThree=()=>click(/^三枚引き/)
  assert.equal(await page.locator('.fallback').count()>0,css, label+' renderer')
  return {page,shot,click,button,esc,checkFan,plates,checkWidth,begin,selectThree,showResults}
}

async function desktop(){
  const {page:p,button,click,esc,plates,checkFan,begin,selectThree,shot,showResults}=await openCase('desktop',1440,938)
  await shot('home')
  await click('占い方を見る');await p.getByRole('dialog',{name:'占い方'}).waitFor()
  await esc()
  await click('サウンド')
  await p.waitForFunction(()=>document.querySelector('.sound').getAttribute('aria-pressed')==='true')
  await click('サウンド')
  await click('月のカードを見る')
  await click('逆位置')
  await click('月・逆位置を拡大')
  await plates('.lightbox')
  await click('上下を回転')
  assert.equal(await p.locator('.lightbox .plate.reversed').count(),0)
  await click('拡大')
  assert.ok(await p.locator('.lightbox').evaluate(n=>n.scrollHeight>n.clientHeight))
  await click('縮小')
  await click('閉じる')
  await p.keyboard.press('ArrowRight')
  await p.locator('.detail h3').getByText('太陽',{exact:true}).waitFor()
  await esc()
  await click('カード図鑑')
  for(const set of sets){
    await click(set)
    await plates('.catalog-grid')
    assert.equal(await p.locator('.catalog-grid button').count(),set===sets[0]?22:14)
  }
  await click('数字で比較')
  for(let i=0;i<10;i++){
    await click(i===0?'エース':String(i+1))
    await plates('.compare-grid')
    const names=await p.locator('.numeric-title').allTextContents()
    assert.deepEqual(names,numberGroup(i).map(id=>arcana[id].name))
    await shot('compare-'+(i+1))
  }
  await p.keyboard.press('ArrowRight')
  await p.locator('.compare-grid').getByText('ワンドのエース',{exact:true}).waitFor()
  await p.keyboard.press('ArrowLeft')
  await click('ペンタクルの10の意味を見る')
  await click('同じ数字')
  await p.locator('.compare-grid').getByText('ワンドの10',{exact:true}).waitFor()
  await click('種類別に戻る')
  await click('ペンタクルのクイーンの意味を見る')
  await click('逆位置')
  await shot('court')
  await esc();await esc()
  await begin()
  await selectThree()
  await click('恋愛')
  await click('カードを混ぜる')
  await checkFan(20)
  await click('混ぜ直す')
  await checkFan(20)
  await click('8番目のカードを引く')
  await checkFan(19)
  await click('選び直す')
  await checkFan(20)
  await click('次の山札');await checkFan(20)
  await click('次の山札');await checkFan(19)
  await click('次の山札');await checkFan(19)
  await click('78番目のカードを引く')
  await checkFan(18)
  await click('占い履歴');await p.getByText('まだ占いの記録はありません').waitFor();await esc()
  await p.keyboard.press('ArrowLeft'); await checkFan(19)
  await click('43番目のカードを引く')
  await checkFan(18)
  await shot('fan')
  await click('残りをおまかせ')
  await button('結果を読む').waitFor()
  await shot('reveal')
  await showResults()
  assert.equal(await p.locator('.reading').count(),3)
  await p.locator('summary').first().click()
  assert.equal(await p.locator('details[open]').count(),1)
  await shot('reading')
  const names=await p.locator('.reading h3').allTextContents()
  await p.reload()
  await click('占い履歴')
  await p.locator('button.record').first().click()
  await plates('.archive')
  assert.deepEqual(await p.locator('.archive .reading h3').allTextContents(),names)
  await esc(); await esc()
  await begin()
  await click(/^大アルカナ/)
  await click('カードを混ぜる')
  await checkFan(22)
  await click('1番目のカードを引く')
  await showResults()
  await click('占い履歴')
  assert.equal(await p.locator('button.record').count(),2)
  await shot('history')
  await p.locator('button.clear-one').first().click()
  await click('キャンセル')
  assert.equal(await p.locator('button.record').count(),2)
  await p.locator('button.clear-one').first().click()
  await click('削除する')
  assert.equal(await p.locator('button.record').count(),1)
  await click('すべて削除');await click('削除する')
  await p.getByText('まだ占いの記録はありません').waitFor()
  await esc()
  await click('ホームに戻る')
  await p.close()
  console.log('PASS desktop, all cards, 40 numbered comparisons, detail viewer, drawing, restore and erase')
}

async function mobile(){
  const {page:p,shot,click,checkFan,begin,selectThree,showResults}=await openCase('phone',390,844)
  await shot('home')
  await click('カード図鑑')
  await click('数字で比較')
  await click('6')
  await shot('six')
  await click('カップの6の意味を見る')
  await click('閉じる');await click('閉じる')
  await begin();await selectThree();await click('人間関係')
  await shot('setup')
  await click('カードを混ぜる');await checkFan(20)
  await shot('first')
  await click('3番目のカードを引く')
  await checkFan(19)
  // Real browser touch events from right to left, including motion.
  const session=await p.context().newCDPSession(p)
  for(const [type,x] of [['touchStart',315],['touchMove',250],['touchMove',145],['touchMove',79],['touchEnd',0]]){
    await session.send('Input.dispatchTouchEvent',{type,touchPoints:x?[{x,y:459}]:[]})
  }
  await checkFan(20)
  await p.locator('.fan-pager').getByText(/2.*4/).waitFor()
  await click('21番目のカードを引く');await checkFan(19)
  await click('残りをおまかせ')
  await shot('trio')
  await showResults()
  await shot('result')
  await click('もう一度占う')
  await click(/^一枚引き/);await click(/^大アルカナ/)
  await click('カードを混ぜる');await checkFan(22)
  await click('おまかせで引く');await showResults()
  await shot('single')
  await p.close()
  console.log('PASS phone, touch swipe, comparison, three and one card')
}

async function fallback(){
  const {page:p,shot,click,checkFan,begin,showResults}=await openCase('fallback',1024,768,{css:true,noStorage:true})
  await shot('home')
  await begin();await click('カードを混ぜる');await checkFan(20)
  await shot('fan');await click('6番目のカードを引く')
  await shot('reveal');await showResults()
  await p.getByText(/この画面を開いている間だけ/).waitFor()
  await click('占い履歴')
  assert.equal(await p.locator('.record').count(),1)
  await p.close()
  console.log('PASS CSS 3D fallback and no-storage mode')
}

async function numbered(){
  const {page:p,shot,click,esc,plates}=await openCase('numbered',1280,800)
  const cards=[{id:40,reversed:false},{id:26,reversed:true},{id:68,reversed:false}]
  const record=makeReading('人間関係',cards,78)
  await p.evaluate(([k,item])=>localStorage.setItem(k,JSON.stringify([item])),[historyKey,record])
  await p.reload()
  await click('占い履歴')
  await p.locator('button.record').click()
  await plates('.archive')
  const checkStory=async()=>{
    assert.equal(await p.locator('.archive .reading').count(),3)
    for(const [i,c] of cards.entries()){
      const detail=p.locator('.archive .reading').nth(i)
      assert.equal(await detail.locator('.symbols p').textContent(),pictures[c.id].symbol)
      const voice=interpretation(c)
      assert.equal(await detail.locator('.card-text>p').first().textContent(),[voice.past,voice.message,voice.future][i])
      assert.equal(await detail.locator('.plate.reversed').count(),c.reversed?1:0)
    }
  }
  await checkStory()
  await p.locator('.archive .reading summary').first().click()
  await click('カップの5と同じ数字の4枚を比べる')
  await plates('.compare-grid')
  await click('ワンドの5の意味を見る')
  await click('逆位置')
  assert.equal(await p.locator('.meaning p').textContent(),interpretation(cards[1]).message)
  await click('ワンドの5・逆位置を拡大')
  await plates('.lightbox')
  await click('上下を回転')
  await esc()
  await click('同じ数字')
  await plates('.compare-grid')
  await esc()
  await checkStory()
  assert.equal(await p.locator('details[open]').count(),1)
  await shot('restored')
  await esc()
  assert.equal(await p.locator('.journal[open]').count(),1)
  await esc()
  await click('カード図鑑')
  await click('愚者の意味を見る')
  for(const card of arcana) {
    await plates('.detail-inner')
    const [name,symbol,meaning]=await p.locator('.detail-inner').evaluate(n=>[
      n.querySelector('h3').textContent,n.querySelector('article>p').textContent,n.querySelector('.meaning p').textContent
    ])
    assert.equal(name,card.name)
    assert.equal(symbol,pictures[card.id].symbol)
    assert.equal(meaning,interpretation({id:card.id,reversed:false}).message)
    await click('逆位置')
    assert.equal(await p.locator('.detail-inner .plate.reversed').count(),1)
    assert.equal(await p.locator('.meaning p').textContent(),interpretation({id:card.id,reversed:true}).message)
    await p.keyboard.press('ArrowRight')
  }
  await p.locator('.detail h3').getByText('愚者',{exact:true}).waitFor()
  await p.close()
  console.log('PASS numbered cross-references, nested viewer and all 78 upright and reversed plates')
}

async function landscape(){
  const {page:p,shot,click,checkFan,begin,selectThree,showResults}=await openCase('landscape',844,390)
  await shot('home')
  await begin();await selectThree()
  await click('カードを混ぜる');await checkFan(20)
  await shot('choose')
  await click('次の山札');await checkFan(20)
  await click('29番目のカードを引く');await checkFan(19)
  await click('残りをおまかせ')
  await p.locator('.stage-reveal .card-target:enabled').first().waitFor()
  await shot('three')
  for(const [width,height] of [[844,390],[320,568],[375,667],[430,932],[600,716],[768,1024],[1024,700],[1280,720],[1440,900],[1920,1080]]){
    await p.setViewportSize({width,height})
    await p.waitForTimeout(142)
    const errors=await p.evaluate(()=>{
      const button=document.querySelector('.ritual-controls .primary').getBoundingClientRect()
      const labels=[...document.querySelectorAll('.reveal-label')]
      return labels.flatMap(label=>{
        const copy=label.cloneNode(true)
        copy.querySelector('b').innerHTML='ペンタクルの<wbr>クイーン'
        label.after(copy)
        const r=copy.getBoundingClientRect()
        const bad=r.bottom>=button.y || r.left<0 || r.right>innerWidth || copy.scrollWidth>r.width+1
        copy.remove()
        return bad?[{x:r.x,bottom:r.bottom,width:r.width,buttonY:button.y}]:[]
      })
    })
    assert.deepEqual(errors,[],width+'x'+height+' reveal labels')
  }
  await showResults()
  await p.close()
  console.log('PASS compact landscapes and long reveal labels at 10 viewport sizes')
}

async function portable(){
  await access('Lunaria.html')
  const {page:p,shot,click,checkFan,begin,selectThree,showResults}=await openCase('offline',1366,768,{offline:true,motion:true})
  await shot('home')
  await begin(); await selectThree();await click('仕事')
  await click('カードを混ぜる');await checkFan(20)
  await p.locator('.card-target:enabled').nth(4).hover()
  await shot('hover')
  await click('5番目のカードを引く');await checkFan(19)
  await click('次の山札');await checkFan(20)
  await click('26番目のカードを引く');await checkFan(19)
  await click('残りをおまかせ')
  await p.waitForFunction(()=>document.querySelector('.primary') && !document.querySelector('.primary').disabled)
  await shot('reveal')
  await showResults()
  await p.reload({timeout:40000})
  await click('占い履歴')
  assert.equal(await p.locator('.record').count(),1)
  await p.close()
  console.log('PASS portable local file, offline, WebGL animations, selection, history')
}

async function audio(){
  await checkSound(openCase)
  await checkSound(openCase,false,true)
  await checkSound(openCase,true)
}

try {
  for(const [key,job] of Object.entries({desktop,mobile,fallback,numbered,landscape,portable,audio})){
    if(!process.argv[2] || process.argv.slice(2).includes(key)) await job()
  }
  assert.deepEqual(issues,[])
} catch(e) {
  for(const context of browser.contexts())for(const page of context.pages()){
    console.error('Last visible screen', (await page.locator('body').innerText()).slice(-450))
    await page.screenshot({path:out+'/failure.png',fullPage:true,timeout:5000}).catch(()=>{})
  }
  if(issues.length)console.error(issues)
  throw e
} finally {await browser.close()}
