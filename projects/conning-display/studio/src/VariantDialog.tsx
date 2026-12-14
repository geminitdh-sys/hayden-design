import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { ArrowLeft, Check, ChevronRight, X } from 'lucide-react'
import { motion } from 'motion/react'
import { initial, guidance, sceneName, templates, type Settings, type Sheet, type Template } from './studio'
import { asset } from './variants'
import { canExchange, choices, explanation, extended, formOf, modelLabel, nameOf, sameValues, sizes, templatesFor, type Cell, type Form } from './composition'
import type { Forecast } from './forecast'
import { contrasts, evidence, evidenceSource } from './evidence'
import { Diagram } from './Controls'

interface Props {
  forecast:Forecast
  s:Settings
  cells:Cell[]
  sheet:Sheet
  close:()=>void
  open:(sheet:Sheet)=>void
  choose:(cell:Cell,form:Form)=>void
  swap:(cell:Cell,other:Cell)=>void
  load:(t:Template)=>void
}
const formNotes:Record<Form,string> = {
  数字型:'优先核对数值',并重型:'兼看图形和读数',图形型:'优先识别方向或位置',
}

export default function VariantDialog({s,forecast,cells,sheet,close,open,choose,swap,load}:Props) {
  const ref=useRef<HTMLDialogElement>(null)
  const returnFocus=useRef(document.activeElement)
  const cell=cells.find(c=>c.card===sheet)
  const {scene}=s
  const info=guidance[scene]
  const options=cell?choices(cell.size):[]
  const targets=cell?cells.filter(c=>canExchange(cell,c,s)):[]
  const title=sheet==='evidence'?'设计依据':sheet==='catalog'?'组件选型':sheet==='layouts'?'布局方案':cell&&nameOf(cell)
  const schemes:Record<Template,string>={
    scene:info.lead,
    joint:scene==='docking'?'放大操纵与推进，两侧对照转向率和航速。':'航向居中，左右各放一张辅助仪表。',
    graphic:'优先用方向图和刻度，配合数字读数。',
    slim:'用商船俯视图演示注意路径，组件样式固定。',
    sample:'沿用靠泊布局，使用另一组示例值，默认隐藏提示。',
  }
  useEffect(()=>{
    const el=ref.current!
    el.showModal()
    return ()=>{
      el.close()
      requestAnimationFrame(()=>{
        const previous=returnFocus.current
        if(!el.open && previous instanceof HTMLElement && previous.isConnected) previous.focus({preventScroll:true})
      })
    }
  },[])
  useEffect(()=>{
    const el=ref.current!
    el.scrollTop=0
    el.querySelector<HTMLButtonElement>('[aria-pressed=true],.catalog button')?.focus({preventScroll:true})
  },[sheet])
  return createPortal(
    <dialog ref={ref} className="variant-dialog" data-sheet={cell?'models':sheet}
      aria-labelledby="variant-title" onCancel={close} onClick={e=>{if(e.target===e.currentTarget)close()}}>
      <motion.div key={sheet} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} className="variant-body">
        <header className="flex items-center justify-between gap-3">
          <div>
            <div className="eyebrow">{sceneName[scene]} · {cell?'信息表征':'驾控台设计'}</div>
            <h2 id="variant-title">{title}{cell&&<small>{sizes[cell.size]}　{cell.dimensions.join(' × ')} px</small>}</h2>
          </div>
          <button aria-label="关闭弹窗" className="close-variants" onClick={close}><X size={19}/></button>
        </header>
        {cell&&<>
          <div className="variant-list" data-count={options.length}>
            {options.map(form=>{
              const active=cell.form===form
              const name=modelLabel(cell.card,form)
              return <button key={form} aria-pressed={active} aria-label={name} onClick={()=>choose(cell,form)}>
                <img src={asset(cell,form)} alt={name} draggable={false}/>
                <div className="option-label">
                  <span>{name} {active&&<Check size={15}/>}</span>
                  {extended(cell,form)?<small>设计扩展</small>:form===formOf(cell.preferred)&&<small>方案默认</small>}
                </div>
                <p>{explanation(cell,form)}</p>
              </button>
            })}
          </div>
          <p className="model-note">{sameValues(cell)?
            '同值对照 · 切换只改变表达方式，读数、尺寸和位置保持不变。':
            (cell.size==='S'?'小号组件提供两种表达。':'')+'各型号沿用自己的示例值，适合比较版式。'}</p>
          {targets.length>0&&<details className="swap">
            <summary>调整位置与尺寸</summary>
            <p>选择另一张卡片互换位置。跨尺寸时会匹配可用的型号。</p>
            <div>{targets.map(other=>
              <button key={other.card} onClick={()=>swap(cell,other)}>{nameOf(other)} · {sizes[other.size]}</button>)}</div>
          </details>}
          <footer>
            <button onClick={()=>open('catalog')}><ArrowLeft size={14}/>全部组件</button>
            <span>{formNotes[cell.form]}</span>
          </footer>
        </>}
        {sheet==='catalog'&&<>
          <p className="revision-note">{info.lead}</p>
          <div className="catalog">
            {cells.map(c=><button key={c.card} onClick={()=>open(c.card)}>
              <img src={asset(c)} alt={nameOf(c)}/>
              <span><strong>{nameOf(c)}</strong><small>{modelLabel(c.card,c.form)} · {sizes[c.size]}</small></span>
              <ChevronRight size={17}/>
            </button>)}
          </div>
        </>}
        {sheet==='layouts'&&<>
          <p className="revision-note">选用方案会重新载入当前情景的组件与设置。</p>
          <div className="schemes">{templatesFor(scene).map(t=>{
            const preview=initial(scene,t)
            return <button key={t} aria-pressed={s.template===t} onClick={()=>load(t)}>
              <Diagram s={preview} i={preview.layout}/>
              <span><strong>{templates[t]}</strong><small>{schemes[t]}</small></span>
              {s.template===t?<Check size={18}/>:<ChevronRight size={16}/>}
            </button>
          })}</div>
        </>}
        {sheet==='evidence'&&<>
          <section className="checklist">
            <h3>当前任务 · 规则匹配 {forecast.matched} / {forecast.checks.length}</h3>
            <ul>{forecast.checks.map(([label,ok])=><li key={label} data-met={ok}>
              {ok ? <Check size={13} aria-label="符合"/> : <span aria-label="未满足">−</span>}{label}
            </li>)}</ul>
            <p>每项等权，匹配度表示符合建议的比例。满足至少 7 项、提示方式匹配且联读组件相邻时为高适配。漏看风险优先提示，即使匹配度较高也会单独预警。</p>
          </section>
          <section className="study-notes">
            <h3>第二次实验 · 面板提示与固定底图对比</h3>
            <ul>{Object.values(contrasts).map(text=><li key={text}>{text}</li>)}</ul>
            <p>以上是实验参考值。首击耗时包含点击动作，联读正确率与注视覆盖分别统计。实验使用 24 px 间距，未联合验证所有组合。字段步骤和主答后 1 秒回扫属于设计建议。</p>
          </section>
          <p className="revision-note">{evidenceSource[scene]}</p>
          <div className="evidence-grid">
            {evidence[scene].map(row=><section key={row.title}>
              <h3>{row.title}</h3>
              <div className="rate">{row.rate}<span>%</span></div>
              <div className="progress rounded-full"><div style={{width:row.rate+'%'}}/></div>
              <p>{row.detail}</p>
            </section>)}
          </div>
          <p className="model-note">以上是原界面的观测结果。调整本页参数不会重新计算取得率。</p>
        </>}
      </motion.div>
    </dialog>,document.body,
  )
}
