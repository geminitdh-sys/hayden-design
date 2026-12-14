import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'
import { Maximize2, Minimize2 } from 'lucide-react'
import { Maneuver, Rotation, Speed, Small } from './Instruments'
import type { Panel } from './docking'
import { guidance, tasks, relation, taskLabels, type Settings, type Phase, type Update } from './studio'
import { emphasis, harbor, modelLabel, nameOf, wide, type Cell } from './composition'
import { asset, locations } from './variants'
import type { Forecast } from './forecast'
import Paths from './Paths'

function Artwork({cell,fields,sequence}:{cell:Cell;fields:string[];sequence:readonly string[]}) {
  const {map,width,height}=locations(cell)
  const image=asset(cell,cell.form,true)
  const vector=image.startsWith('data:image/svg')
  const pct=(value:number,base:number)=>value*100/base+'%'
  return (
    <div className="original-layer" data-vector={vector}>
      <div className="original-fit" style={{width:'min(100cqw, '+(100*width/height)+'cqh)',aspectRatio:width/height}}>
        <img src={image} alt={modelLabel(cell.card,cell.form)} draggable={false}
          style={vector ? undefined : {width:pct(2*(width+8),width),height:pct(2*(height+8),height),left:pct(-4,width),top:pct(-2,height)}}/>
        {Object.entries(map).map(([label,[x,y,w,h]])=>{
          const active=fields.includes(label)
          return <motion.span initial={false} key={label} data-field={label} data-focused={active}
            className="native-target" animate={{opacity:active?1:0}}
            style={{left:pct(x,width),top:pct(y,height),width:pct(w,width),height:pct(h,height)}}>
            {active&&sequence.includes(label)&&<b>{sequence.indexOf(label)+1}</b>}
          </motion.span>
        })}
      </div>
    </div>
  )
}

interface Props {
  risks:Forecast['risks']
  s:Settings
  phase:Phase
  update:Update
  cells:Cell[]
  open:(card:Panel)=>void
}

export default function Display({s,phase,update,cells,open,risks}:Props) {
  const {task,gap,layout,hint,scan,scene,template}=s
  const stage=useRef<HTMLDivElement>(null)
  const zoom=useRef<HTMLDialogElement>(null)
  const [expanded,setExpanded]=useState(false)
  const [original,setOriginal]=useState(false)
  const [hover,setHover]=useState<Panel>()
  useEffect(()=>{
    const dialog=zoom.current!
    if(expanded) dialog.showModal()
    else dialog.close()
    return ()=>dialog.close()
  },[expanded])
  function resize(next:boolean) {
    setExpanded(next)
    setOriginal(false)
    setHover(undefined)
  }

  const native=template!=='slim'
  const idle=phase==='idle'
  const cues=hint!=='关闭'||!idle
  const first=phase==='start'||phase==='move'
  const reading=cues&&task===tasks[1]
  const [start,end]=relation(scene)
  const sequence=guidance[scene].steps
  const walking=cues&&task===tasks[2]&&phase!=='scan'
  const usePanel=hint==='面板'&&idle
  const steps=!walking||usePanel?[]:idle?[1,2]:first?[1]:[2]
  const fields:string[]=steps.map(step=>sequence[step-1])
  const local=wide(s)&&reading&&(idle||first)
  if (local) fields.push('LOCAL')
  if (cues&&task===tasks[0]&&!usePanel&&phase!=='scan') fields.push('SOG')
  const focus:Partial<Record<Panel,boolean>>={
    [start]:!wide(s)&&reading&&(idle||first),
    [end]:reading&&((!wide(s)&&idle)||phase==='target'),
    depth:phase==='scan'||(cues&&task===tasks[3]),
  }
  if(usePanel&&task===tasks[0])focus.speed=true
  if(usePanel&&walking)focus[start]=true
  const keys=taskLabels(scene)
  const pair=guidance[scene].pair
  function renderCard(cell:Cell) {
    const {card,slot,form}=cell
    const size=cell.size==='wide'||cell.size==='L'?'large':cell.size==='M'?'medium':'small'
    const high=original ? pair.some(c=>card===c) : emphasis(cell,s)
    const active=focus[card]
    const risk=original ? undefined : card==='depth'&&risks.depth ? '回扫滞后风险' :
      card==='rot'&&risks.rot ? '早期易漏看' : undefined
    const clickable=native&&idle
    const bg=native?(high?(original?'#e4eef3':'#99d3ff'):'#eaeaea'):
      (high?'rgba(107,191,255,.84)':'rgba(248,252,255,.56)')
    const label=native ? modelLabel(card,form) : nameOf(cell)
    function show() {
      if(!clickable) return
      setHover(undefined)
      open(card)
    }
    const order = slot.row*8+slot.col
    return <motion.article key={card} layout initial={false} data-card={card} data-focused={!!active}
      data-high={high} data-model={native?label:undefined} className={'instrument '+size}
      style={{gridColumn:(slot.col+1)+' / span '+slot.cs,gridRow:(slot.row+1)+' / span '+slot.rs,order}}
      animate={{backgroundColor:bg}} role={native?'button':undefined}
      aria-label={native?'选择'+nameOf(cell)+' · '+label:undefined}
      aria-haspopup={native?'dialog':undefined} aria-disabled={native&&!idle}
      onClick={show} onKeyDown={e=>{if(clickable&&(e.key==='Enter'||e.key===' ')){e.preventDefault();show()}}}
      onMouseEnter={()=>setHover(card)} onMouseLeave={()=>setHover(undefined)}
      onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))setHover(card)}} onBlur={()=>setHover(undefined)}
      tabIndex={idle?0:undefined}>
      {native?<Artwork cell={cell} fields={fields} sequence={walking?sequence:[]}/>:
        card==='maneuver'?<Maneuver focus={steps} detailed={hint==='字段'}/>:
        card==='rot'?<Rotation/>:card==='speed'?<Speed focus={fields.includes('SOG')} playing={!idle}/>:
        card!=='motion'&&<Small name={card}/>}
      <motion.div initial={false} className="panel-focus pointer-events-none absolute inset-0"
        animate={{opacity:active?(card==='depth'&&idle?.58:1):0}}/>
      {active&&!idle&&<motion.div className="panel-light absolute inset-0 pointer-events-none" initial={{opacity:0}} animate={{opacity:1}}/>}
      {reading&&hint==='字段'&&idle&&(card===start||card===end)&&<span className="panel-step">{card===start?'1':'2'}</span>}
      {risk && <motion.span className="risk-dot" role="img" aria-label={risk} data-risk={card}
        title={risk} initial={{opacity:0,scale:.6}} animate={{opacity:1,scale:1}}/>}
      <AnimatePresence>
        {hover===card&&idle&&<motion.div role="tooltip" className="tooltip"
          initial={{opacity:0,y:4}} animate={{opacity:1,y:0}} exit={{opacity:0,y:4}}>
          {label}{risk ? <span> · {risk}</span> : native&&<span> · 点击选型</span>}
        </motion.div>}
      </AnimatePresence>
    </motion.article>
  }
  const display = <section ref={stage} data-testid="stage" className="stage glass relative"
    data-scene={scene} data-native={native} data-wide={wide(s)} data-harbor={harbor(s)} data-phase={phase}
    data-original={original} aria-label="驾控台实时预览"
    style={{'--space':parseInt(gap)/19.2+'cqw'} as CSSProperties}>
    <div className="stage-head">
      <strong>预览任务</strong>
      <div role="group" aria-label="预览任务" className="presets">
        {tasks.map((name,i)=><button key={name} aria-pressed={task===name}
          onClick={()=>update({task:name})}>{keys[i]}</button>)}
      </div>
      <div className="stage-tools">
        {expanded&&native?<button className="palette" aria-pressed={original} onClick={()=>setOriginal(!original)}>原始配色</button>:
          <span className="stage-hint">{native?'点击组件选型':'精简预览'}</span>}
        <button className="zoom-toggle" title={expanded?'退出大图':'放大画布'} aria-label={expanded?'退出大图':'放大画布'} onClick={()=>resize(!expanded)}>
          {expanded?<Minimize2 size={15}/>:<Maximize2 size={15}/>}
        </button>
      </div>
    </div>
    <LayoutGroup><div className="instrument-grid">{cells.map(renderCard)}</div></LayoutGroup>
    <AnimatePresence initial={false}>
      {reading&&(!wide(s)||!idle)&&<Paths stage={stage} gap={gap} layout={layout} pair={[start,end]}
        positions={cells.map(c=>c.card).join()} scan={scan} phase={phase}/>}
    </AnimatePresence>
  </section>
  return <div className="stage-frame">
    <dialog className="zoom-dialog" aria-label="驾控台大图" ref={zoom} onCancel={()=>resize(false)}>{expanded&&display}</dialog>
    {!expanded&&display}
  </div>
}
