import { motion } from 'motion/react'
import { RotateCcw } from 'lucide-react'
import type { Forecast } from './forecast'

const rows = [
  ['early','早期定位','3 s','可达性'],
  ['coverage','联读与步骤覆盖','4 s','覆盖'],
  ['depth','背景水深回扫','1.5 s','及时性'],
] as const
const arrows = { up:'↗', flat:'→', down:'↘' }

export default function Diagnostics({forecast,restore}:{forecast:Forecast;restore:()=>void}) {
  const { trends, grade, score, matched, checks, diagnosis } = forecast
  const tone = grade === '高适配' ? 'up' : grade === '存在权衡' ? 'flat' : 'down'
  const scoreNote = '匹配 ' + matched + ' 项，共 ' + checks.length + ' 项。点击顶部「设计依据」查看明细。'
  return <div className="metrics grid grid-cols-2">
    <section data-testid="forecast" className="glass metric summary forecast" aria-labelledby="forecast-title">
      <div className="summary-title">
        <h2 id="forecast-title">注意力变化预测</h2>
        <small>E-GDTA 实证推演</small>
      </div>
      <ul className="trends" aria-live="polite">
        {rows.map(([key,label,window,meaning])=>{
          const {direction,label:status,note,detail}=trends[key]
          return <li key={key} data-trend={key} data-tone={direction} title={detail || note}>
            <span>{label}<small title={window + meaning}>{window}</small></span>
            <small className="trend-note">{detail && <span>参考 </span>}{note}</small>
            <motion.span className="trend-tag" key={status} initial={{opacity:.55,y:2}} animate={{opacity:1,y:0}}>
              <span aria-hidden>{arrows[direction]}</span> {status}
            </motion.span>
          </li>
        })}
      </ul>
    </section>
    <section data-testid="verdict" className="glass metric summary verdict" data-tone={tone} aria-labelledby="verdict-title">
      <div className="summary-title">
        <h2 id="verdict-title">任务支持度</h2>
        <motion.button type="button" whileTap={{scale:.96}} onClick={restore}><RotateCcw size={13}/>恢复推荐</motion.button>
      </div>
      <div className="support" role="status" aria-atomic="true">
        <div className="support-line">
          <motion.strong key={grade} initial={{opacity:.55,y:2}} animate={{opacity:1,y:0}}>{grade}</motion.strong>
          <span title={scoreNote}><small>规则匹配</small>{score}%</span>
        </div>
        <div className="support-track" role="progressbar" aria-label="规则匹配度" aria-valuemin={0}
          aria-valuemax={100} aria-valuenow={score} title={scoreNote}>
          <motion.div initial={false} animate={{scaleX:score/100}}/>
        </div>
        <motion.p key={diagnosis} initial={{opacity:.55,y:2}} animate={{opacity:1,y:0}}>
          {diagnosis.split(/(?<=，)/).map((clause,i)=><span key={i}>{clause}</span>)}
        </motion.p>
      </div>
    </section>
  </div>
}
