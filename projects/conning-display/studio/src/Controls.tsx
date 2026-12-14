import { useId } from 'react'
import { motion } from 'motion/react'
import { assetUrl } from '../../../../src/lib/assetUrl'
import { Anchor, ChartNoAxesColumn, ChevronRight, Compass, Focus, LayoutGrid, Layers2, MoveHorizontal, Play, ScanLine, Ship, Square } from 'lucide-react'
import { hints, spacing, angles, levels, scenes, sceneName, type Scene, type Settings, type Update, type Sheet } from './studio'
import { choices, arrangements, harbor, nameOf, type Cell, type Form } from './composition'

interface SegmentsProps<T extends string> {
  label: string
  options: readonly T[]
  value: T
  select: (value: T) => void
  variant?: string
}

function Segments<T extends string>({ label, options, value, select, variant = '' }: SegmentsProps<T>) {
  const selectionId = useId()
  return (
    <div role="group" aria-label={label} className={'segments flex items-stretch rounded-full ' + variant}>
      {options.map(option => (
        <button type="button" key={option} aria-pressed={value === option} onClick={() => select(option)}
          className="relative flex-1 rounded-full">
          {value === option && <motion.span layoutId={selectionId} className="selection absolute inset-0 rounded-full" />}
          <span className="relative">{option}</span>
        </button>
      ))}
    </div>
  )
}

function Brand() {
  return (
    <a className="brand flex items-center w-fit rounded-lg" href={assetUrl('/projects/conning-display')}
      title="返回《船舶驾控台》案例" aria-label="E-GDTA Studio · 返回船舶驾控台案例">
      <svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="port" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#62b2fa" /><stop offset="1" stopColor="#1976d2" />
          </linearGradient>
          <linearGradient id="starboard" x1=".1" y1="0" x2=".6" y2="1">
            <stop stopColor="#1976d2" /><stop offset="1" stopColor="#104b89" />
          </linearGradient>
        </defs>
        <path fill="url(#starboard)" d="M16 7.5 17 4h10l1 3.5zM4 10h36l-1.5 4H35v6l-4-1.35V14H13v4.65L9 20v-6H5.5z" />
        <path fill="url(#port)" d="M2 25 21 18.5v23L8 35z" />
        <path fill="url(#starboard)" d="m42 25-19-6.5v23L36 35z" />
      </svg>
      <div>
        <h1>E-GDTA Studio</h1>
        <p>视觉注意设计平台</p>
      </div>
    </a>
  )
}


const icons = {navigation:Compass,harbor:Ship,docking:Anchor}
export function Header({scene, change, playing, play, evidence}:{
  scene:Scene; change:(scene:Scene)=>void; playing:boolean; play:()=>void; evidence:()=>void
}) {
  return (
    <header className="glass top-pill grid items-center rounded-full">
      <Brand/>
      <div className="segments tasks flex rounded-full" role="group" aria-label="航行情景">
        {scenes.map(key=>{
          const Icon=icons[key]
          return <button key={key} aria-pressed={key===scene} className="relative flex-1 rounded-full" onClick={()=>change(key)}>
            {scene===key && <motion.span layoutId="scene" className="selection absolute inset-0 rounded-full"/>}
            <span className="relative inline-flex items-center gap-2"><Icon size={17}/>{sceneName[key]}</span>
          </button>
        })}
      </div>
      <div className="actions flex items-center justify-self-end">
        <button aria-label="设计依据" title="设计依据" className="evidence-button flex items-center gap-1.5" onClick={evidence}>
          <ChartNoAxesColumn size={17}/><span>设计依据</span>
        </button>
        <motion.button className="play flex items-center justify-center gap-2 rounded-full"
          onClick={play} whileHover={{y:-1.5}} whileTap={{scale:.965}}>
          {playing?<Square fill="currentColor" size={14}/>:<Play fill="currentColor" size={15}/>}
          {playing?'停止试演':'试演路径'}
        </motion.button>
      </div>
    </header>
  )
}
export function Diagram({s,i}:{s:Settings;i:number}) {
  const isPort=harbor(s)
  const w=isPort?7:14
  return <svg viewBox="0 0 54 30" className="relative mx-auto" aria-hidden>
    {arrangements(s)[i].slots.map(({col,row,cs,rs},j)=>
      <rect key={j} x={col*w} y={row*8} width={cs*w-2} height={rs*8-2}
        fill="currentColor" opacity={j===0?1:j<(isPort?2:3)?.61:.31} rx="1.55"/>)}
  </svg>
}

export function Dock({s, active, update, open, choose}:{
  s:Settings; active:Cell; update:Update; open:(sheet:Sheet)=>void; choose:(cell:Cell,f:Form)=>void
}) {
  const {layout,gap,level,hint,scan}=s
  const options=arrangements(s)
  const slim=s.template==='slim'
  return <aside className="glass dock flex flex-col" aria-label="设计参数" data-wide={options.length===3}>
    <section>
      <h2><LayoutGrid/>组件布局
        <button className="dock-link" onClick={()=>open('layouts')}>切换方案<ChevronRight/></button>
      </h2>
      <div className="layouts grid grid-cols-3" role="group" aria-label="主区位置">
        {(options.length===3?[0,1,2]:[0,2,4,1,3,5]).map(i=>
          <button key={i} className="relative" aria-pressed={layout===i} aria-label={options[i].name}
            title={options[i].name} onClick={()=>update({layout:i})}>
            {layout===i&&<motion.span layoutId="anchor" className="layout-focus absolute inset-0"/>}
            <Diagram s={s} i={i}/>
            {options.length===3&&<span className="relative">{options[i].name.slice(2)}</span>}
          </button>)}
      </div>
    </section>
    <section>
      <h2><MoveHorizontal/>组件间距<output className="ml-auto" title="参考视角">视角 {angles[gap]}</output></h2>
      <Segments label="组件间距" options={spacing} value={gap} select={gap=>update({gap})}/>
    </section>
    <section>
      <h2><Focus/>信息表征
        <button className="dock-link" onClick={()=>open(slim?'layouts':'catalog')}>{slim?'切换方案':nameOf(active)}<ChevronRight/></button>
      </h2>
      {slim?<p className="slim-note">精简仪表使用固定样式</p>:
        <Segments label="信息表征" options={choices(active.size)} value={active.form} select={f=>choose(active,f)}/>}
    </section>
    <section>
      <h2><Layers2/>视觉层级</h2>
      <Segments label="视觉层级" options={levels} value={level} select={level=>update({level})} variant="levels"/>
    </section>
    <section>
      <h2><ScanLine/>注意提示</h2>
      <Segments label="注意提示" options={hints} value={hint} select={hint=>update({hint})}/>
      <button className="switch-line flex w-full items-center justify-between" role="switch" aria-checked={scan}
        onClick={()=>update({scan:!scan})}>
        提交后水深回扫
        <motion.span className="toggle flex rounded-full" animate={{backgroundColor:scan?'#1976d2':'#bac9d8'}}>
          <motion.span layout className="rounded-full bg-white"/>
        </motion.span>
      </button>
    </section>
  </aside>
}
