import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
import { arcana, drawRest, historyLimit, makeReading, orientation, parseHistory, roll, shuffle, themes } from '../src/arcana.ts'
import { guidance, interpretation, pictures, summary } from '../src/meanings.ts'
import { motifs, numberGroup, numberIndex, motif, motifLines } from '../src/numbered.ts'
import { fanCount, fanRange, target, entrance, onPage } from '../src/layout.ts'

test('All 78 originals, stage textures and thumbnails have the correct subject keys, aspect ratio and size',async()=>{
  const images=new Set()
  for(const {id} of arcana) {
    const file=String(id).padStart(2,'0')+'.webp'
    const info=await Promise.all(['','stage/','thumb/'].map(async dir=>{
      const raw=await readFile('public/art/'+dir+'deck/'+file)
      const hash=createHash('sha256').update(raw).digest('hex')
      assert.ok(!images.has(hash),'Duplicated image '+dir+file)
      images.add(hash)
      return sharp(raw).metadata()
    }))
    for(const meta of info) {
      assert.equal(meta.format,'webp')
      assert.ok(Math.abs(meta.width/meta.height-9/16)<.018,'Frame '+file)
    }
    assert.ok(info[0].width>900)
    assert.equal(info[1].width,630)
    assert.equal(info[2].width,252)
  }
  assert.equal(images.size,78*3)
  const [desk,phone]=await Promise.all(['sanctuary','portrait'].map(name=>sharp('public/art/'+name+'.webp').metadata()))
  assert.ok(desk.width>desk.height && phone.height>phone.width)
})

test('All 156 meanings have distinct themes, a step, and context for all three positions',()=>{
  assert.equal(arcana.length,78)
  assert.equal(pictures.length,78)
  assert.equal(new Set(arcana.map(card=>card.name)).size,78)
  const texts=new Set()
  for(const [id,art] of pictures.entries()){
    assert.ok(art.symbol.length>23)
    for (const reversed of [false,true]) {
      const card={id,reversed}, m=interpretation(card)
      assert.equal(orientation(card),reversed?'逆位置':'正位置')
      assert.equal(m.words.length,3)
      const variants=themes.map(theme=>guidance(card,theme))
      assert.equal(new Set(variants).size,4)
      for(const str of [m.message,m.past,m.future,m.step,...variants]){
        assert.ok(str.length>=14 && !/undefined|null|TODO|\|/.test(str), id+' '+str)
      }
      texts.add(m.message)
      const triplet=[card,{id:(id+1)%78,reversed:!reversed},{id:(id+4)%78,reversed}]
      const combined=summary(triplet)
      assert.ok(triplet.every(c=>combined.includes(interpretation(c).path)))
    }
  }
  assert.equal(texts.size,156)
})

test('The ten numbered comparisons cover exactly 40 cards and exclude all courts',()=>{
  const all=new Set()
  for(let rank=0;rank<10;rank++) {
    const group=numberGroup(rank)
    assert.equal(group.length,4)
    assert.equal(new Set(motifs[rank]).size,4)
    for (const id of group) {
      all.add(id)
      assert.equal(numberIndex(id),rank)
      assert.ok(motif(id).length>=5)
      assert.equal(motifLines(id).join(''),motif(id))
    }
  }
  assert.equal(all.size,40)
  for(const {id} of arcana) if(!all.has(id)) assert.equal(numberIndex(id),-1)
  assert.deepEqual(numberGroup(4),[26,40,54,68])
  assert.match(pictures[41].symbol,/年上の子が小さな子に白百合/)
  assert.match(pictures[41].symbol,/六つの杯/)
  assert.match(pictures[40].symbol,/倒れた三つの杯.*背後には二つ/)
  assert.match(pictures[26].symbol,/五本の杖.*競争/)
  assert.match(pictures[54].symbol,/遠ざかる二人/)
  assert.match(pictures[68].symbol,/雪.*五つの金貨.*窓/)
  assert.match(pictures[59].symbol,/旅人/)
})

test('Shuffling commits orientation, and manual and automatic selections never repeat a card',()=>{
  assert.throws(()=>roll(0))
  assert.throws(()=>roll(-1))
  for(const size of [22,78]){
    const mockBound=[]
    const reverse=shuffle(size,b=>{mockBound.push(b);return b-1})
    assert.ok(reverse.every(c=>c.reversed))
    assert.equal(mockBound.length,size*2-1)
    for(let run=0;run<160;run++) {
      const deck=shuffle(size)
      assert.equal(new Set(deck.map(c=>c.id)).size,size)
      assert.ok(deck.every(c=>c.id>=0 && c.id<size && typeof c.reversed==='boolean'))
      const start=[run%size]
      const picked=drawRest(deck,start,3)
      assert.equal(new Set(picked.map(i=>deck[i].id)).size,3)
      assert.equal(picked[0],start[0])
      assert.equal(start.length,1)
      assert.equal(drawRest(deck,[],1).length,1)
    }
  }
})

test('The layout covers every card on desktop and narrow screens, with no phantom slots',()=>{
  for(const [w,h] of [[320,271],[390,429],[900,255],[1366,413],[1920,580]]) {
    for(const size of [22,78]) {
      const deck=shuffle(size)
      const indices=new Set()
      for(let page=0;page<fanCount(size);page++){
        const {start,end}=fanRange(size,page)
        const table={kind:'choose',deck,picked:[],spread:3,page,shuffle:1}
        for(let i=0;i<size;i++){
          const p=target(table,i,w,h)
          if(i<start||i>=end) {assert.equal(p.opacity,0);continue}
          assert.ok(onPage(table,i))
          assert.ok(!indices.has(i))
          indices.add(i)
          assert.ok(p.height>=50 && Math.abs(p.x)+p.height*.3 < w/2)
          assert.ok(Math.abs(p.y)+p.height*.5 < h/2)
          assert.equal(p.yaw,Math.PI)
          for(const n of Object.values(entrance(p,table,i,666,w,h))) assert.ok(Number.isFinite(n))
        }
      }
      assert.equal(indices.size,size)
      const table={kind:'reveal',deck,picked:[1,size-1,12],spread:3,page:0,shuffle:1}
      const poses=deck.map((_,i)=>target(table,i,w,h))
      assert.equal(poses.filter(p=>p.opacity).length,3)
      assert.ok(poses[1].x<poses[size-1].x && poses[size-1].x<poses[12].x)
      assert.equal(poses[size-1].yaw,0)
    }
  }
})

test('History safely rejects malformed records, impossible draws and duplicate cards',()=>{
  const valid=makeReading('恋愛',shuffle(78).slice(0,3),78)
  for(const raw of [null,'{}','[{}]','null','this is corrupted','[null]'])assert.deepEqual(parseHistory(raw),[])
  const invalid=[
    {...valid,cards:[]},{...valid,cards:[null]},{...valid,date:-1},{...valid,theme:'X'},
    {...valid,cards:[...valid.cards,valid.cards[0]]},{...valid,cards:Array(3).fill(valid.cards[0])},
    {...valid,cards:[{id:78,reversed:false}]},{...valid,size:22,cards:[{id:40,reversed:true}]},
    {...valid,cards:[{id:0,reversed:1}]}
  ]
  assert.deepEqual(parseHistory(JSON.stringify([...invalid,valid])),[valid])
  assert.equal(parseHistory(JSON.stringify(Array(61).fill(valid))).length,historyLimit)
})
