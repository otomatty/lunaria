import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, ChevronLeft, ChevronRight, Columns2, Expand, History, RotateCw, Trash2, ZoomIn, ZoomOut } from 'lucide-react'
import { motif, motifLines, motifs, numberGroup, numberIndex } from './numbered.ts'
import { arcana, historyLimit, orientation, positions, setIndex, sets, shortName, spreadName, type Draw, type Reading } from './arcana.ts'
import { Back, Modal, Primary } from './Interface.tsx'
import { Star } from './Celestial.tsx'
import { Plate } from './plate.tsx'
import { sound } from './audio.ts'
import { interpretation, pictures, guidance, summary } from './meanings.ts'

type Close = {close:()=>void}
type Zoom = {zoom:(card:Draw)=>void}
type ShowNumber = {compare:(row:number)=>void}

function framed(card:Draw) {
  return arcana[card.id].name + '・' + orientation(card)
}

function displayDate(time:number) {
  return new Intl.DateTimeFormat('ja-JP',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(time)
}

function CardArt({card,zoom}:{card:Draw}&Zoom) {
  return <button className="single-card" aria-label={framed(card)+'を拡大'} onClick={()=>zoom(card)}
    onPointerMove={e=>{
      if(e.pointerType==='touch' || matchMedia('(prefers-reduced-motion: reduce)').matches) return
      const el=e.currentTarget
      const box=el.getBoundingClientRect()
      const x=(e.clientX-box.left)/box.width
      const y=(e.clientY-box.top)/box.height
      el.style.setProperty('--turn',(x-.5)*25+'deg')
      el.style.setProperty('--tilt',(.5-y)*24+'deg')
      el.style.setProperty('--spot',Math.round(x*100)+'% '+Math.round(y*100)+'%')
    }} onPointerLeave={e=>{e.currentTarget.removeAttribute('style')}}>
    <span><Plate id={card.id} reversed={card.reversed}/></span>
    <i><Expand/></i>
  </button>
}

type Comparison = { row:number, key:number }

function MotifTitle({id}:{id:number}) {
  const [first,last]=motifLines(id)
  return <strong><span>{first}</span><wbr/><span>{last}</span></strong>
}
function Compare({row,setRow,open}:{row:number,setRow:(row:number)=>void,open:(id:number)=>void}) {
  function change(next:number) {
    setRow(next)
    sound.play('pick')
    document.querySelector('.catalog .modal-content')?.scrollTo({top:0})
  }
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if(document.querySelector('.detail[open],.enlargement[open]')) return
      if(e.key!=='ArrowLeft' && e.key!=='ArrowRight') return
      e.preventDefault()
      const next=(row+(e.key==='ArrowRight'?1:-1)+motifs.length)%motifs.length
      change(next)
      document.querySelectorAll<HTMLButtonElement>('.suits.ranks button')[next]?.focus({preventScroll:true})
    }
    document.addEventListener('keydown',key)
    return ()=>document.removeEventListener('keydown',key)
  })
  return <>
    <div className="suits ranks" role="group" aria-label="比較する数字">
      {motifs.map((_,i)=><button key={i} aria-label={i===0?'エース':String(i+1)}
        onClick={()=>change(i)} aria-pressed={row===i}>{i===0?'A':i+1}</button>)}
    </div>
    <div className="compare-grid" key={row} aria-live="polite">{numberGroup(row).map(id=>
      <button key={id} onClick={()=>open(id)} aria-label={arcana[id].name+'の意味を見る'}>
        <Plate id={id} size="stage"/>
        <span className="numeric-title">{arcana[id].name}</span>
        <MotifTitle id={id}/>
        <span className="symbol">{pictures[id].symbol}</span>
      </button>)}
    </div>
  </>
}

export function Catalog({close,open,compare}:Close & {open:(id:number)=>void,compare:Comparison|null}) {
  const [category,choose]=useState(0)
  const [comparing,setComparing]=useState(compare!==null)
  const [row,setRow]=useState(compare?.row??4)
  useEffect(()=>{
    if(!compare) return
    setRow(compare.row)
    setComparing(true)
    document.querySelector('.catalog .modal-content')?.scrollTo({top:0})
  },[compare])
  const toggle=()=>{
    setComparing(!comparing)
    document.querySelector('.catalog .modal-content')?.scrollTo({top:0})
    sound.play('pick')
  }
  const tools=<button className="compare-switch" onClick={toggle}>{comparing?<ArrowLeft/>:<Columns2/>}{comparing?'種類別に戻る':'数字で比較'}</button>
  const switchSet=(i:number)=>{
    choose(i)
    sound.play('pick')
    document.querySelector('.catalog .modal-content')?.scrollTo({top:0})
  }
  return <Modal title="カード図鑑" extra={comparing?'数札40枚':'全'+arcana.length+'枚'} close={close} kind="catalog" tools={tools}>
    {comparing ? <Compare row={row} setRow={setRow} open={open}/> : <>
    <div className="suits" role="group" aria-label="カードの種類">{sets.map((name,i)=><button
      key={name} aria-pressed={category===i} onClick={()=>switchSet(i)}>{name}</button>)}</div>
    <div className="catalog-grid" key={category}>
      {arcana.filter(card=>setIndex(card.id)===category).map(card=><button key={card.id} onClick={()=>open(card.id)} aria-label={card.name+'の意味を見る'}>
        <Plate size="thumb" id={card.id}/>
        <span>{category===0 ? <small>{card.roman}</small> : <small className="suit-name">{sets[category]}の</small>}{shortName(card.id)}</span>
      </button>)}
    </div>
    </>}
  </Modal>
}

function Keywords({card}:{card:Draw}) {
  return <div className="keywords">{interpretation(card).words.map(w=><span key={w}>{w}</span>)}</div>
}

export function Detail({id,close,go,zoom,compare}:Close & Zoom & {id:number,go:(id:number)=>void,compare:(row:number)=>void}) {
  const current=arcana[id]
  const [reversed,setReversed]=useState(false)
  const swiper=useRef<{x:number,y:number}|null>(null)
  function move(dir:number) {
    go((id+arcana.length+dir)%arcana.length)
    setReversed(false)
  }
  useEffect(()=>{
    function handle(e:KeyboardEvent) {
      if (document.querySelector('.enlargement[open]')) return
      if(e.key==='ArrowLeft' || e.key==='ArrowRight') { e.preventDefault(); move(e.key==='ArrowLeft'?-1:1) }
    }
    document.addEventListener('keydown',handle)
    return ()=>document.removeEventListener('keydown',handle)
  })
  const card = {id,reversed}
  return <Modal title="カード図鑑" extra={(id+1)+' / '+arcana.length} kind="detail" close={close}>
    <div className="detail-inner" onTouchStart={e=>{swiper.current={x:e.touches[0].clientX,y:e.touches[0].clientY}}}
      onTouchEnd={e=>{
        if(!swiper.current) return
        const dx=e.changedTouches[0].clientX-swiper.current.x
        const dy=e.changedTouches[0].clientY-swiper.current.y
        if(Math.abs(dx)>68 && Math.abs(dx)>1.6*Math.abs(dy)) move(dx<0 ? 1 : -1)
        swiper.current=null
      }}>
      <div className="portrait-zone">
        <CardArt key={id} card={card} zoom={zoom}/>
      </div>
      <article className="card-text">
        <div className="english-name">{current.roman}　{current.title}</div>
        <h3 className={current.name.length>6?'long-name':''}>{current.name}</h3>
        {motif(id) && <div className="symbol-title"><Star size={13}/>{motif(id)}</div>}
        <p>{pictures[id].symbol}</p>
        <div role="group" className="direction" aria-label="カードの向き">
          {[false,true].map(v=><button aria-pressed={v===reversed} key={String(v)} onClick={()=>{sound.play('pick');setReversed(v)}}>{v?'逆位置':'正位置'}</button>)}
        </div>
        <div className="meaning" key={framed(card)} aria-live="polite">
          <Keywords card={card}/>
          <p>{interpretation(card).message}</p>
        </div>
      </article>
    </div>
    <div className="adjacent">
      <button onClick={()=>move(-1)}><ChevronLeft/>前のカード</button>
      {numberIndex(id)>=0 ? <button className="compare-link" onClick={()=>compare(numberIndex(id))}><Columns2/>同じ数字</button> : <Star size={15}/>}
      <button onClick={()=>move(1)}>次のカード<ChevronRight/></button>
    </div>
  </Modal>
}

export function Enlargement({card,close}:Close & {card:Draw}) {
  const [large,enlarge]=useState(false)
  const [reversed,turn]=useState(card.reversed)
  const plane=useRef<HTMLDivElement>(null)
  const pointer=useRef<{x:number,y:number,left:number,top:number}|null>(null)
  const moved=useRef(false)
  function scale() {
    if(moved.current) {moved.current=false;return}
    enlarge(flag=>!flag)
  }
  useEffect(()=>{
    const el=plane.current!
    el.scrollLeft=(el.scrollWidth-el.clientWidth)/2
    el.scrollTop=0
  },[large])
  return <Modal title={arcana[card.id].name} kind="enlargement" close={close}>
    <div className="detail-controls">
      <button onClick={()=>turn(!reversed)} aria-label="上下を回転" title="上下を回転"><RotateCw/></button>
      <button onClick={()=>enlarge(!large)} aria-label={large?'縮小':'拡大'} title={large?'縮小':'拡大'}>{large?<ZoomOut/>:<ZoomIn/>}</button>
    </div>
    <div ref={plane} className={'lightbox'+(large?' large':'')} onPointerDown={e=>{
        moved.current=false
        if (!large || e.pointerType!=='mouse') return
        pointer.current={x:e.clientX,y:e.clientY,left:e.currentTarget.scrollLeft,top:e.currentTarget.scrollTop}
        ;(e.target as HTMLElement).setPointerCapture(e.pointerId)
      }}
      onPointerUp={()=>{pointer.current=null}} onPointerCancel={()=>{pointer.current=null}}
      onPointerMove={e=>{
        const p=pointer.current
        if(!p) return
        const dx=e.clientX-p.x,dy=e.clientY-p.y
        if(Math.hypot(dx,dy)>3) moved.current=true
        e.currentTarget.scrollLeft=p.left-dx
        e.currentTarget.scrollTop=p.top-dy
      }}>
      <button onClick={scale} aria-label={large?'全体を表示':'絵柄を詳しく見る'}>
        <Plate id={card.id} size="full" reversed={reversed}/>
      </button>
    </div>
  </Modal>
}

export function Journal({close,items,change,open,temporary}:Close & {
  items:Reading[],change:(items:Reading[])=>void,open:(data:Reading)=>void,temporary:boolean
}) {
  const [remove,askRemove] = useState<Reading|'all'|null>(null)
  return <>
    <Modal title="占い履歴" kind="journal" close={close}>
      {!items.length?<div className="empty-history"><History/><h3>まだ占いの記録はありません</h3>
        <p>占ったカードと結果を、こちらから読み返せます。</p></div>:
        <ol className="history-list">{items.map(r=><li key={r.key}>
          <button className="record" onClick={()=>open(r)}>
            <span className="record-art">{r.cards.map(c=><Plate key={c.id} id={c.id} size="thumb" reversed={c.reversed}/>)}</span>
            <span className="record-text">
              <small>{displayDate(r.date)}</small>
              <b>{r.theme}　<span>{spreadName(r.cards.length)}</span></b>
              <span>{r.cards.map(c=>arcana[c.id].name+(c.reversed?'（逆）':'')).join('、')}</span>
            </span>
            <ChevronRight/>
          </button>
          <button className="round clear-one" aria-label={displayDate(r.date)+'の結果を削除'} title="この結果を削除" onClick={()=>askRemove(r)}><Trash2/></button>
        </li>)}</ol>}
      <div className="journal-foot">
        <p className="notice">{temporary?'保存領域を利用できないため、この画面を閉じると変更が失われます。':'このブラウザに直近'+historyLimit+'件まで保存されます。'}</p>
        {items.length>0 && <button className="text-action" onClick={()=>askRemove('all')}><Trash2/>すべて削除</button>}
      </div>
    </Modal>
    {remove!==null && <Modal close={()=>askRemove(null)} kind="confirm" title="履歴の削除">
      <p>{remove==='all'?'すべての占い履歴を削除しますか？':'この占い結果を履歴から削除しますか？'}</p>
      <p className="notice">削除した記録は元に戻せません。</p>
      <div className="confirm-actions"><button className="glass-button" onClick={()=>askRemove(null)}>キャンセル</button>
        <button className="glass-button" onClick={()=>{change(remove==='all'?[]:items.filter(r=>r.key!==remove.key));askRemove(null)}}>削除する</button>
      </div>
    </Modal>}
  </>
}

function ReadingContent({data,zoom,compare}:{data:Reading}&Zoom&ShowNumber) {
  const three=data.cards.length===3
  return <div className={'reading-content '+(three?'trio':'solo')}>
    <div className="reading-headline"><span>{data.theme}</span><Star size={12}/><span>{spreadName(data.cards.length)}</span><Star size={12}/><span>{data.size}枚</span></div>
    {three && <div className="overview"><h3>三枚が紡ぐ物語</h3><p>{summary(data.cards)}</p></div>}
    {data.cards.map((card,i)=>{
      const m=interpretation(card)
      const arc=arcana[card.id]
      return <article key={card.id} className="reading">
        <div className="portrait-zone"><CardArt card={card} zoom={zoom}/></div>
        <div className="card-text">
          {three && <div className="time-position"><Star size={13}/>{positions[i]}</div>}
          <div className="english-name">{arc.roman}　{arc.title}</div>
          <h3 className={arc.name.length>6?'long-name':''}>{setIndex(card.id)>0 && <>{sets[setIndex(card.id)]}の<wbr/></>}{shortName(card.id)}<small>{orientation(card)}</small></h3>
          <Keywords card={card}/>
          <p>{three ? (i===0?m.past:i===2?m.future:m.message) : m.message}</p>
          <p>{guidance(card,data.theme)}</p>
          <details className="symbols">
            <summary>絵に込めた意味</summary>
            <p>{pictures[card.id].symbol}</p>
            {numberIndex(card.id)>=0 && <button className="cross-reference" onClick={()=>compare(numberIndex(card.id))}
              aria-label={arc.name+'と同じ数字の4枚を比べる'}><Columns2/>同じ数字の4枚を比べる</button>}
          </details>
        </div>
      </article>
    })}
    <aside className="next-step"><h3><Star size={16}/>今日の小さな一歩</h3>
      <p>{interpretation(data.cards[three?1:0]).step}</p>
    </aside>
  </div>
}

export function Result({data,zoom,compare,close,home,again,saved,temporary}:{data:Reading, close?:()=>void, home?:()=>void, again?:()=>void, saved?:boolean,temporary?:boolean}&Zoom&ShowNumber) {
  if (close) return <Modal kind="archive" title="占い結果" extra={displayDate(data.date)} close={close}>
    <ReadingContent data={data} zoom={zoom} compare={compare}/>
  </Modal>
  return <main className="result interior" aria-labelledby="result-title">
    <div className="result-inner">
      <h1 id="result-title">占い結果</h1>
      <ReadingContent data={data} zoom={zoom} compare={compare}/>
      {saved && <p className="notice saved"><History/>{temporary?'この画面を開いている間だけ履歴に残ります':'占い履歴に保存しました'}</p>}
      <Primary onClick={again}>もう一度占う</Primary>
      {home && <Back action={home}>ホームに戻る</Back>}
    </div>
  </main>
}
