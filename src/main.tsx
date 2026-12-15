import { createRoot } from 'react-dom/client'
import { useState, useEffect, useRef } from 'react'
import { historyKey, historyLimit, makeReading, parseHistory, drawRest, shuffle, fullDeck,
  type DeckSize, type Reading, type Theme, type Spread, type Draw } from './arcana.ts'
import { sound } from './audio.ts'
import { Sanctuary } from './Celestial.tsx'
import { Header, Home, Guide, ReadingTable, Setup, type Panel } from './Interface.tsx'
import { Catalog, Detail, Enlargement, Journal, Result } from './Library.tsx'
import { type Table } from './layout.ts'
import './fonts.css'
import './style.css'
import './library.css'

function getHistory() {
  try { return parseHistory(localStorage.getItem(historyKey)) }
  catch { return [] }
}

function useReducedMotion() {
  const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(()=>{
    const media=matchMedia('(prefers-reduced-motion: reduce)')
    function update() {setReduced(media.matches)}
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[])
  return reduced
}

type View = 'home' | 'setup' | 'draw' | 'result'

function App() {
  const [view,setView] = useState<View>('home')
  const [spread,setSpread] = useState<Spread>(1)
  const [deckSize,setDeckSize]=useState<DeckSize>(fullDeck)
  const [theme,setTheme] = useState<Theme>('総合運')
  const [table,setTable] = useState<Table|null>(null)
  const [ready,setReady] = useState(false)
  const [panel,setPanel] = useState<Panel|null>(null)
  const [detail,setDetail] = useState<number|null>(null)
  const [compare,setCompare]=useState<{row:number,key:number}|null>(null)
  const [zoom,setZoom] = useState<Draw|null>(null)
  const [reading,setReading] = useState<Reading|null>(null)
  const [items,setItems] = useState(getHistory)
  const [temporary,setTemporary] = useState(false)
  const [message,setMessage] = useState('')
  const [archived,setArchived] = useState<Reading|null>(null)
  const toastTimer=useRef(0)
  const reduced=useReducedMotion()
  const paused = Boolean(panel || detail!==null || zoom || archived)

  function tell(text:string) {
    setMessage(text)
    window.clearTimeout(toastTimer.current)
    toastTimer.current=window.setTimeout(()=>setMessage(''),2650)
  }
  function store(next:Reading[]) {
    setItems(next)
    try {
      localStorage.setItem(historyKey,JSON.stringify(next))
      setTemporary(false)
    } catch { setTemporary(true) }
  }
  function change(view:View) {
    sound.cancelMotion()
    sound.play(view==='home' ? 'close' : view==='result' ? 'read' : 'open')
    setView(view)
    setPanel(null)
    setCompare(null)
    setDetail(null)
    setArchived(null)
    setZoom(null)
    if (view==='home' || view==='setup') {
      setTable(null)
      setReading(null)
    }
  }
  useEffect(()=>{
    window.scrollTo({top:0})
    const main=document.querySelector('main')
    if (main) { main.tabIndex=-1; main.focus({preventScroll:true}) }
  },[view])
  useEffect(()=>{
    function hidden(){ sound.visibility(document.hidden) }
    function sync(event:StorageEvent) {
      if (event.key===historyKey || event.key===null) setItems(parseHistory(event.newValue))
    }
    window.addEventListener('storage',sync)
    document.addEventListener('visibilitychange',hidden)
    return ()=>{
      window.removeEventListener('storage',sync)
      document.removeEventListener('visibilitychange',hidden)
      window.clearTimeout(toastTimer.current)
    }
  },[])
  useEffect(()=>{
    function key(event:KeyboardEvent) {
      if (event.key==='Escape' && !event.defaultPrevented && !paused && !document.querySelector('dialog[open]')) {
        if (view==='setup' || view==='result') change('home')
        else if (view==='draw') change('setup')
      }
    }
    window.addEventListener('keydown',key)
    return ()=>window.removeEventListener('keydown',key)
  },[view,paused])

  function deal() {
    sound.shuffle(reduced)
    setView('draw')
    setReading(null)
    setReady(false)
    setTable({ kind:'choose',deck:shuffle(deckSize),picked:[],spread,shuffle:(table?.shuffle??0)+1,page:0 })
  }
  function changeFan(page:number,direction:number) {
    if (!table || !ready || table.kind!=='choose' || page===table.page) return
    sound.slide(direction)
    setReady(false)
    setTable({...table,page})
  }
  function take(index?:number) {
    if(!table || !ready || table.kind!=='choose') return
    if(index!==undefined && table.picked.includes(index)) return
    const picked=index===undefined ? drawRest(table.deck,table.picked,spread) : [...table.picked,index]
    const reveal=picked.length===spread
    setReady(false)
    setTable({...table,picked,kind:reveal?'reveal':'choose'})
    if(reveal) {
      const entry=makeReading(theme,picked.map(i=>table.deck[i]),deckSize)
      sound.reveal(entry.cards,reduced)
      setReading(entry)
      store([entry,...items].slice(0,historyLimit))
    } else sound.lift(picked.length-1)
  }
  function open(value:Panel) {
    sound.play('open')
    setCompare(null)
    setPanel(value)
  }
  function inspect(index:number) {
    sound.inspect(index)
    setDetail(index)
  }
  function showNumber(row:number) {
    setDetail(null)
    if (!archived) setPanel('catalog')
    setCompare({row,key:Date.now()})
    sound.play('open')
  }
  function closeCatalog() {
    setCompare(null)
    if (panel==='catalog') setPanel(null)
    sound.play('close')
  }
  const close=()=>{setPanel(null);sound.play('close')}
  const home=()=>change('home')
  const setup=()=>change('setup')
  return <div className={'app view-'+view}>
    <Sanctuary reduced={reduced}/>
    <Header home={home} open={open} tell={tell}/>
    {view==='home' && <Home begin={setup} open={open} explore={inspect} paused={paused} reduced={reduced}/>}
    {view==='setup' && <Setup spread={spread} setSpread={setSpread} theme={theme} setTheme={setTheme} size={deckSize} setSize={setDeckSize} back={home} begin={deal}/>}
    {view==='draw' && table && <ReadingTable table={table} changeFan={changeFan} theme={theme} ready={ready} paused={paused} reduced={reduced}
      back={setup} reshuffle={deal} select={take} auto={()=>take()} onReady={()=>setReady(true)} zoom={setZoom} finish={()=>change('result')}/>}
    {view==='result' && reading && <Result data={reading} zoom={setZoom} home={home} again={setup} compare={showNumber}
      saved={items.some(v=>v.key===reading.key)} temporary={temporary}/>}
    {panel==='guide' && <Guide close={close} begin={view==='home'?setup:undefined}/>}
    {panel==='history' && <Journal close={close} items={items} change={store} open={setArchived} temporary={temporary}/>}
    {archived && <Result data={archived} zoom={setZoom} close={()=>setArchived(null)} compare={showNumber}/>}
    {(panel==='catalog' || compare) && <Catalog close={closeCatalog} open={inspect} compare={compare}/>}
    {detail!==null && <Detail id={detail} close={()=>setDetail(null)} go={inspect} zoom={setZoom} compare={showNumber}/>}
    {zoom && <Enlargement card={zoom} close={()=>setZoom(null)}/>}
    <div className={'toast'+(message?' on':'')} role="status">{message}</div>
  </div>
}

createRoot(document.getElementById('root')!).render(<App/>)
