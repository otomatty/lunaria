import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, BriefcaseBusiness, ChevronLeft, ChevronRight, CircleHelp, Heart, History, Shuffle, Sparkles, UsersRound, Volume2, VolumeX, X } from 'lucide-react'
import { fullDeck, positions, spreadName, themes, totalMajor, type DeckSize, type Draw, type Theme, type Spread } from './arcana.ts'
import { Astrolabe, Emblem, Filigree, PhaseMark, Star } from './Celestial.tsx'
import { Plate } from './plate.tsx'
import { Stage } from './Stage.tsx'
import { fanCount, type Table } from './layout.ts'
import { sound } from './audio.ts'

export type Panel = 'guide' | 'history' | 'catalog'
type Show = (panel:Panel)=>void

export function Header({ home, open, tell }:{home:()=>void,open:Show,tell:(text:string)=>void}) {
  const [audible,setAudible] = useState(sound.enabled)
  async function toggle() {
    try {
      const status = await sound.toggle()
      setAudible(status)
      tell(status ? '聖堂の響きをオンにしました' : 'サウンドをオフにしました')
    } catch { tell('このブラウザでは音を再生できません') }
  }
  return <header className="masthead">
    <button className="brand" onClick={home} aria-label="LUNARIA ホーム"><Emblem/><span>Lunaria</span></button>
    <nav aria-label="メインメニュー">
      <button onClick={()=>open('catalog')} aria-label="カード図鑑"><BookOpen/><span>カード図鑑</span></button>
      <button onClick={()=>open('history')} aria-label="占い履歴"><History/><span>占い履歴</span></button>
      <i/>
      <button className="sound" onClick={toggle} aria-label="サウンド" title={audible?'サウンドをオフにする':'聖堂の環境音とカードの効果音をオンにする'} aria-pressed={audible}>
        {audible ? <Volume2/> : <VolumeX/>}
      </button>
    </nav>
  </header>
}

export function Primary({children,className='',...rest}:ButtonHTMLAttributes<HTMLButtonElement>) {
  return <div className="primary-wrap">
    <Filigree/>
    <button className={'primary '+className} {...rest}>
      <span className="primary-surface"><Star size={23}/><span>{children}</span><Star size={23}/></span>
    </button>
    <Filigree/>
  </div>
}

export function Back({children='戻る',action}:{children?:ReactNode,action:()=>void}) {
  return <button className="back-link text-action" onClick={action}><ArrowLeft/>{children}</button>
}

const hero:Table = {kind:'hero',deck:[17,18,19].map(id=>({id,reversed:false})),picked:[],spread:1,shuffle:0,page:0}

export function Home({begin,open,explore,paused,reduced}:{
  begin:()=>void,open:Show,explore:(id:number)=>void,paused:boolean,reduced:boolean
}) {
  return <main className="home" aria-labelledby="home-title">
    <div className="home-copy">
      <PhaseMark/>
      <h1 id="home-title">星詠みのタロット</h1>
      <p>心を静め、星々の導きに耳を澄ませて。</p>
    </div>
    <div className="hero-stage">
      <Astrolabe/>
      <Stage table={hero} ready paused={paused} reduced={reduced} select={i=>explore(hero.deck[i].id)}/>
    </div>
    <div className="home-actions">
      <Primary onClick={begin}>占いをはじめる</Primary>
      <button className="help-link text-action" onClick={()=>open('guide')}><CircleHelp/>占い方を見る</button>
    </div>
  </main>
}

const themeIcons = [Sparkles, Heart, BriefcaseBusiness, UsersRound]

export function Setup({spread,setSpread,theme,setTheme,size,setSize,back,begin}:{
  size:DeckSize,setSize:(v:DeckSize)=>void,
  spread:Spread,setSpread:(s:Spread)=>void,theme:Theme,setTheme:(t:Theme)=>void,back:()=>void,begin:()=>void
}) {
  return <main className="setup interior" aria-labelledby="setup-title">
    <div className="intro">
      <PhaseMark/>
      <h1 id="setup-title">占いを選ぶ</h1>
      <p>占いたいことをひとつ、心に思い浮かべてください。</p>
    </div>
    <div className="spread-selection" role="group" aria-label="カードの引き方">
      {([1,3] as const).map(s=><button key={s} aria-pressed={spread===s}
        onClick={()=>{if(spread!==s){setSpread(s);sound.play('pick')}}}>
        <span className="spread-image" aria-hidden="true">
          {Array.from({length:s},(_,i)=><span className={'spread-card pos'+(i-(s-1)/2)} key={i}><Plate id="back" size="thumb"/></span>)}
        </span>
        <span className="spread-option"><b>{spreadName(s)}</b>
        <small>{s===1?'今日のあなたへ贈る一枚':'過去・現在・未来の流れ'}</small></span>
        <span className="radio-gem"/>
      </button>)}
    </div>
    <fieldset className="theme-selection">
      <legend>占いのテーマ</legend>
      <div>
        {themes.map((item,i)=>{
          const Icon=themeIcons[i]
          return <button key={item} aria-pressed={theme===item} onClick={()=>{setTheme(item);sound.play('pick')}}>
            <Icon/>{item}
          </button>
        })}
      </div>
    </fieldset>
    <div className="deck-selection" role="group" aria-label="使用するカード">
      {([totalMajor,fullDeck] as const).map(n=><button key={n} onClick={()=>{setSize(n);sound.play('pick')}} aria-pressed={size===n}>
        <i/>{n===totalMajor?'大アルカナ':'フルデッキ'}<small>{n}枚</small>
      </button>)}
    </div>
    <div className="setup-actions">
      <Primary onClick={begin}>カードを混ぜる</Primary>
      <Back action={back}>ホームに戻る</Back>
    </div>
  </main>
}

export function ReadingTable({theme,table,changeFan,ready,paused,reduced,back,reshuffle,select,auto,onReady,finish,zoom}:{
  changeFan:(page:number,direction:number)=>void,
  theme:Theme,table:Table,ready:boolean,paused:boolean,reduced:boolean,back:()=>void,
  reshuffle:()=>void,select:(index:number)=>void,auto:()=>void,onReady:()=>void,finish:()=>void,zoom:(card:Draw)=>void
}) {
  const {spread,picked,kind} = table
  const show = kind==='reveal'
  const one = spread===1
  const count = picked.length
  const pages = fanCount(table.deck.length)
  const pageable = pages>1 && !show
  const swipe=useRef<[number,number]|null>(null)
  function flip(direction:number) {
    if (ready && !paused && pageable) changeFan((table.page+direction+pages)%pages,direction)
  }
  useEffect(()=>{
    function key(e:KeyboardEvent) {
      if (!pageable || paused) return
      if (e.key==='ArrowRight' || e.key==='ArrowLeft') {
        e.preventDefault()
        flip(e.key==='ArrowRight'?1:-1)
      }
    }
    document.addEventListener('keydown',key)
    return ()=>document.removeEventListener('keydown',key)
  })
  return <main className={'ritual interior '+(show?'is-revealed':'')+(pageable?' four-fans':'')} aria-labelledby="ritual-title">
    <div className="intro ritual-title" aria-live="polite">
      <div className="eyebrow"><Star size={13}/>{theme}<i/>{spreadName(spread)}<Star size={13}/></div>
      <h1 id="ritual-title">{show ? (one?'あなたへの一枚':'あなたの三枚') : 'カードを選んでください'}</h1>
      <p>{show ? (ready?'カードを選ぶと、絵柄を拡大できます。':'') :
        !ready && !count?'カードを混ぜています…' :
        one?'直感で、心惹かれる一枚を。':'「'+positions[count]+'」を表すカードを一枚。'}</p>
    </div>
    <div className="ritual-stage" onTouchStart={e=>{swipe.current=[e.touches[0].clientX,e.touches[0].clientY]}}
      onTouchEnd={e=>{
        if(!swipe.current || !pageable) return
        const dx=e.changedTouches[0].clientX-swipe.current[0]
        const dy=e.changedTouches[0].clientY-swipe.current[1]
        if(Math.abs(dx)>58 && Math.abs(dx)>Math.abs(dy)*1.35) flip(dx<0 ? 1 : -1)
        swipe.current=null
      }}>
      {show && <Astrolabe/>}
      <Stage table={table} ready={ready} reduced={reduced} paused={paused}
        select={show?i=>zoom(table.deck[i]):select} onReady={onReady}/>
    </div>
    <div className="ritual-controls">
      {pageable && <div className="fan-pager">
        <button aria-label="前の山札" disabled={!ready} onClick={()=>flip(-1)}><ChevronLeft/></button>
        <span aria-live="polite">山札　{table.page+1} / {pages}</span>
        <button aria-label="次の山札" disabled={!ready} onClick={()=>flip(1)}><ChevronRight/></button>
      </div>}
      {show?
        <Primary onClick={finish} disabled={!ready}>結果を読む</Primary>:
        <div className="draw-tools">
          <button type="button" className="glass-button" onClick={reshuffle} disabled={!ready}><Shuffle/>{count?'選び直す':'混ぜ直す'}</button>
          <button type="button" className="glass-button" onClick={auto} disabled={!ready}><Sparkles/>{count?'残りをおまかせ':'おまかせで引く'}</button>
        </div>}
      <Back action={back}>占いを選び直す</Back>
    </div>
  </main>
}

export function Modal({title,kind,children,close,extra,tools}:{
  title:string,kind:string,children:ReactNode,close:()=>void,extra?:string,tools?:ReactNode
}) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const outside = useRef(false)
  useEffect(()=>{
    const node = ref.current!
    node.showModal()
    return ()=>node.close()
  },[])
  return <dialog ref={ref} aria-labelledby={id} className={'modal '+kind}
    onCancel={e=>{e.preventDefault();close()}}
    onPointerDown={e=>{outside.current=e.target===e.currentTarget}}
    onClick={e=>{if(outside.current && e.target===e.currentTarget) close()}}>
    <div className="modal-shell">
      <div className="modal-top">
        <h2 id={id}><Star size={18}/>{title}{extra && <small>{extra}</small>}</h2>
        {tools}
        <button className="round" aria-label="閉じる" title="閉じる" onClick={close}><X/></button>
      </div>
      <div className="modal-content">{children}</div>
    </div>
  </dialog>
}

export function Guide({close,begin}:{close:()=>void,begin?:()=>void}) {
  return <Modal title="占い方" kind="guide" close={close}>
    <ol>
      <li><h3>心の中で問いを決める</h3><p>ひと息ついて、今いちばん気になることを思い浮かべます。「私は何を大切にしたい？」のように、自分を主語にしてみてください。</p></li>
      <li><h3>引き方とテーマを選ぶ</h3><p>今日のヒントがほしいときは一枚引き。これまでの経緯やこれからの可能性も見つめたいときは三枚引きがおすすめです。</p></li>
      <li><h3>心惹かれるカードを引く</h3><p>大きな流れを読む大アルカナ22枚と、日々の出来事も描く78枚のフルデッキがあります。フルデッキの山札は、左右の矢印やスワイプで切り替えられます。</p><p>三枚引きでは、選んだ順に過去、現在、未来を表します。迷ったら「おまかせで引く」も使えます。</p></li>
      <li><h3>絵と言葉を味わう</h3><p>上下が逆のカードは逆位置といいます。力を使いすぎていたり、まだ心の内に秘めていたりする可能性を示します。未来の一枚も、今から変えられる道のひとつです。</p>
        <p>結果の「絵に込めた意味」から、人物のしぐさや背景の象徴を読めます。小アルカナのエースから10までは、同じ数字の4枚を並べて見比べられます。</p></li>
    </ol>
    <p className="notice">結果はこのブラウザの占い履歴に残り、いつでも削除できます。</p>
    {begin && <Primary onClick={begin}>占いをはじめる</Primary>}
  </Modal>
}
