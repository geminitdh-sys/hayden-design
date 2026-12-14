import { useEffect, useState } from 'react'
import Diagnostics from './Diagnostics'
import { evaluate, recommendation, scanDuration } from './forecast'
import { Header, Dock } from './Controls'
import Display from './Display'
import VariantDialog from './VariantDialog'
import { assemble, choices, primary, type Cell, type Form } from './composition'
import { duration, initial, type Scene, type Sheet, type Settings, type Update, type Phase } from './studio'

function StudioLight() {
  return (
    <svg className="studio-light" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        {/* Reveal P5 under the neutral grays of the C1 raster exports, preserving whites and ink. */}
        <filter id="show-base" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .2126 .7152 .0722 0 0" />
          <feComponentTransfer>
            <feFuncA type="table" tableValues="0 0 0 0 0 0 0 0 .05 .1 .35 1 0" />
          </feComponentTransfer>
          <feComposite in="SourceGraphic" operator="out" />
        </filter>
        <linearGradient id="daylight">
          <stop stopColor="white" stopOpacity="0" />
          <stop offset=".18" stopColor="white" stopOpacity=".12" />
          <stop offset=".21" stopColor="white" stopOpacity=".49" />
          <stop offset=".26" stopColor="white" stopOpacity=".32" />
          <stop offset=".84" stopColor="#f5fbff" stopOpacity=".06" />
          <stop offset="1" stopColor="#effaff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="cast-shadow">
          <stop stopColor="#425e7e" stopOpacity="0" />
          <stop offset=".38" stopColor="#3b5776" stopOpacity=".17" />
          <stop offset=".58" stopColor="#426283" stopOpacity=".2" />
          <stop offset=".68" stopColor="#426283" stopOpacity=".1" />
          <stop offset="1" stopColor="#426283" stopOpacity="0" />
        </linearGradient>
        <pattern id="chart" width="108" height="108" patternUnits="userSpaceOnUse">
          <path d="M0 108V0H108" stroke="#244260" fill="none" strokeWidth="1.4" />
          <path d="M49 54h10m-5-5v10" stroke="#244260" />
        </pattern>
      </defs>
      <g transform="skewX(-37)">
        <rect x="26" width="430" height="1000" fill="url(#cast-shadow)" />
        <rect x="183" width="660" height="1000" fill="url(#daylight)" />
        <rect x="590" width="280" height="1000" fill="url(#daylight)" opacity=".63" />
        <rect x="632" width="570" height="1000" fill="url(#cast-shadow)" opacity=".7" />
        <rect x="1395" width="490" height="1000" fill="url(#cast-shadow)" />
        <rect x="1578" width="740" height="1000" fill="url(#daylight)" />
        <rect x="1970" width="380" height="1000" fill="url(#daylight)" opacity=".64" />
      </g>
      <rect width="100%" height="100%" fill="url(#chart)" opacity=".06" />
    </svg>
  )
}

export default function App() {
  const [scene,setScene]=useState<Scene>('docking')
  const [plans,setPlans]=useState(()=>({docking:initial('docking'),harbor:initial('harbor'),navigation:initial('navigation')}))
  const [sheet,setSheet]=useState<Sheet>()
  const [phase,setPhase]=useState<Phase>('idle')
  const playing=phase!=='idle'
  const s=plans[scene]
  const {task,scan}=s
  const cells=assemble(s)
  const active=primary(s,cells)
  const forecast=evaluate(s,cells)

  useEffect(()=>{
    if(!playing)return
    const timers=[
      window.setTimeout(()=>setPhase('move'),650),
      window.setTimeout(()=>setPhase('target'),1200),
      window.setTimeout(()=>setPhase('idle'),duration),
    ]
    if(scan && task!=='监测水深')timers.push(window.setTimeout(()=>setPhase('scan'),duration-scanDuration))
    return ()=>timers.forEach(window.clearTimeout)
  },[playing,task,scan])

  const update:Update=patch=>{
    setPhase('idle')
    setPlans(prev=>({...prev,[scene]:{...prev[scene],...patch}}))
  }
  function open(next:Sheet){
    setPhase('idle')
    const selected=cells.find(c=>c.card===next)
    if(selected) update({changedCard:selected.card})
    setSheet(next)
  }
  function choose(cell:Cell,form:Form) {
    update({models:{...s.models,[cell.card]:form},changedCard:cell.card})
    setSheet(undefined)
  }
  function swap(a:Cell,b:Cell) {
    const order=cells.map(c=>c===a?b.card:c===b?a.card:c.card)
    const models={...s.models}
    for (const [current,target] of [[a,b],[b,a]]) {
      models[current.card]=choices(target.size).includes(current.form)?current.form:'数字型'
    }
    update({order,models,changedCard:a.card})
    setSheet(undefined)
  }
  function loadPlan(template:Settings['template']) {
    update({...initial(scene,template),order:undefined,changedCard:undefined})
    setSheet(undefined)
  }
  return <div className="showroom">
    <div className="seascape" aria-hidden="true"><div className="shipping-routes"/><div className="offshore-vessel"/></div>
    <StudioLight/>
    <div className="studio">
      <Header scene={scene} change={next=>{setPhase('idle');setScene(next)}} playing={playing}
        play={()=>setPhase(playing?'idle':'start')} evidence={()=>open('evidence')}/>
      <main className="workspace">
        <Dock s={s} active={active} update={update} open={open} choose={choose}/>
        <Display s={s} phase={phase} update={update} cells={cells} open={open} risks={forecast.risks}/>
        <Diagnostics forecast={forecast} restore={()=>update(recommendation(scene,task))}/>
      </main>
    </div>
    {sheet&&<VariantDialog s={s} cells={cells} sheet={sheet} forecast={forecast} close={()=>setSheet(undefined)}
      open={open} choose={choose} swap={swap} load={loadPlan}/>}
  </div>
}
